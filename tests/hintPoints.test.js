process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');

const {
    getUnlockedHints,
    calculateHintPoints,
    getAvailablePoints
} = require('../utils/hintPoints');

// Tasku skaiciavimo testai
test('Hint points calculation', () => {

    for (const points of [100, 200, 300]) {

        assert.equal(
            calculateHintPoints(points, 0),
            points
        );

        assert.equal(
            calculateHintPoints(points, 1),
            points / 2
        );

        assert.equal(
            calculateHintPoints(points, 2),
            points / 4
        );
    }

    // Trupmeniniai taskai apvalinami zemyn
    assert.equal(calculateHintPoints(101, 1), 50);
    assert.equal(calculateHintPoints(101, 2), 25);

    // Minimalus tasku skaicius
    assert.equal(calculateHintPoints(1, 2), 1);
    assert.equal(calculateHintPoints(100, 20), 1);
});

// Uzuominu issaugojimo testai
test('User hint storage and individual points', async (t) => {

    t.after(() => db.close());

    const insertUser = db.prepare(`
        INSERT INTO users (
            username, email, password_hash, role
        )
        VALUES (?, ?, ?, 'user')
    `);

    const user1 = insertUser.run(
        'HintPlayerOne',
        'hint1@example.com',
        'test-hash'
    ).lastInsertRowid;

    const user2 = insertUser.run(
        'HintPlayerTwo',
        'hint2@example.com',
        'test-hash'
    ).lastInsertRowid;

    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Hint test category').lastInsertRowid;

    const challengeId = db.prepare(`
        INSERT INTO challenges (
            category_id, title, description,
            difficulty, points, flag_hash
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(
        categoryId,
        'Hint Test Challenge',
        'Test description',
        'Lengvas',
        100,
        'test-hash'
    ).lastInsertRowid;

    const insertHint = db.prepare(`
        INSERT INTO user_hints (
            user_id,
            challenge_id,
            hint_number
        )
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, challenge_id, hint_number)
        DO NOTHING
    `);

    // Pradiniai taskai
    await t.test('No hints unlocked', () => {

        assert.deepEqual(
            getUnlockedHints(user1, challengeId),
            []
        );

        assert.equal(
            getAvailablePoints(user1, challengeId, 100),
            100
        );
    });

    // Pirma uzuomina
    await t.test('First hint reduces points by 50 percent', () => {

        insertHint.run(user1, challengeId, 1);

        assert.deepEqual(
            getUnlockedHints(user1, challengeId),
            [1]
        );

        assert.equal(
            getAvailablePoints(user1, challengeId, 100),
            50
        );
    });

    // Pakartotinis atrakinimas
    await t.test('Duplicate hint does not reduce points', () => {

        const result = insertHint.run(
            user1, challengeId, 1
        );

        assert.equal(result.changes, 0);

        assert.equal(
            getAvailablePoints(user1, challengeId, 100),
            50
        );
    });

    // Antra uzuomina
    await t.test('Second hint reduces remaining points', () => {

        insertHint.run(user1, challengeId, 2);

        assert.deepEqual(
            getUnlockedHints(user1, challengeId),
            [1, 2]
        );

        assert.equal(
            getAvailablePoints(user1, challengeId, 100),
            25
        );
    });

    // Kito naudotojo taskai nesikeicia
    await t.test('Hints are isolated between users', () => {

        assert.deepEqual(
            getUnlockedHints(user2, challengeId),
            []
        );

        assert.equal(
            getAvailablePoints(user2, challengeId, 100),
            100
        );
    });
});