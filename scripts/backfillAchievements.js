const db = require('../database/db');
const { unlockAchievements } = require('../utils/achievements');

// Ankstesniu naudotoju pasiekimu atkurimas
const backfillAchievements = db.transaction(() => {

    const users = db.prepare(`
        SELECT DISTINCT user_id
        FROM solves
    `).all();

    let unlockedCount = 0;

    for (const user of users) {

        const unlocked = unlockAchievements(user.user_id);

        unlockedCount += unlocked.length;
    }

    return {
        users: users.length,
        unlocked: unlockedCount
    };
});

try {

    const result = backfillAchievements.immediate();

    console.log('Patikrinta naudotoju:', result.users);
    console.log('Naujai atrakinta pasiekimu:', result.unlocked);

} catch (error) {

    console.error('Pasiekimu migracija nepavyko:', error.message);
    process.exitCode = 1;

} finally {

    db.close();
}