const db = require('../database/db');

// Bendros platformos statistikos gavimas
function getPlatformStats() {
    return db.prepare(`
        SELECT
            (
                SELECT COUNT(*)
                FROM users
                WHERE role = 'user'
            ) AS total_users,

            (
                SELECT COUNT(*)
                FROM challenges
            ) AS total_challenges,

            (
                SELECT COUNT(*)
                FROM solves
                INNER JOIN users
                    ON solves.user_id = users.id
                WHERE users.role = 'user'
            ) AS total_solves,

            (
                SELECT COALESCE(SUM(solves.points_earned), 0)
                FROM solves
                INNER JOIN users
                    ON solves.user_id = users.id
                WHERE users.role = 'user'
            ) AS total_points
    `).get();
}

module.exports = { getPlatformStats };