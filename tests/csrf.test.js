process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'a'.repeat(64);

const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../server');
const db = require('../database/db');

test('CSRF apsauga', async (t) => {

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

    // Gauname sesijos slapuka ir CSRF zetona
    const page = await fetch(url + '/register');

    assert.equal(page.status, 200);

    const sessionCookie = page.headers.get('set-cookie');

    assert.ok(sessionCookie);

    const cookie = sessionCookie.split(';')[0];
    const html = await page.text();

    const tokenMatch = html.match(
        /name="_csrf"\s+value="([^"]+)"/
    );

    assert.ok(tokenMatch);

    const csrfToken = tokenMatch[1];

    // Testavimo registracijos duomenys
    const data = {
        username: 'csrfuser',
        email: 'csrf@example.com',
        password: 'TestPassword123!',
        confirmPassword: 'TestPassword123!'
    };

    // Registracijos uzklausu funkcija
    async function register(body, sessionCookie = cookie) {
        const response = await fetch(url + '/register', {
            method: 'POST',
            body: new URLSearchParams(body),
            headers: sessionCookie
                ? { Cookie: sessionCookie }
                : {},
            redirect: 'manual'
        });

        return {
            status: response.status,
            body: await response.text()
        };
    }

    // 1. Uzklausa be CSRF zetono
    const missing = await register(data);

    assert.equal(missing.status, 403);

    // 2. Uzklausa su neteisingu zetonu
    const invalid = await register({
        ...data,
        _csrf: 'invalid-token'
    });

    assert.equal(invalid.status, 403);

    // 3. Teisingas zetonas be atitinkamos sesijos
    const wrongSession = await register({
        ...data,
        _csrf: csrfToken
    }, '');

    assert.equal(wrongSession.status, 403);

    // Patikriname, ar naudotojas nebuvo sukurtas
    const findUser = db.prepare(`
        SELECT id FROM users
        WHERE username = ?
    `);

    assert.equal(findUser.get('csrfuser'), undefined);

    // 4. Uzklausa su teisingu zetonu ir sesija
    const valid = await register({
        ...data,
        _csrf: csrfToken
    });

    assert.equal(valid.status, 303);

    // Naudotojas turi buti sukurtas
    assert.ok(findUser.get('csrfuser'));
});
