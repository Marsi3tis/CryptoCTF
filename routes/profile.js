const express = require('express');
const db = require('../database/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Naudotojo profilis
router.get('/profile', requireAuth, (req, res) => {

    const userId = req.user.id;

    // Surinkti taskai ir isspresti uzdaviniai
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

    // Naudotojo bandymu statistika
    const attempts = db.prepare(`
        SELECT
            COUNT(*) AS total,
            COALESCE(SUM(is_correct), 0) AS correct
        FROM submissions
        WHERE user_id = ?
    `).get(userId);

    // Uzdaviniu sprendimo progresas
    const progress = totalChallenges > 0
        ? (stats.solved / totalChallenges) * 100
        : 0;

    // Teisingu atsakymu procentas
    const accuracy = attempts.total > 0
        ? (attempts.correct / attempts.total) * 100
        : 0;

    // Issprestu uzdaviniu istorija
    const solvedChallenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.difficulty,
            categories.name AS category,
            solves.points_earned,
            solves.solved_at
        FROM solves
        INNER JOIN challenges
            ON solves.challenge_id = challenges.id
        INNER JOIN categories
            ON challenges.category_id = categories.id
        WHERE solves.user_id = ?
        ORDER BY solves.solved_at DESC, solves.id DESC
    `).all(userId);

    // Duomenu perdavimas EJS sablonui
    res.render('profile', {
        username: req.user.username,
        role: req.user.role,
        stats,
        totalChallenges,
        attempts,
        progress,
        accuracy,
        solvedChallenges
    });
});

module.exports = router;
