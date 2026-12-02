const test = require('node:test');
const assert = require('node:assert/strict');

const {
    validateRegistration
} = require('../utils/validation');

// Teisingi demonstraciniai duomenys
const validData = {
    username: 'Matas123',
    email: 'matas@example.com',
    password: 'TestPassword123!',
    confirmPassword: 'TestPassword123!'
};

// 1. Teisinga registracija
test('Teisingi registracijos duomenys', () => {
    const result = validateRegistration(validData);

    assert.equal(result.isValid, true);
});

// 2. Per trumpas naudotojo vardas
test('Per trumpas naudotojo vardas', () => {
    const result = validateRegistration({
        ...validData,
        username: 'ab'
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.username);
});

// 3. Neteisingas el. pastas
test('Neteisingas el. pasto formatas', () => {
    const result = validateRegistration({
        ...validData,
        email: 'neteisingas-email'
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.email);
});

// 4. Per trumpas slaptazodis
test('Per trumpas slaptazodis', () => {
    const result = validateRegistration({
        ...validData,
        password: '12345',
        confirmPassword: '12345'
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.password);
});

// 5. Nesutampantys slaptazodziai
test('Slaptazodziai nesutampa', () => {
    const result = validateRegistration({
        ...validData,
        confirmPassword: 'DifferentPassword123!'
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.confirmPassword);
});

// 6. Netinkamas duomenu tipas
test('Netinkamas naudotojo vardo tipas', () => {
    const result = validateRegistration({
        ...validData,
        username: 12345
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.username);
});
