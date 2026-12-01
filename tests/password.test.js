
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../utils/password');

async function runTests() {
    const password = 'TestPassword123!';

    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    // Tikriname ar naudojamas Argon2id
    assert.ok(hash1.startsWith('$argon2id$'));
    console.log('TEST 1: Argon2id - OK');

    // Tikriname atsitiktinio salt veikima
    assert.notEqual(hash1, hash2);
    console.log('TEST 2: Random salt - OK');

    // Tikriname teisinga slaptazodi
    assert.equal(await verifyPassword(hash1, password), true);
    console.log('TEST 3: Correct password - OK');

    // Tikriname neteisinga slaptazodi
    assert.equal(await verifyPassword(hash1, 'WrongPassword'), false);
    console.log('TEST 4: Incorrect password - OK');

    console.log('All tests passed!');
}

runTests().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
