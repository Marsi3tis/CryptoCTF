const express = require('express');
const db = require('../database/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Uzdaviniu katalogas
router.get('/challenges', requireAuth, (req, res) => {
    const challenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.description,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        ORDER BY challenges.id
    `).all();

    res.render('challenges', { challenges });
});

// Atskiro uzdavinio puslapis
router.get('/challenges/:id', requireAuth, (req, res) => {
    const challenge = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.description,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        WHERE challenges.id = ?
    `).get(req.params.id);

    if (!challenge) {
        return res.status(404).render('error', {
            statusCode: 404,
            title: 'Uždavinys nerastas',
            message: 'Ieškomas uždavinys neegzistuoja.'
        });
    }

    res.render('challenge', { challenge });
});

module.exports = router;
