process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../database/db');

// Testavimo naudotoju pridejimas
const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash)
    VALUES (?, ?, ?)
`);

insertUser.run(
    'testuser',
    'test@example.com',
    'test-hash'
);

// Naudotojo vardo unikalumo tikrinimas
test('Naudotojo vardas nepriklauso nuo raidziu dydzio', () => {

    assert.throws(() => {
        insertUser.run(
            'TestUser',
            'another@example.com',
            'test-hash'
        );
    }, {
        code: 'SQLITE_CONSTRAINT_UNIQUE'
    });
});

// pasto unikalumo tikrinimas
test('El. pastas nepriklauso nuo raidziu dydzio', () => {

    assert.throws(() => {
        insertUser.run(
            'anotheruser',
            'TEST@EXAMPLE.COM',
            'test-hash'
        );
    }, {
        code: 'SQLITE_CONSTRAINT_UNIQUE'
    });
});

// Skirtingu naudotoju pridejimas
test('Unikalus naudotojas sukuriamas sekmingai', () => {

    assert.doesNotThrow(() => {
        insertUser.run(
            'anotheruser',
            'another@example.com',
            'test-hash'
        );
    });

    const result = db.prepare(`
        SELECT COUNT(*) AS count FROM users
    `).get();

    assert.equal(result.count, 2);
});

// Duomenu bazes uzdarymas
test.after(() => {
    db.close();
});
