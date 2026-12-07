const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getPlatformStats } = require('../utils/platformStats');

const router = express.Router();

// Pagrindinis puslapis
router.get('/', requireAuth, (req, res) => {

    // Bendra platformos statistika
    const platformStats = getPlatformStats();

    res.render('index', {
        platformStats
    });
});

// Zaidimo puslapis
router.get('/game', requireAuth, (req, res) => {

    const gameMode = req.query.mode === 'raid'
        ? 'raid'
        : 'catcher';

    res.render('game', {
        gameMode
    });
});

// Apie mus puslapis
router.get('/about', (req, res) => {
    res.render('about');
});

// Privatumo politikos puslapis
router.get('/privacy', (req, res) => {

    res.render('privacy');

});

module.exports = router;