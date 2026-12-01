
const assert = require('node:assert/strict');
const db = require('../database/db');
const { verifyPassword } = require('../utils/password');

async function runTests() {
    const user = db.prepare(`
        SELECT * FROM users
        WHERE username = ?
    `).get('testuser');

    // Tikriname ar naudotojas egzistuoja
    assert.ok(user);
    console.log('TEST 1: User exists - OK');

    // Tikriname pasta
    assert.equal(user.email, 'test@example.com');
    console.log('TEST 2: Email - OK');

    // Tikriname naudotojo vaidmeni
    assert.equal(user.role, 'user');
    console.log('TEST 3: Default role - OK');

    // Tikriname slaptazodzio maisa
    assert.ok(user.password_hash.startsWith('$argon2id$'));
    console.log('TEST 4: Password hash - OK');

    // Tikriname slaptazodzio atitikima
    assert.equal(
        await verifyPassword(user.password_hash, 'TestPassword123!'),
        true
    );
    console.log('TEST 5: Password verification - OK');

    console.log('All registration tests passed!');
}

runTests().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
