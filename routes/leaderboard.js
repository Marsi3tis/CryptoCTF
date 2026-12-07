const express = require('express');
const db = require('../database/db');

const router = express.Router();

// Lyderiu lentele
router.get('/leaderboard', (req, res) => {

    // Naudotoju reitingas pagal surinktus taskus
    const leaderboard = db.prepare(`
        SELECT
            users.id,
            users.username,
            COUNT(solves.id) AS solved,
            COALESCE(SUM(solves.points_earned), 0) AS total_points,
            MAX(solves.solved_at) AS last_solved_at
        FROM users
        LEFT JOIN solves
            ON users.id = solves.user_id
        WHERE users.role = 'user'
        GROUP BY users.id, users.username
        HAVING COUNT(solves.id) > 0
        ORDER BY
            total_points DESC,
            last_solved_at ASC,
            users.id ASC
    `).all();

    // Vietos priskyrimas kiekvienam naudotojui
    const rankedUsers = leaderboard.map((user, index) => ({
        ...user,
        rank: index + 1
    }));

    // Bendras uzdaviniu skaicius
    const totalChallenges = db.prepare(`
        SELECT COUNT(*) AS total
        FROM challenges
    `).get().total;

    // Prisijungusio naudotojo vieta
    const currentUserId = req.user?.id || null;

    const currentRank = rankedUsers.find(
        user => user.id === currentUserId
    ) || null;

    // Duomenu perdavimas EJS sablonui
    res.render('leaderboard', {
        leaderboard: rankedUsers,
        topThree: rankedUsers.slice(0, 3),
        totalChallenges,
        currentUserId,
        currentRank
    });
});

module.exports = router;