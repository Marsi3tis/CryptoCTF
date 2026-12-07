const express = require('express');
const { requireAuth } = require('../middleware/auth');
const db = require('../database/db');
const router = express.Router();

// Pagrindinis puslapis
router.get('/', requireAuth, (req, res) => {
    // Bendra platformos statistika
    const platformStats = db.prepare(`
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
    res.render('index', {
        platformStats
    });
});

// Zaidimo puslapis
router.get('/game', requireAuth, (req, res) => {
    res.render('game');
});

// Apie mus puslapis
router.get('/about', (req, res) => {
    res.render('about');
});
module.exports = router;
