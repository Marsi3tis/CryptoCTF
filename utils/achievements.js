const db = require('../database/db');
const achievements = require('../database/achievement-data');

// Naudotojo pasiekimu salygu tikrinimas
function getAchievementConditions(userId) {

    // Isspresti uzdaviniai ir surinkti taskai
    const stats = db.prepare(`
        SELECT
            COUNT(*) AS solved,
            COALESCE(SUM(points_earned), 0) AS total_points
        FROM solves
        WHERE user_id = ?
    `).get(userId);

    // Bendras uzdaviniu skaicius
    const totalChallenges = db.prepare(`
        SELECT COUNT(*) AS total
        FROM challenges
    `).get().total;

    // Pirmu bandymu isspresti uzdaviniai
    const firstTry = db.prepare(`
        SELECT COUNT(*) AS total
        FROM solves
        INNER JOIN submissions
            ON submissions.id = (
                SELECT MIN(s.id)
                FROM submissions AS s
                WHERE s.user_id = solves.user_id
                    AND s.challenge_id = solves.challenge_id
            )
        WHERE solves.user_id = ?
            AND submissions.is_correct = 1
    `).get(userId).total;

    // Statistika pagal uzdaviniu sudetinguma
    const difficulties = db.prepare(`
        SELECT
            challenges.difficulty,
            COUNT(challenges.id) AS total,
            COUNT(solves.id) AS solved
        FROM challenges
        LEFT JOIN solves
            ON challenges.id = solves.challenge_id
            AND solves.user_id = ?
        GROUP BY challenges.difficulty
    `).all(userId);

    // Patikrinama ar isspresti visi sudetingumo uzdaviniai
    function allDifficultySolved(difficulty) {

        const result = difficulties.find(
            item => item.difficulty === difficulty
        );

        return !!result &&
            result.total > 0 &&
            result.solved === result.total;
    }

    // RSA kategorijos statistika
    const rsa = db.prepare(`
        SELECT
            COUNT(challenges.id) AS total,
            COUNT(solves.id) AS solved
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        LEFT JOIN solves
            ON challenges.id = solves.challenge_id
            AND solves.user_id = ?
        WHERE categories.name = 'RSA'
    `).get(userId);

    // Visu pasiekimu salygos
    return {
        first_flag: stats.solved >= 1,
        code_breaker: stats.solved >= 5,
        cryptographer: stats.solved >= 10,

        crypto_legend:
            totalChallenges > 0 &&
            stats.solved === totalChallenges,

        first_try: firstTry >= 1,
        precision: firstTry >= 5,

        beginner: allDifficultySolved('Lengvas'),
        advanced: allDifficultySolved('Vidutinis'),
        expert: allDifficultySolved('Sunkus'),

        rsa_master:
            rsa.total > 0 &&
            rsa.solved === rsa.total,

        point_hunter: stats.total_points >= 500,
        point_master: stats.total_points >= 1000
    };
}

// Pasiekimu atrakinimas
const unlockAchievements = db.transaction((userId) => {

    const conditions = getAchievementConditions(userId);

    const newlyUnlocked = [];

    const insertAchievement = db.prepare(`
        INSERT INTO user_achievements
            (user_id, achievement_key)
        VALUES (?, ?)
        ON CONFLICT (user_id, achievement_key)
        DO NOTHING
    `);

    // Patikrinamas kiekvienas pasiekimas
    for (const achievement of achievements) {

        if (!conditions[achievement.key]) {
            continue;
        }

        const result = insertAchievement.run(
            userId,
            achievement.key
        );

        // Pridedami tik naujai atrakinti pasiekimai
        if (result.changes > 0) {
            newlyUnlocked.push(achievement);
        }
    }

    return newlyUnlocked;
});

// Naudotojo pasiekimu gavimas
function getUserAchievements(userId) {

    const unlocked = db.prepare(`
        SELECT
            achievement_key,
            unlocked_at
        FROM user_achievements
        WHERE user_id = ?
    `).all(userId);

    const unlockedMap = new Map(
        unlocked.map(item => [
            item.achievement_key,
            item.unlocked_at
        ])
    );

    // Sujungiami atrakinti ir uzrakinti pasiekimai
    return achievements.map(achievement => ({
        ...achievement,

        unlocked: unlockedMap.has(achievement.key),

        unlockedAt:
            unlockedMap.get(achievement.key) || null
    }));
}

module.exports = {
    unlockAchievements,
    getUserAchievements
};