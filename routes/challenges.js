const express = require('express');
const db = require('../database/db');
const { requireAuth } = require('../middleware/auth');
const { verifyFlag } = require('../utils/flag');
const { flagLimiter } = require('../middleware/rateLimit');
const { unlockAchievements } = require('../utils/achievements');
const challengeFiles = require('../database/challenge-files');
const challengeHints = require('../database/challenge-hints');
const { getChallengeStats } = require('../utils/challengeStats');
const {
    getUnlockedHints,
    getAvailablePoints,
    calculateHintPoints
} = require('../utils/hintPoints');

const router = express.Router();

// Uzuominos atrakinimo transakcija
const unlockHint = db.transaction((userId, challengeId, hintNumber) => {

    // Tikriname, ar uzdavinys jau issprestas
    const solved = db.prepare(`
        SELECT id
        FROM solves
        WHERE user_id = ?
            AND challenge_id = ?
    `).get(userId, challengeId);

    if (solved) {
        return 'solved';
    }

    // Jau atrakintos uzuominos
    const unlockedHints = getUnlockedHints(
        userId,
        challengeId
    );

    // Pakartotinai taskai nemazinami
    if (unlockedHints.includes(hintNumber)) {
        return 'already-unlocked';
    }

    // Uzuominos atrakinamos is eiles
    if (hintNumber !== unlockedHints.length + 1) {
        return 'invalid-order';
    }

    // Uzuominos atrakinimo issaugojimas
    db.prepare(`
        INSERT INTO user_hints (
            user_id,
            challenge_id,
            hint_number
        )
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, challenge_id, hint_number)
        DO NOTHING
    `).run(userId, challengeId, hintNumber);

    return 'unlocked';
});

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
            newlyUnlocked: [],
            pointsEarned: 0
        };
    }

    // Tasku skaiciavimas pagal panaudotas uzuominas
    const pointsEarned = getAvailablePoints(
        userId,
        challenge.id,
        challenge.points
    );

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
        pointsEarned
    );

    // Pasiekimai atrakinami tik naujai issprendus uzdavini
    const newlyUnlocked = result.changes === 1
        ? unlockAchievements(userId)
        : [];

    return {
        changes: result.changes,
        newlyUnlocked,
        pointsEarned: result.changes === 1 ? pointsEarned : 0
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

    // Uzdaviniu statistika ir individualus taskai
    const challengesWithStats = challenges.map(challenge => {

        const solvedRecord = db.prepare(`
            SELECT points_earned
            FROM solves
            WHERE user_id = ?
                AND challenge_id = ?
        `).get(userId, challenge.id);

        const availablePoints = solvedRecord
            ? solvedRecord.points_earned
            : getAvailablePoints(
                userId,
                challenge.id,
                challenge.points
            );

        return {
            ...challenge,
            stats: getChallengeStats(challenge.id),
            availablePoints
        };
    });

    res.render('challenges', {
        challenges: challengesWithStats,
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

    // Uzdavinio statistika
    const challengeStats = getChallengeStats(challenge.id);

    // Naudotojo atrakintos uzuominos
    const unlockedHints = getUnlockedHints(
        req.user.id,
        challenge.id
    );

    // Tikriname, ar naudotojas jau issprende uzdavini
    const solvedRecord = db.prepare(`
        SELECT points_earned
        FROM solves
        WHERE user_id = ?
            AND challenge_id = ?
    `).get(req.user.id, challenge.id);

    const isSolved = Boolean(solvedRecord);

    // Galimi gauti arba jau uzdirbti taskai
    const availablePoints = isSolved
        ? solvedRecord.points_earned
        : calculateHintPoints(
            challenge.points,
            unlockedHints.length
        );

    // Visos uzdavinio uzuominos
    const allHints = Object.hasOwn(challengeHints, challenge.title)
        ? challengeHints[challenge.title]
        : [];

    // Perduodame tik atrakintu uzuominu turini
    const hints = allHints.map((hint, index) => {
        return isSolved || unlockedHints.includes(index + 1)
            ? hint
            : null;
    });

    // Uzdavinio duomenu, failo, uzuominu ir statistikos perdavimas
    res.render('challenge', {
        challenge,
        flagResult,
        challengeStats,
        unlockedHints,
        availablePoints,
        isSolved,
        hints,
        challengeFile: Object.hasOwn(challengeFiles, challenge.title)
            ? challengeFiles[challenge.title]
            : null
    });
});

// Uzuominos atrakinimas
router.post('/challenges/:id/hints/:hintNumber', requireAuth, (req, res) => {

    const userId = req.user.id;
    const hintNumber = Number(req.params.hintNumber);

    // Uzdavinio paieska
    const challenge = db.prepare(`
        SELECT id, title, points
        FROM challenges
        WHERE id = ?
    `).get(req.params.id);

    if (!challenge) {
        return res.status(404).render('error', {
            statusCode: 404,
            title: 'Uždavinys nerastas',
            message: 'Ieškomas uždavinys neegzistuoja.'
        });
    }

    // Uzdaviniui priklausancios uzuominos
    const hints = Object.hasOwn(challengeHints, challenge.title)
        ? challengeHints[challenge.title]
        : [];

    // Uzuominos numerio validavimas
    if (!Number.isInteger(hintNumber) ||
        hintNumber < 1 ||
        hintNumber > hints.length) {

        return res.status(400).render('error', {
            statusCode: 400,
            title: 'Neteisinga užuomina',
            message: 'Pasirinkta užuomina neegzistuoja.'
        });
    }

    // Uzuominos atrakinimas
    const result = unlockHint.immediate(
        userId,
        challenge.id,
        hintNumber
    );

    if (result === 'invalid-order') {
        return res.status(400).render('error', {
            statusCode: 400,
            title: 'Neteisinga užuominų tvarka',
            message: 'Pirmiausia atrakink ankstesnę užuominą.'
        });
    }

    res.redirect(303, `/challenges/${challenge.id}`);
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
        let pointsEarned;

        try {
            ({ changes, newlyUnlocked, pointsEarned } =
                saveSubmission.immediate(
                    req.user.id,
                    challenge,
                    isCorrect
                ));
        } catch (error) {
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
                message: `Teisingas flag! Gavai ${pointsEarned} taškų.`,
                messageEn: `Correct flag! You earned ${pointsEarned} points.`,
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
