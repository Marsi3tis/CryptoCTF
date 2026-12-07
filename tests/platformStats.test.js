process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const { getPlatformStats } = require('../utils/platformStats');

test('Bendra platformos statistika', (t) => {

    t.after(() => db.close());

    // 1. Tuscios duomenu bazes statistika
    assert.deepEqual(getPlatformStats(), {
        total_users: 0,
        total_challenges: 0,
        total_solves: 0,
        total_points: 0
    });

    // 2. Testavimo naudotojai
    const insertUser = db.prepare(`
        INSERT INTO users
        (username, email, password_hash, role)
        VALUES (?, ?, ?, ?)
    `);

    const userId = insertUser.run(
        'Player1',
        'player1@example.com',
        'test-hash',
        'user'
    ).lastInsertRowid;

    const secondUserId = insertUser.run(
        'Player2',
        'player2@example.com',
        'test-hash',
        'user'
    ).lastInsertRowid;

    const adminId = insertUser.run(
        'Admin',
        'admin@example.com',
        'test-hash',
        'admin'
    ).lastInsertRowid;

    // Administratorius neitraukiamas
    assert.equal(getPlatformStats().total_users, 2);

    // 3. Testavimo kategorija
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('RSA').lastInsertRowid;

    // 4. Testavimo uzdaviniai
    const insertChallenge = db.prepare(`
        INSERT INTO challenges
        (category_id, title, description,
         difficulty, points, flag_hash)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const firstChallengeId = insertChallenge.run(
        categoryId,
        'Challenge 1',
        'Testavimo uzdavinys',
        'Lengvas',
        100,
        'test-hash-1'
    ).lastInsertRowid;

    const secondChallengeId = insertChallenge.run(
        categoryId,
        'Challenge 2',
        'Testavimo uzdavinys',
        'Sunkus',
        200,
        'test-hash-2'
    ).lastInsertRowid;

    assert.equal(getPlatformStats().total_challenges, 2);

    // 5. Isspresti uzdaviniai
    const insertSolve = db.prepare(`
        INSERT INTO solves
        (user_id, challenge_id, points_earned)
        VALUES (?, ?, ?)
    `);

    insertSolve.run(userId, firstChallengeId, 100);
    insertSolve.run(userId, secondChallengeId, 200);
    insertSolve.run(secondUserId, firstChallengeId, 100);

    // Administratoriaus sprendimas
    insertSolve.run(adminId, secondChallengeId, 200);

    // 6. Neteisingas atsakymas
    db.prepare(`
        INSERT INTO submissions
        (user_id, challenge_id, is_correct)
        VALUES (?, ?, ?)
    `).run(secondUserId, secondChallengeId, 0);

    // 7. Galutine statistika
    assert.deepEqual(getPlatformStats(), {
        total_users: 2,
        total_challenges: 2,
        total_solves: 3,
        total_points: 400
    });

    // 8. Statistika atsinaujina pridejus sprendima
    insertSolve.run(secondUserId, secondChallengeId, 200);

    assert.deepEqual(getPlatformStats(), {
        total_users: 2,
        total_challenges: 2,
        total_solves: 4,
        total_points: 600
    });
});