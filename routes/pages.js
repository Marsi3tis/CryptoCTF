const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Pagrindinis puslapis
router.get('/', requireAuth, (req, res) => {
    res.render('index');
});

// Zaidimo puslapis
router.get('/game', requireAuth, (req, res) => {
    res.render('game');
});

module.exports = router;
