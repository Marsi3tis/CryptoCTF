process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const path = require('node:path');

const db = require('../database/db');
const authRoutes = require('../routes/auth');
const challengeRoutes = require('../routes/challenges');

const { loadCurrentUser } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');
const { hashFlag } = require('../utils/flag');

test('Prisijungimo, registracijos ir flag bandymu ribojimas', async (t) => {

    const app = express();

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    app.locals.csrfToken = 'test-token';

    app.use(express.urlencoded({ extended: false }));

    // Laikinos testavimo sesijos
    app.use(session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false
    }));

    app.use(loadCurrentUser);
    app.use(authRoutes);
    app.use(challengeRoutes);
    // Laikina klaidu diagnostika
    app.use((error, req, res, next) => {
        console.error(error.stack || error);

        res.status(500).send('Testavimo serverio klaida');
    });

    // Dvieju testavimo naudotoju sukurimas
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

    // Testavimo uzdavinio sukurimas
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Testavimo kategorija').lastInsertRowid;

    const challengeId = db.prepare(`
        INSERT INTO challenges (
            category_id,
            title,
            description,
            difficulty,
            points,
            flag_hash
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(
        categoryId,
        'Test Challenge',
        'Testavimo uzdavinys',
        'Lengvas',
        100,
        hashFlag('CTF{test}')
    ).lastInsertRowid;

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

    // POST uzklausu funkcija
    async function post(route, data, cookie) {
        const response = await fetch(url + route, {
            method: 'POST',
            body: new URLSearchParams(data),
            headers: cookie ? { Cookie: cookie } : {},
            redirect: 'manual'
        });

        const result = {
            status: response.status,
            cookie: response.headers.get('set-cookie'),
            body: await response.text()
        };

        return result;
    }

    // Sekmingi prisijungimai neturi buti ribojami
    let cookie1;

    for (let i = 0; i < 6; i++) {
        const response = await post('/login', {
            identifier: 'testuser1',
            password: password
        });

        assert.equal(response.status, 303);
        assert.ok(response.cookie);

        cookie1 = response.cookie.split(';')[0];
    }

    // Antro naudotojo prisijungimas
    const secondLogin = await post('/login', {
        identifier: 'testuser2',
        password: password
    });

    assert.equal(secondLogin.status, 303);
    assert.ok(secondLogin.cookie);

    const cookie2 = secondLogin.cookie.split(';')[0];

    // Pirmo naudotojo 20 flag bandymu
    for (let i = 0; i < 20; i++) {
        const response = await post(
            `/challenges/${challengeId}/submit`,
            { flag: 'CTF{incorrect}' },
            cookie1
        );

        assert.equal(response.status, 303);
    }

    // 21 bandymas turi buti blokuojamas
    const blockedFlag = await post(
        `/challenges/${challengeId}/submit`,
        { flag: 'CTF{incorrect}' },
        cookie1
    );

    assert.equal(blockedFlag.status, 429);
    assert.match(blockedFlag.body, /Per daug bandymų/);

    // Antro naudotojo bandymai neturi buti blokuojami
    const secondFlag = await post(
        `/challenges/${challengeId}/submit`,
        { flag: 'CTF{test}' },
        cookie2
    );

    assert.equal(secondFlag.status, 303);

    // Tikriname issaugotu bandymu skaiciu
    const countSubmissions = db.prepare(`
        SELECT COUNT(*) AS count
        FROM submissions
        WHERE user_id = ?
    `);

    assert.equal(countSubmissions.get(user1).count, 20);
    assert.equal(countSubmissions.get(user2).count, 1);
    // Pakartotinis teisingo flag pateikimas
    const repeatedFlag = await post(
        `/challenges/${challengeId}/submit`,
        { flag: 'CTF{test}' },
        cookie2
    );

    assert.equal(repeatedFlag.status, 303);

    // Tikriname sprendimu ir tasku skaiciu
    const result = db.prepare(`
        SELECT
            COUNT(*) AS count,
            SUM(points_earned) AS points
        FROM solves
        WHERE user_id = ? AND challenge_id = ?
    `).get(user2, challengeId);

    // Uzdavinys turi buti iskaitytas tik viena karta
    assert.equal(result.count, 1);

    // Taskai negali buti skiriami pakartotinai
    assert.equal(result.points, 100);

    // Abu atsakymo pateikimai turi buti issaugoti
    assert.equal(countSubmissions.get(user2).count, 2);
    // Penki nesekmingi prisijungimai
    for (let i = 0; i < 5; i++) {
        const response = await post('/login', {
            identifier: 'testuser1',
            password: 'IncorrectPassword'
        });

        assert.equal(response.status, 401);
    }

    // Sestas prisijungimo bandymas turi buti blokuojamas
    const blockedLogin = await post('/login', {
        identifier: 'testuser1',
        password: 'IncorrectPassword'
    });

    assert.equal(blockedLogin.status, 429);

    assert.match(
        blockedLogin.body,
        /Per daug prisijungimo bandymų/
    );
// Penki netinkami registracijos bandymai
for (let i = 0; i < 5; i++) {
    const response = await post('/register', {
        username: 'ab',
        email: 'invalid',
        password: 'short',
        confirmPassword: 'short'
    });

    assert.equal(response.status, 400);
}

// Sestas registracijos bandymas turi buti blokuojamas
const blockedRegister = await post('/register', {
    username: 'newuser',
    email: 'newuser@example.com',
    password: 'TestPassword123!',
    confirmPassword: 'TestPassword123!'
});

assert.equal(blockedRegister.status, 429);

assert.match(
    blockedRegister.body,
    /Per daug registracijos bandymų/
);

// Tikriname, ar uzblokuotas naudotojas nebuvo sukurtas
const registeredUser = db.prepare(`
    SELECT id FROM users
    WHERE username = ?
`).get('newuser');

assert.equal(registeredUser, undefined);
});
