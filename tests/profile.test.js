process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');

const db = require('../database/db');
const authRoutes = require('../routes/auth');
const profileRoutes = require('../routes/profile');

const { loadCurrentUser } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');
const { hashFlag } = require('../utils/flag');

test('CSV rezultatu eksportavimas', async (t) => {

    const app = express();

    app.use(express.urlencoded({ extended: false }));

    // Laikinos testavimo sesijos
    app.use(session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false
    }));

    app.use(loadCurrentUser);
    app.use(authRoutes);
    app.use(profileRoutes);

    // Testavimo naudotoju sukurimas
    const password = 'TestPassword123!';
    const passwordHash = await hashPassword(password);

    const insertUser = db.prepare(`
        INSERT INTO users (username, email, password_hash)
        VALUES (?, ?, ?)
    `);

    const user1 = insertUser.run(
        'testuser1',
        'test1@example.com',
        passwordHash
    ).lastInsertRowid;

    const user2 = insertUser.run(
        'testuser2',
        'test2@example.com',
        passwordHash
    ).lastInsertRowid;

    insertUser.run(
        'testuser3',
        'test3@example.com',
        passwordHash
    );

    // Testavimo kategorija
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Klasikiniai šifrai').lastInsertRowid;

    // Testavimo uzdaviniai
    const insertChallenge = db.prepare(`
        INSERT INTO challenges (
            category_id,
            title,
            description,
            difficulty,
            points,
            flag_hash
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const challenge1 = insertChallenge.run(
        categoryId,
        'Test Challenge 1',
        'Testavimo uždavinys',
        'Lengvas',
        100,
        hashFlag('CTF{test1}')
    ).lastInsertRowid;

    const challenge2 = insertChallenge.run(
        categoryId,
        'Test Challenge 2',
        'Testavimo uždavinys',
        'Vidutinis',
        200,
        hashFlag('CTF{test2}')
    ).lastInsertRowid;

    // CSV formules apsaugos testavimo uzdavinys
    const challenge3 = insertChallenge.run(
        categoryId,
        '=1+1',
        'Testavimo uždavinys',
        'Lengvas',
        100,
        hashFlag('CTF{test3}')
    ).lastInsertRowid;

    // Testavimo sprendimu issaugojimas
    const insertSolve = db.prepare(`
        INSERT INTO solves (
            user_id,
            challenge_id,
            points_earned
        )
        VALUES (?, ?, ?)
    `);

    insertSolve.run(user1, challenge1, 100);
    insertSolve.run(user2, challenge2, 200);
    insertSolve.run(user1, challenge3, 100);

    // Testavimo serverio paleidimas
    const server = await new Promise((resolve, reject) => {
        const listener = app.listen(
            0,
            '127.0.0.1',
            () => resolve(listener)
        );

        listener.once('error', reject);
    });

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        db.close();
    });

    const url = `http://127.0.0.1:${server.address().port}`;

    // Prisijungimo funkcija
    async function login(username) {

        const response = await fetch(url + '/login', {
            method: 'POST',
            body: new URLSearchParams({
                identifier: username,
                password: password
            }),
            redirect: 'manual'
        });

        assert.equal(response.status, 303);

        const cookie = response.headers.get('set-cookie');

        assert.ok(cookie);

        await response.text();

        return cookie.split(';')[0];
    }

    // CSV gavimo funkcija
    async function exportCsv(cookie) {
        return fetch(url + '/profile/export', {
            headers: cookie ? { Cookie: cookie } : {},
            redirect: 'manual'
        });
    }

    // Neprisijungusio naudotojo testas
    const unauthorized = await exportCsv();

    assert.equal(unauthorized.status, 302);
    assert.equal(unauthorized.headers.get('location'), '/login');

    await unauthorized.text();

    // Pirmo naudotojo eksportas
    const cookie1 = await login('testuser1');
    const response1 = await exportCsv(cookie1);

    assert.equal(response1.status, 200);

    assert.match(
        response1.headers.get('content-type'),
        /text\/csv/
    );

    assert.match(
        response1.headers.get('content-disposition'),
        /attachment.*cryptoctf-rezultatai\.csv/
    );

    assert.equal(
        response1.headers.get('cache-control'),
        'no-store'
    );

    // UTF-8 BOM tikrinimas
    const bytes = Buffer.from(await response1.arrayBuffer());

    assert.equal(
        bytes.subarray(0, 3).toString('hex'),
        'efbbbf'
    );

    const csv1 = bytes.toString('utf8');

    // CSV turinio tikrinimas
    assert.ok(csv1.includes('Uždavinys'));
    assert.ok(csv1.includes('Klasikiniai šifrai'));
    assert.ok(csv1.includes('Test Challenge 1'));
    assert.ok(csv1.includes('"100"'));

    assert.ok(!csv1.includes('Test Challenge 2'));

    assert.ok(csv1.includes("\"'=1+1\""));

    // Antro naudotojo duomenu atskyrimas
    const cookie2 = await login('testuser2');
    const response2 = await exportCsv(cookie2);

    assert.equal(response2.status, 200);

    const csv2 = await response2.text();

    assert.ok(csv2.includes('Test Challenge 2'));
    assert.ok(csv2.includes('"200"'));
    assert.ok(!csv2.includes('Test Challenge 1'));
    assert.ok(!csv2.includes('=1+1'));

    // Naudotojas be issprestu uzdaviniu
    const cookie3 = await login('testuser3');
    const response3 = await exportCsv(cookie3);

    assert.equal(response3.status, 200);

    const csv3 = await response3.text();

    assert.equal(csv3.trim().split(/\r?\n/).length, 1);
    assert.ok(csv3.includes('Uždavinys'));
});
