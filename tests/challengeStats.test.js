process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const { getChallengeStats } = require('../utils/challengeStats');

test('Challenge statistics', async (t) => {

    t.after(() => db.close());

    // Testiniu naudotoju sukurimas
    const insertUser = db.prepare(`
        INSERT INTO users (username, email, password_hash, role)
        VALUES (?, ?, ?, ?)
    `);

    const user1 = insertUser.run(
        'PlayerOne', 'one@example.com', 'test-hash', 'user'
    ).lastInsertRowid;

    const user2 = insertUser.run(
        'PlayerTwo', 'two@example.com', 'test-hash', 'user'
    ).lastInsertRowid;

    const user3 = insertUser.run(
        'PlayerThree', 'three@example.com', 'test-hash', 'user'
    ).lastInsertRowid;

    const admin = insertUser.run(
        'AdminPlayer', 'admin@example.com', 'test-hash', 'admin'
    ).lastInsertRowid;

    // Testines kategorijos sukurimas
    const categoryId = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `).run('Test category').lastInsertRowid;

    // Testinio uzdavinio sukurimas
    const challengeId = db.prepare(`
        INSERT INTO challenges (
            category_id, title, description,
            difficulty, points, flag_hash
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(
        categoryId,
        'Test Challenge',
        'Test description',
        'Lengvas',
        100,
        'test-hash'
    ).lastInsertRowid;

    const insertSubmission = db.prepare(`
        INSERT INTO submissions (
            user_id, challenge_id, is_correct
        )
        VALUES (?, ?, ?)
    `);

    const insertSolve = db.prepare(`
        INSERT INTO solves (
            user_id, challenge_id, points_earned, solved_at
        )
        VALUES (?, ?, ?, ?)
    `);

    // 1. Uzdavinys dar nebuvo sprestas
    await t.test('Empty statistics', () => {

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.solved, 0);
        assert.equal(stats.attempted, 0);
        assert.equal(stats.solveRate, 0);
        assert.equal(stats.firstSolve, null);
    });

    // 2. Keli to paties naudotojo bandymai
    await t.test('Repeated attempts count once', () => {

        insertSubmission.run(user1, challengeId, 0);
        insertSubmission.run(user1, challengeId, 0);
        insertSubmission.run(user1, challengeId, 0);

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.attempted, 1);
        assert.equal(stats.solved, 0);
        assert.equal(stats.solveRate, 0);
    });

    // 3. Administratoriaus sprendimas ignoruojamas
    await t.test('Admin is excluded', () => {

        insertSubmission.run(admin, challengeId, 1);

        insertSolve.run(
            admin, challengeId, 100,
            '2026-01-01 10:00:00'
        );

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.attempted, 1);
        assert.equal(stats.solved, 0);
        assert.equal(stats.firstSolve, null);
    });

    // 4. Pirmasis teisingas sprendimas
    await t.test('First solve', () => {

        insertSubmission.run(user1, challengeId, 1);

        insertSolve.run(
            user1, challengeId, 100,
            '2026-01-01 11:00:00'
        );

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.solved, 1);
        assert.equal(stats.attempted, 1);
        assert.equal(stats.solveRate, 100);
        assert.equal(stats.firstSolve.username, 'PlayerOne');
    });

    // 5. Antras naudotojas pateikia neteisinga atsakyma
    await t.test('Solve rate decreases to 50 percent', () => {

        insertSubmission.run(user2, challengeId, 0);

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.solved, 1);
        assert.equal(stats.attempted, 2);
        assert.equal(stats.solveRate, 50);
    });

    // 6. Antras naudotojas issprendzia uzdavini
    await t.test('Multiple solves', () => {

        insertSubmission.run(user2, challengeId, 1);

        insertSolve.run(
            user2, challengeId, 100,
            '2026-01-01 11:00:00'
        );

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.solved, 2);
        assert.equal(stats.attempted, 2);
        assert.equal(stats.solveRate, 100);
        assert.equal(stats.firstSolve.username, 'PlayerOne');
    });

    // 7. Ankstesnis sprendimas be bandymu istorijos
    await t.test('Solve without submission history', () => {

        insertSolve.run(
            user3, challengeId, 100,
            '2026-01-01 13:00:00'
        );

        const stats = getChallengeStats(challengeId);

        assert.equal(stats.solved, 3);
        assert.equal(stats.attempted, 3);
        assert.equal(stats.solveRate, 100);
        assert.equal(stats.firstSolve.username, 'PlayerOne');
    });
});