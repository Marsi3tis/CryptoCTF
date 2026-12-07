process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const achievements = require('../database/achievement-data');

const {
    unlockAchievements,
    getUserAchievements
} = require('../utils/achievements');

test('Naudotoju pasiekimu sistema', (t) => {

    t.after(() => db.close());

    // Testavimo naudotojai
    const insertUser = db.prepare(`
        INSERT INTO users
        (username, email, password_hash)
        VALUES (?, ?, ?)
    `);

    const userId = insertUser.run(
        'AchievementPlayer',
        'player@example.com',
        'test-password-hash'
    ).lastInsertRowid;

    const otherUserId = insertUser.run(
        'OtherPlayer',
        'other@example.com',
        'test-password-hash'
    ).lastInsertRowid;

    // Atrakintu pasiekimu identifikatoriai
    function unlockedKeys(id) {
        return getUserAchievements(id)
            .filter(achievement => achievement.unlocked)
            .map(achievement => achievement.key);
    }

    // 1. Naujas naudotojas neturi pasiekimu
    assert.equal(achievements.length, 12);
    assert.equal(getUserAchievements(userId).length, 12);
    assert.equal(unlockAchievements(userId).length, 0);
    assert.equal(unlockedKeys(userId).length, 0);

    // Testavimo kategorijos
    const insertCategory = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
    `);

    const classicalId = insertCategory.run(
        'Klasikiniai šifrai'
    ).lastInsertRowid;

    const rsaId = insertCategory.run(
        'RSA'
    ).lastInsertRowid;

    // Testavimo uzdaviniai
    const insertChallenge = db.prepare(`
        INSERT INTO challenges
        (category_id, title, description,
         difficulty, points, flag_hash)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const challengeIds = [];

    // Sukuriama 10 uzdaviniu po 100 tasku
    for (let i = 0; i < 10; i++) {

        const difficulty = i < 4
            ? 'Lengvas'
            : i < 7
                ? 'Vidutinis'
                : 'Sunkus';

        const categoryId = i >= 8
            ? rsaId
            : classicalId;

        const result = insertChallenge.run(
            categoryId,
            `Challenge ${i + 1}`,
            'Testavimo uzdavinys',
            difficulty,
            100,
            `test-hash-${i}`
        );

        challengeIds.push(result.lastInsertRowid);
    }

    // Atsakymu registravimas
    const insertSubmission = db.prepare(`
        INSERT INTO submissions
        (user_id, challenge_id, is_correct)
        VALUES (?, ?, ?)
    `);

    const insertSolve = db.prepare(`
        INSERT INTO solves
        (user_id, challenge_id, points_earned)
        VALUES (?, ?, ?)
    `);

    // Teisingo sprendimo imitavimas
    function solveChallenge(index) {

        const challengeId = challengeIds[index];

        insertSubmission.run(
            userId,
            challengeId,
            1
        );

        insertSolve.run(
            userId,
            challengeId,
            100
        );

        return unlockAchievements(userId);
    }

    // 2. Neteisingas atsakymas nesuteikia pasiekimu
    insertSubmission.run(
        userId,
        challengeIds[0],
        0
    );

    assert.equal(unlockAchievements(userId).length, 0);

    // 3. Pirmas issprestas uzdavinys
    const firstUnlocked = solveChallenge(0);

    assert.deepEqual(
        firstUnlocked.map(item => item.key),
        ['first_flag']
    );

    assert.ok(unlockedKeys(userId).includes('first_flag'));

    // Uzdavinys issprestas ne pirmu bandymu
    assert.ok(!unlockedKeys(userId).includes('first_try'));

    // 4. Pakartotinis tikrinimas nedubliuoja pasiekimu
    assert.equal(unlockAchievements(userId).length, 0);
    assert.equal(unlockedKeys(userId).length, 1);

    // 5. Uzdavinys issprestas pirmu bandymu
    solveChallenge(1);

    assert.ok(unlockedKeys(userId).includes('first_try'));

    // 6. Visi lengvi uzdaviniai
    solveChallenge(2);
    solveChallenge(3);

    assert.ok(unlockedKeys(userId).includes('beginner'));

    // 7. Penki uzdaviniai ir 500 tasku
    solveChallenge(4);

    assert.ok(unlockedKeys(userId).includes('code_breaker'));
    assert.ok(unlockedKeys(userId).includes('point_hunter'));

    assert.ok(!unlockedKeys(userId).includes('precision'));

    // 8. Penki uzdaviniai pirmu bandymu
    solveChallenge(5);

    assert.ok(unlockedKeys(userId).includes('precision'));

    // 9. Visi vidutiniai uzdaviniai
    solveChallenge(6);

    assert.ok(unlockedKeys(userId).includes('advanced'));

    // 10. Dar neisspresti visi sunkus ir RSA uzdaviniai
    solveChallenge(7);
    solveChallenge(8);

    assert.ok(!unlockedKeys(userId).includes('expert'));
    assert.ok(!unlockedKeys(userId).includes('rsa_master'));
    assert.ok(!unlockedKeys(userId).includes('crypto_legend'));

    // 11. Issprendziami visi uzdaviniai
    solveChallenge(9);

    const finalAchievements = getUserAchievements(userId);

    assert.equal(unlockedKeys(userId).length, 12);

    assert.ok(
        finalAchievements.every(
            item => item.unlocked && item.unlockedAt
        )
    );

    // 12. Patikrinama ar nera pasikartojanciu irasu
    assert.equal(unlockAchievements(userId).length, 0);

    const savedCount = db.prepare(`
        SELECT COUNT(*) AS total
        FROM user_achievements
        WHERE user_id = ?
    `).get(userId).total;

    assert.equal(savedCount, 12);

    // 13. Kitas naudotojas negauna svetimu pasiekimu
    assert.equal(unlockAchievements(otherUserId).length, 0);
    assert.equal(unlockedKeys(otherUserId).length, 0);

    // 14. Naujas uzdavinys nepanaikina senu pasiekimu
    insertChallenge.run(
        rsaId,
        'New Challenge',
        'Naujas testavimo uzdavinys',
        'Sunkus',
        200,
        'new-test-hash'
    );

    unlockAchievements(userId);

    assert.equal(unlockedKeys(userId).length, 12);
    assert.ok(unlockedKeys(userId).includes('crypto_legend'));
    assert.ok(unlockedKeys(userId).includes('rsa_master'));
});