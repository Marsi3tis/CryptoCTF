const express = require('express');
const db = require('../database/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Administratoriaus puslapis
router.get('/admin', requireAdmin, (req, res) => {
    res.render('admin');
});

// Administratoriaus uzdaviniu sarasas
router.get('/admin/challenges', requireAdmin, (req, res) => {
    const challenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        ORDER BY challenges.id
    `).all();

    res.render('admin-challenges', { challenges });
});

module.exports = router;
