process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const path = require('node:path');

const db = require('../database/db');
const authRoutes = require('../routes/auth');
const adminRoutes = require('../routes/admin');

const { loadCurrentUser } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');
const { hashFlag } = require('../utils/flag');

test('Administratoriaus teises ir CRUD operacijos', async (t) => {

    const app = express();

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    app.locals.csrfToken = 'test-token';
    app.locals.challengeCategoriesEn = new Map();
    app.locals.challengeDifficultiesEn = new Map();

    app.use(express.urlencoded({ extended: false }));

    app.use(session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false
    }));

    app.use(loadCurrentUser);
    app.use(authRoutes);
    app.use(adminRoutes);

    // Testavimo naudotoju sukurimas
    const password = 'TestPassword123!';
    const passwordHash = await hashPassword(password);

    const insertUser = db.prepare(`
        INSERT INTO users
        (username, email, password_hash, role)
        VALUES (?, ?, ?, ?)
    `);

    insertUser.run(
        'testuser',
        'user@example.com',
        passwordHash,
        'user'
    );

    insertUser.run(
        'testadmin',
        'admin@example.com',
        passwordHash,
        'admin'
    );

    // Testavimo kategorija
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Testavimo kategorija').lastInsertRowid;

    // Laikino serverio paleidimas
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

    // HTTP uzklausu funkcija
    async function request(route, method = 'GET', data, cookie) {
        const response = await fetch(url + route, {
            method,
            body: method === 'POST'
                ? new URLSearchParams(data || {})
                : undefined,
            headers: cookie ? { Cookie: cookie } : {},
            redirect: 'manual'
        });

        return {
            status: response.status,
            cookie: response.headers.get('set-cookie'),
            location: response.headers.get('location'),
            body: await response.text()
        };
    }

    // Neprisijungusio naudotojo patikrinimas
    const guest = await request('/admin');

    assert.equal(guest.status, 302);
    assert.equal(guest.location, '/login');

    // Paprasto naudotojo prisijungimas
    const userLogin = await request('/login', 'POST', {
        identifier: 'testuser',
        password
    });

    assert.equal(userLogin.status, 303);
    assert.ok(userLogin.cookie);

    const userCookie = userLogin.cookie.split(';')[0];

    // Paprastas naudotojas negali patekti i admin puslapi
    const forbidden = await request(
        '/admin',
        'GET',
        undefined,
        userCookie
    );

    assert.equal(forbidden.status, 403);

    // Testavimo uzdavinio duomenys
    const challengeData = {
        title: 'Test Challenge',
        description: 'Testavimo uzdavinys',
        category_id: String(categoryId),
        difficulty: 'Lengvas',
        points: '100',
        flag: 'CTF{test}'
    };

    // Paprastas naudotojas negali kurti uzdaviniu
    const forbiddenCreate = await request(
        '/admin/challenges/new',
        'POST',
        challengeData,
        userCookie
    );

    assert.equal(forbiddenCreate.status, 403);

    const countChallenges = db.prepare(`
        SELECT COUNT(*) AS count
        FROM challenges
    `);

    assert.equal(countChallenges.get().count, 0);

    // Administratoriaus prisijungimas
    const adminLogin = await request('/login', 'POST', {
        identifier: 'testadmin',
        password
    });

    assert.equal(adminLogin.status, 303);
    assert.ok(adminLogin.cookie);

    const adminCookie = adminLogin.cookie.split(';')[0];

    // Administratoriaus puslapio patikrinimas
    const adminPage = await request(
        '/admin',
        'GET',
        undefined,
        adminCookie
    );

    assert.equal(adminPage.status, 200);

    // Netinkamu duomenu validavimas
    const invalidCreate = await request(
        '/admin/challenges/new',
        'POST',
        { ...challengeData, points: '-100' },
        adminCookie
    );

    assert.equal(invalidCreate.status, 400);
    assert.equal(countChallenges.get().count, 0);

    // CREATE - uzdavinio sukurimas
    const created = await request(
        '/admin/challenges/new',
        'POST',
        challengeData,
        adminCookie
    );

    assert.equal(created.status, 303);

    const challenge = db.prepare(`
        SELECT * FROM challenges
        WHERE title = ?
    `).get('Test Challenge');

    assert.ok(challenge);
    assert.equal(challenge.points, 100);
    assert.equal(challenge.flag_hash, hashFlag('CTF{test}'));

    // READ - uzdaviniu saraso patikrinimas
    const list = await request(
        '/admin/challenges',
        'GET',
        undefined,
        adminCookie
    );

    assert.equal(list.status, 200);
    assert.match(list.body, /Test Challenge/);

    // UPDATE - uzdavinio redagavimas
    const updated = await request(
        `/admin/challenges/${challenge.id}/edit`,
        'POST',
        {
            ...challengeData,
            title: 'Updated Challenge',
            points: '200',
            flag: ''
        },
        adminCookie
    );

    assert.equal(updated.status, 303);

    const updatedChallenge = db.prepare(`
        SELECT * FROM challenges
        WHERE id = ?
    `).get(challenge.id);

    assert.equal(updatedChallenge.title, 'Updated Challenge');
    assert.equal(updatedChallenge.points, 200);
    assert.equal(updatedChallenge.flag_hash, challenge.flag_hash);

    // Paprastas naudotojas negali salinti uzdaviniu
    const forbiddenDelete = await request(
        `/admin/challenges/${challenge.id}/delete`,
        'POST',
        {},
        userCookie
    );

    assert.equal(forbiddenDelete.status, 403);
    assert.equal(countChallenges.get().count, 1);

    // DELETE - uzdavinio salinimas
    const deleted = await request(
        `/admin/challenges/${challenge.id}/delete`,
        'POST',
        {},
        adminCookie
    );

    assert.equal(deleted.status, 303);
    assert.equal(countChallenges.get().count, 0);
});
