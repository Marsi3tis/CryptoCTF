process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'a'.repeat(64);

const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../server');
const db = require('../database/db');
const {
    hashPassword,
    verifyPassword
} = require('../utils/password');

test('Paskyros nustatymai ir sesiju atsaukimas', async (t) => {

    const server = app.listen(0, '127.0.0.1');

    t.after(() => {
        server.close();
    });

    await new Promise(resolve => {
        if (server.listening) {
            resolve();
        } else {
            server.once('listening', resolve);
        }
    });

    const baseUrl =
        `http://127.0.0.1:${server.address().port}`;

    const oldPassword = 'TestPassword123456';
    const newPassword = 'NewTestPassword123456';

    // Testiniu naudotoju sukurimas
    const passwordHash = await hashPassword(oldPassword);

    const insertUser = db.prepare(`
        INSERT INTO users (username, email, password_hash)
        VALUES (?, ?, ?)
    `);

    const userId = insertUser.run(
        'SettingsUser',
        'settings@example.com',
        passwordHash
    ).lastInsertRowid;

    insertUser.run(
        'OtherUser',
        'other@example.com',
        passwordHash
    );

    // Atskira narsykles sesija
    function createClient() {

        let cookie = '';

        return async function request(url, data) {

            const headers = {};

            if (cookie) {
                headers.Cookie = cookie;
            }

            if (data) {
                headers['Content-Type'] =
                    'application/x-www-form-urlencoded';
            }

            const response = await fetch(baseUrl + url, {
                method: data ? 'POST' : 'GET',
                headers,
                body: data
                    ? new URLSearchParams(data)
                    : undefined,
                redirect: 'manual'
            });

            const setCookie =
                response.headers.get('set-cookie');

            if (setCookie) {
                cookie = setCookie.split(';')[0];
            }

            return {
                status: response.status,
                location: response.headers.get('location'),
                html: await response.text()
            };
        };
    }

    // CSRF zetono gavimas
    function getCsrf(html) {

        const match = html.match(
            /name="_csrf"\s+value="([^"]+)"/
        );

        assert.ok(match, 'CSRF zetonas nerastas');

        return match[1];
    }

    // Prisijungimas
    async function login(client, identifier, password) {

        const page = await client('/login');

        return client('/login', {
            identifier,
            password,
            _csrf: getCsrf(page.html)
        });
    }

    // Paskyros nustatymu uzklausa
    async function settingsPost(client, url, data) {

        const page = await client('/settings');

        assert.equal(page.status, 200);

        return client(url, {
            ...data,
            _csrf: getCsrf(page.html)
        });
    }

    const client = createClient();
    const secondClient = createClient();

    // 1. Neprisijungusio naudotojo prieiga
    const guest = createClient();
    const guestResponse = await guest('/settings');

    assert.equal(guestResponse.status, 302);
    assert.equal(guestResponse.location, '/login');

    // 2. Prisijungimas
    const loginResponse = await login(
        client,
        'SettingsUser',
        oldPassword
    );

    assert.equal(loginResponse.status, 303);

    // 3. Nustatymu puslapio pasiekiamumas
    const settingsPage = await client('/settings');

    assert.equal(settingsPage.status, 200);
    assert.ok(settingsPage.html.includes('SettingsUser'));

    // 4. CSRF apsauga
    const csrfResponse = await client('/settings/account', {
        username: 'ChangedUser',
        email: 'changed@example.com',
        currentPassword: oldPassword
    });

    assert.equal(csrfResponse.status, 403);

    // 5. Neteisingas dabartinis slaptazodis
    const wrongPassword = await settingsPost(
        client,
        '/settings/account',
        {
            username: 'ChangedUser',
            email: 'changed@example.com',
            currentPassword: 'wrong-password'
        }
    );

    assert.equal(wrongPassword.status, 401);

    // 6. Pasikartojantis naudotojo vardas
    const duplicate = await settingsPost(
        client,
        '/settings/account',
        {
            username: 'OtherUser',
            email: 'changed@example.com',
            currentPassword: oldPassword
        }
    );

    assert.equal(duplicate.status, 409);

    // 7. Sekmingas paskyros duomenu keitimas
    const accountUpdate = await settingsPost(
        client,
        '/settings/account',
        {
            username: 'ChangedUser',
            email: 'changed@example.com',
            currentPassword: oldPassword
        }
    );

    assert.equal(accountUpdate.status, 303);

    const updatedUser = db.prepare(`
        SELECT username, email
        FROM users
        WHERE id = ?
    `).get(userId);

    assert.equal(updatedUser.username, 'ChangedUser');
    assert.equal(updatedUser.email, 'changed@example.com');

    // 8. Prisijungimas antroje sesijoje
    const secondLogin = await login(
        secondClient,
        'ChangedUser',
        oldPassword
    );

    assert.equal(secondLogin.status, 303);

    // 9. Slaptazodzio keitimas
    const passwordUpdate = await settingsPost(
        client,
        '/settings/password',
        {
            currentPassword: oldPassword,
            newPassword,
            confirmPassword: newPassword
        }
    );

    assert.equal(passwordUpdate.status, 303);

    const passwordData = db.prepare(`
        SELECT password_hash, auth_version
        FROM users
        WHERE id = ?
    `).get(userId);

    assert.equal(passwordData.auth_version, 1);

    assert.equal(
        await verifyPassword(
            passwordData.password_hash,
            newPassword
        ),
        true
    );

    assert.equal(
        await verifyPassword(
            passwordData.password_hash,
            oldPassword
        ),
        false
    );

    // 10. Dabartine sesija lieka aktyvi
    const activeSession = await client('/settings');

    assert.equal(activeSession.status, 200);

    // 11. Kita sesija atsaukiama
    const expiredSession = await secondClient('/settings');

    assert.equal(expiredSession.status, 303);
    assert.equal(expiredSession.location, '/login');

    // 12. Istrynimas be patvirtinimo
    const unconfirmedDelete = await settingsPost(
        client,
        '/settings/delete',
        {
            currentPassword: newPassword
        }
    );

    assert.equal(unconfirmedDelete.status, 400);

    // Susijusiu testiniu duomenu sukurimas
    const categoryId = db.prepare(`
    INSERT INTO categories (name)
    VALUES (?)
`).run('Deletion Test Category').lastInsertRowid;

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
        'Deletion Test Challenge',
        'Test challenge',
        'Lengvas',
        100,
        'test-hash'
    ).lastInsertRowid;

    // Kito naudotojo ID
    const otherUser = db.prepare(`
    SELECT id FROM users
    WHERE username = ?
`).get('OtherUser');

    // Susijusiu duomenu sukurimas abiem naudotojams
    for (const id of [userId, otherUser.id]) {

        db.prepare(`
        INSERT INTO submissions (
            user_id, challenge_id, is_correct
        )
        VALUES (?, ?, 1)
    `).run(id, challengeId);

        db.prepare(`
        INSERT INTO solves (
            user_id, challenge_id, points_earned
        )
        VALUES (?, ?, 50)
    `).run(id, challengeId);

        db.prepare(`
        INSERT INTO user_achievements (
            user_id, achievement_key
        )
        VALUES (?, ?)
    `).run(id, 'test_achievement');

        db.prepare(`
        INSERT INTO user_hints (
            user_id, challenge_id, hint_number
        )
        VALUES (?, ?, 1)
    `).run(id, challengeId);
    }

    // 13. Sekmingas paskyros istrynimas
    const deleted = await settingsPost(
        client,
        '/settings/delete',
        {
            currentPassword: newPassword,
            confirmDelete: 'yes'
        }
    );

    assert.equal(deleted.status, 303);
    assert.equal(deleted.location, '/login');

    const deletedUser = db.prepare(`
        SELECT id FROM users
        WHERE id = ?
    `).get(userId);

    assert.equal(deletedUser, undefined);

    // Susijusiu duomenu istrynimo tikrinimas
    const relatedTables = [
        'submissions',
        'solves',
        'user_achievements',
        'user_hints'
    ];

    for (const table of relatedTables) {

        const deletedRecords = db.prepare(`
        SELECT COUNT(*) AS count
        FROM ${table}
        WHERE user_id = ?
    `).get(userId);

        assert.equal(
            deletedRecords.count,
            0,
            `Duomenys neistrinti is ${table}`
        );

        // Kito naudotojo duomenys turi islikti
        const otherRecords = db.prepare(`
        SELECT COUNT(*) AS count
        FROM ${table}
        WHERE user_id = ?
    `).get(otherUser.id);

        assert.equal(
            otherRecords.count,
            1,
            `Pazeisti kito naudotojo duomenys: ${table}`
        );
    }

    // Duomenu bazes rysiu vientisumo tikrinimas
    assert.deepEqual(
        db.pragma('foreign_key_check'),
        []
    );

    // 14. Istrinta paskyra nebeturi prieigos
    const finalResponse = await client('/settings');

    assert.equal(finalResponse.status, 302);
    assert.equal(finalResponse.location, '/login');

    // 15. Administratoriaus paskyros apsauga
    const adminId = db.prepare(`
        INSERT INTO users (
            username, email, password_hash, role
        )
        VALUES (?, ?, ?, 'admin')
    `).run(
        'SettingsAdmin',
        'settingsadmin@example.com',
        passwordHash
    ).lastInsertRowid;

    const adminClient = createClient();

    const adminLogin = await login(
        adminClient,
        'SettingsAdmin',
        oldPassword
    );

    assert.equal(adminLogin.status, 303);

    // Bandymas istrinti administratoriaus paskyra
    const adminDelete = await settingsPost(
        adminClient,
        '/settings/delete',
        {
            currentPassword: oldPassword,
            confirmDelete: 'yes'
        }
    );

    assert.equal(adminDelete.status, 403);

    // Administratoriaus paskyra turi islikti
    const adminAccount = db.prepare(`
        SELECT id, role
        FROM users
        WHERE id = ?
    `).get(adminId);

    assert.ok(adminAccount);
    assert.equal(adminAccount.role, 'admin');
});