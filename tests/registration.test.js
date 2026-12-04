process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const path = require('node:path');
const db = require('../database/db');
const authRoutes = require('../routes/auth');
const { verifyPassword } = require('../utils/password');

test('Registracija laikinoje duomenu bazeje', async (t) => {

    // Testavimo serverio konfiguracija
    const app = express();

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    app.locals.currentUser = null;
    app.locals.csrfToken = 'test-token';

    app.use(express.urlencoded({ extended: false }));
    app.use(authRoutes);

    // Serverio paleidimas free port
    const server = await new Promise((resolve, reject) => {
        const listener = app.listen(
            0,
            '127.0.0.1',
            () => resolve(listener)
        );

        listener.once('error', reject);
    });

    // Serverio ir duomenu bazes uzdarymas
    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        db.close();
    });

    const url = `http://127.0.0.1:${server.address().port}/register`;

    // Testavimo naudotojas
    const data = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'TestPassword123!',
        confirmPassword: 'TestPassword123!'
    };

    // Registracijos uzklausa
    const register = (values) => fetch(url, {
        method: 'POST',
        body: new URLSearchParams(values),
        redirect: 'manual'
    });

    // Sekminga registracija
    const response = await register(data);

    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/login');

    await response.text();

    // Naudotojo patikrinimas duomenu bazeje
    const user = db.prepare(`
        SELECT * FROM users
        WHERE username = ?
    `).get(data.username);

    assert.ok(user);
    assert.equal(user.email, data.email);
    assert.equal(user.role, 'user');

    // Slaptazodzio maisos patikrinimas
    assert.ok(user.password_hash.startsWith('$argon2id$'));

    assert.equal(
        await verifyPassword(user.password_hash, data.password),
        true
    );

    // Pasikartojancios registracijos tikrinimas
    const duplicate = await register(data);

    assert.equal(duplicate.status, 409);

    await duplicate.text();

    // Netinkamu registracijos duomenu tikrinimas
    const invalid = await register({
        ...data,
        username: 'ab'
    });

    assert.equal(invalid.status, 400);

    await invalid.text();

    // Tikriname ar sukurtas tik vienas naudotojas
    const result = db.prepare(`
        SELECT COUNT(*) AS count
        FROM users
    `).get();

    assert.equal(result.count, 1);
});
