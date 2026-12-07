const express = require('express');
const db = require('../database/db');
const { requireAuth } = require('../middleware/auth');
const { verifyFlag } = require('../utils/flag');
const { flagLimiter } = require('../middleware/rateLimit');
const { unlockAchievements } = require('../utils/achievements');
const challengeFiles = require('../database/challenge-files');
const challengeHints = require('../database/challenge-hints');

const router = express.Router();

// Bandymo ir sprendimo issaugojimo transakcija
const saveSubmission = db.transaction((userId, challenge, isCorrect) => {

    // Bandymo issaugojimas
    db.prepare(`
        INSERT INTO submissions (
            user_id,
            challenge_id,
            is_correct
        )
        VALUES (?, ?, ?)
    `).run(
        userId,
        challenge.id,
        isCorrect ? 1 : 0
    );

    // Neteisingam atsakymui taskai ir pasiekimai neskiriami
    if (!isCorrect) {
        return {
            changes: 0,
            newlyUnlocked: []
        };
    }

    // Teisingo sprendimo issaugojimas
    const result = db.prepare(`
        INSERT INTO solves (
            user_id,
            challenge_id,
            points_earned
        )
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, challenge_id) DO NOTHING
    `).run(
        userId,
        challenge.id,
        challenge.points
    );

    // Pasiekimai atrakinami tik naujai issprendus uzdavini
    const newlyUnlocked = result.changes === 1
        ? unlockAchievements(userId)
        : [];

    return {
        changes: result.changes,
        newlyUnlocked
    };
});

// Uzdaviniu katalogas
router.get('/challenges', requireAuth, (req, res) => {

    const userId = req.user.id;

    const search = typeof req.query.search === 'string'
        ? req.query.search.trim().slice(0, 100)
        : '';

    const category = typeof req.query.category === 'string'
        ? req.query.category
        : '';

    const difficulty = typeof req.query.difficulty === 'string'
        ? req.query.difficulty
        : '';

    // Kategoriju sarasas filtravimui
    const categories = db.prepare(`
        SELECT id, name
        FROM categories
        ORDER BY name
    `).all();

    // Uzdaviniu paieska, filtravimas ir sprendimo busena
    const challenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.description,
            challenges.difficulty,
            challenges.points,
            categories.name AS category,

            EXISTS (
                SELECT 1
                FROM solves
                WHERE solves.challenge_id = challenges.id
                    AND solves.user_id = ?
            ) AS is_solved

        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id

        WHERE challenges.title LIKE ?
            AND (? = '' OR challenges.category_id = ?)
            AND (? = '' OR challenges.difficulty = ?)

        ORDER BY challenges.id

    `).all(
        userId,
        `%${search}%`,
        category, category,
        difficulty, difficulty
    );

    res.render('challenges', {
        challenges,
        categories,
        search,
        category,
        difficulty
    });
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

    // Tikriname, ar uzdavinys egzistuoja
    if (!challenge) {
        return res.status(404).render('error', {
            statusCode: 404,
            title: 'Uždavinys nerastas',
            message: 'Ieškomas uždavinys neegzistuoja.'
        });
    }

    // Atsakymo tikrinimo pranesimas
    let flagResult = null;

    if (req.session.flagResult?.challengeId === challenge.id) {
        flagResult = req.session.flagResult;
        delete req.session.flagResult;
    }

    // Uzdavinio duomenu, failo ir uzuominu perdavimas
    res.render('challenge', {
        challenge,
        flagResult,
        challengeFile: Object.hasOwn(challengeFiles, challenge.title)
            ? challengeFiles[challenge.title]
            : null,
        hints: Object.hasOwn(challengeHints, challenge.title)
            ? challengeHints[challenge.title]
            : []
    });
});

// Flag pateikimas ir tikrinimas
router.post('/challenges/:id/submit', requireAuth, flagLimiter, (req, res, next) => {

    const { flag } = req.body ?? {};

    // Uzdavinio paieska
    const challenge = db.prepare(`
        SELECT id, flag_hash, points
        FROM challenges
        WHERE id = ?
    `).get(req.params.id);

    // Tikriname, ar uzdavinys egzistuoja
    if (!challenge) {
        return res.status(404).render('error', {
            statusCode: 404,
            title: 'Uždavinys nerastas',
            message: 'Ieškomas uždavinys neegzistuoja.'
        });
    }

    // Atsakymo formato validavimas
    if (typeof flag !== 'string' ||
        flag.length > 200 ||
        !/^CTF\{[^{}\s]+\}$/.test(flag.trim())) {

        req.session.flagResult = {
            challengeId: challenge.id,
            type: 'warning',
            message: 'Flag turi būti CTF{flag} formato.',
            messageEn: 'Flag must use the CTF{flag} format.'
        };

    } else {

        // Flag tikrinimas
        const isCorrect = verifyFlag(
            flag.trim(),
            challenge.flag_hash
        );

        // Bandymo, sprendimo ir pasiekimu issaugojimas
        let changes;
        let newlyUnlocked;

        try {
            ({ changes, newlyUnlocked } = saveSubmission(
                req.user.id,
                challenge,
                isCorrect
            ));
        } catch (error) {
            console.error('PASIEKIMU KLAIDA:', error.stack);
            return next(error);
        }

        // Neteisingas atsakymas
        if (!isCorrect) {
            req.session.flagResult = {
                challengeId: challenge.id,
                type: 'danger',
                message: 'Neteisingas flag. Bandyk dar kartą.',
                messageEn: 'Incorrect flag. Try again.'
            };

        // Teisingas atsakymas, skirti taskai ir pasiekimai
        } else if (changes === 1) {
            req.session.flagResult = {
                challengeId: challenge.id,
                type: 'success',
                message: `Teisingas flag! Gavai ${challenge.points} taškų.`,
                messageEn: `Correct flag! You earned ${challenge.points} points.`,
                newlyUnlocked
            };

        // Uzdavinys jau buvo issprestas
        } else {
            req.session.flagResult = {
                challengeId: challenge.id,
                type: 'info',
                message: 'Šį uždavinį jau išsprendei. Papildomi taškai neskiriami.',
                messageEn: 'You have already solved this challenge. No additional points awarded.'
            };
        }
    }

    // Sesijos issaugojimas ir nukreipimas
    req.session.save((error) => {
        if (error) {
            return next(error);
        }

        res.redirect(303, `/challenges/${challenge.id}`);
    });
});

module.exports = router;
