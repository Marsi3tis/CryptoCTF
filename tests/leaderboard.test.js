process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const path = require('node:path');

const db = require('../database/db');
const authRoutes = require('../routes/auth');
const leaderboardRoutes = require('../routes/leaderboard');

const { loadCurrentUser } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');

test('Lyderiu lenteles veikimas ir reitingavimas', async (t) => {

    const app = express();

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    app.locals.csrfToken = 'test-token';

    app.use(express.urlencoded({ extended: false }));

    app.use(session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false
    }));

    app.use(loadCurrentUser);

    app.use((req, res, next) => {
        res.locals.currentPath = req.path;
        next();
    });

    app.use(authRoutes);
    app.use(leaderboardRoutes);

    // Testavimo naudotoju sukurimas
    const password = 'TestPassword123!';
    const passwordHash = await hashPassword(password);

    const insertUser = db.prepare(`
        INSERT INTO users
        (username, email, password_hash, role)
        VALUES (?, ?, ?, ?)
    `);

    const firstUser = insertUser.run(
        'FirstPlayer',
        'first@example.com',
        passwordHash,
        'user'
    ).lastInsertRowid;

    const secondUser = insertUser.run(
        'SecondPlayer',
        'second@example.com',
        passwordHash,
        'user'
    ).lastInsertRowid;

    const thirdUser = insertUser.run(
        'ThirdPlayer',
        'third@example.com',
        passwordHash,
        'user'
    ).lastInsertRowid;

    const adminUser = insertUser.run(
        'AdminPlayer',
        'admin@example.com',
        passwordHash,
        'admin'
    ).lastInsertRowid;

    insertUser.run(
        'InactivePlayer',
        'inactive@example.com',
        passwordHash,
        'user'
    );

    // Testavimo kategorija
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Testavimo kategorija').lastInsertRowid;

    // Testavimo uzdaviniai
    const insertChallenge = db.prepare(`
        INSERT INTO challenges
        (category_id, title, description, difficulty, points, flag_hash)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const challenge1 = insertChallenge.run(
        categoryId,
        'Challenge 1',
        'Testavimo uzdavinys',
        'Lengvas',
        500,
        'test-hash-1'
    ).lastInsertRowid;

    const challenge2 = insertChallenge.run(
        categoryId,
        'Challenge 2',
        'Testavimo uzdavinys',
        'Vidutinis',
        500,
        'test-hash-2'
    ).lastInsertRowid;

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

    // 1. Tuscios lyderiu lenteles patikrinimas
    const emptyPage = await request('/leaderboard');

    assert.equal(emptyPage.status, 200);
    assert.match(emptyPage.body, /Dar niekas neišsprendė/);

    // Issprestu uzdaviniu irasai
    const insertSolve = db.prepare(`
        INSERT INTO solves
        (user_id, challenge_id, points_earned, solved_at)
        VALUES (?, ?, ?, ?)
    `);

    // Pirmas naudotojas - 250 tasku
    insertSolve.run(
        firstUser,
        challenge1,
        100,
        '2026-12-01 10:00:00'
    );

    insertSolve.run(
        firstUser,
        challenge2,
        150,
        '2026-12-01 11:00:00'
    );

    // Antras naudotojas - 250 tasku, bet veliau
    insertSolve.run(
        secondUser,
        challenge1,
        250,
        '2026-12-02 10:00:00'
    );

    // Trecias naudotojas - 100 tasku
    insertSolve.run(
        thirdUser,
        challenge1,
        100,
        '2026-12-01 09:00:00'
    );

    // Administratorius - 999 taskai
    insertSolve.run(
        adminUser,
        challenge1,
        999,
        '2026-12-01 08:00:00'
    );

    // 2. Puslapis pasiekiamas neprisijungus
    const leaderboardPage = await request('/leaderboard');

    assert.equal(leaderboardPage.status, 200);

    // Paimama tik pagrindine reitingo lentele
    const table = leaderboardPage.body.match(
        /<tbody>([\s\S]*?)<\/tbody>/
    );

    assert.ok(table);

    const tableBody = table[1];

    // 3. Naudotoju rikiavimo patikrinimas
    const firstPosition = tableBody.indexOf('FirstPlayer');
    const secondPosition = tableBody.indexOf('SecondPlayer');
    const thirdPosition = tableBody.indexOf('ThirdPlayer');

    assert.ok(firstPosition >= 0);
    assert.ok(secondPosition > firstPosition);
    assert.ok(thirdPosition > secondPosition);

    // 4. Administratorius nepatenka i reitinga
    assert.doesNotMatch(tableBody, /AdminPlayer/);

    // 5. Nieko neissprendes naudotojas nepatenka
    assert.doesNotMatch(tableBody, /InactivePlayer/);

    // 6. Tasku ir issprestu uzdaviniu patikrinimas
    assert.match(
        tableBody,
        /#1\s*<\/td>\s*<td>\s*FirstPlayer\s*<\/td>\s*<td>\s*2\/2\s*<\/td>\s*<td[^>]*>\s*250/
    );

    assert.match(
        tableBody,
        /#2\s*<\/td>\s*<td>\s*SecondPlayer\s*<\/td>\s*<td>\s*1\/2\s*<\/td>\s*<td[^>]*>\s*250/
    );

    assert.match(
        tableBody,
        /#3\s*<\/td>\s*<td>\s*ThirdPlayer\s*<\/td>\s*<td>\s*1\/2\s*<\/td>\s*<td[^>]*>\s*100/
    );

    // 7. Privatumo patikrinimas
    assert.doesNotMatch(
        leaderboardPage.body,
        /@example\.com/
    );

    assert.ok(
        !leaderboardPage.body.includes(passwordHash)
    );

    assert.doesNotMatch(
        leaderboardPage.body,
        /test-hash-[12]/
    );

    // 8. Naudotojo prisijungimas
    const login = await request('/login', 'POST', {
        identifier: 'SecondPlayer',
        password
    });

    assert.equal(login.status, 303);
    assert.ok(login.cookie);

    const cookie = login.cookie.split(';')[0];

    // 9. Asmeninio reitingo patikrinimas
    const personalPage = await request(
        '/leaderboard',
        'GET',
        undefined,
        cookie
    );

    assert.equal(personalPage.status, 200);

    assert.match(
        personalPage.body,
        /class="leaderboard-personal/
    );

    assert.match(
        personalPage.body,
        /<strong>#2<\/strong>/
    );

    const currentRow = personalPage.body.match(
        /<tr class="leaderboard-current-user">([\s\S]*?)<\/tr>/
    );

    assert.ok(currentRow);
    assert.match(currentRow[1], /SecondPlayer/);
    assert.match(currentRow[1], /#2/);
});