const express = require('express');
const db = require('../database/db');
const { requireAdmin } = require('../middleware/auth');
const { hashFlag } = require('../utils/flag');
const router = express.Router();

// CRUD sekmes pranesimai
const successMessages = {
    created: {
        lt: 'Uždavinys sėkmingai sukurtas.',
        en: 'Challenge created successfully.'
    },
    updated: {
        lt: 'Uždavinys sėkmingai atnaujintas.',
        en: 'Challenge updated successfully.'
    },
    deleted: {
        lt: 'Uždavinys sėkmingai pašalintas.',
        en: 'Challenge deleted successfully.'
    }
};

// Pranesimo issaugojimas sesijoje
function redirectWithSuccess(req, res, next, action) {
    req.session.adminChallengeSuccess = action;

    req.session.save(error => {
        if (error) {
            return next(error);
        }

        res.redirect(303, '/admin/challenges');
    });
}

// Saugus formos duomenu issaugojimas
function getChallengeFormValues(body = {}) {

    const values = {};

    for (const field of [
        'title',
        'description',
        'category_id',
        'difficulty',
        'points'
    ]) {
        values[field] = typeof body[field] === 'string'
            ? body[field]
            : '';
    }

    return values;
}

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

    // Vienkartinio pranesimo gavimas
    const successMessage =
        successMessages[req.session.adminChallengeSuccess] || null;

    // Pranesimo pasalinimas is sesijos
    delete req.session.adminChallengeSuccess;

    res.render('admin-challenges', {
        challenges,
        successMessage
    });
});

// Naujo uzdavinio kurimo psl
router.get('/admin/challenges/new', requireAdmin, (req, res) => {
    const categories = db.prepare(`
        SELECT id, name
        FROM categories
        ORDER BY name
    `).all();

    res.render('admin-challenge-new', { categories });
});

// Naujo uzdavinio issaugojimas
router.post('/admin/challenges/new', requireAdmin, (req, res, next) => {
    try {
        const { title, description, category_id,
                difficulty, points, flag } = req.body ?? {};

        const errors = {};

        const categories = db.prepare(`
            SELECT id, name
            FROM categories
            ORDER BY name
        `).all();

        // Pavadinimo tikrinimas
        if (typeof title !== 'string' ||
            title.trim().length === 0 ||
            title.length > 100) {
            errors.title = 'Netinkamas uždavinio pavadinimas.';
        }

        // Aprasymo tikrinimas
        if (typeof description !== 'string' ||
            description.trim().length === 0 ||
            description.length > 5000) {
            errors.description = 'Netinkamas uždavinio aprašymas.';
        }

        // Kategorijos tikrinimas
        if (typeof category_id !== 'string' ||
            !categories.some(category =>
                category.id === Number(category_id))) {
            errors.category_id = 'Pasirinkite tinkamą kategoriją.';
        }

        // Sunkumo tikrinimas
        if (!['Lengvas', 'Vidutinis', 'Sunkus'].includes(difficulty)) {
            errors.difficulty = 'Netinkamas sunkumo lygis.';
        }

        // Tasku tikrinimas
        const pointValue = Number(points);

        if (typeof points !== 'string' ||
            !Number.isInteger(pointValue) ||
            pointValue < 1 ||
            pointValue > 1000) {
            errors.points = 'Taškų skaičius turi būti nuo 1 iki 1000.';
        }

        // Flag formato tikrinimas
        if (typeof flag !== 'string' ||
            flag.length > 200 ||
            !/^CTF\{[^{}\s]+\}$/.test(flag.trim())) {
            errors.flag = 'Flag turi būti CTF{flag} formato.';
        }

        // Klaidu atvaizdavimas
        if (Object.keys(errors).length > 0) {
            return res.status(400).render('admin-challenge-new', {
                categories,
                errors,
                formValues: getChallengeFormValues(req.body ?? {})
            });
        }

        const flagHash = hashFlag(flag.trim());

        // Uzdavinio issaugojimas
        db.prepare(`
            INSERT INTO challenges (
                category_id,
                title,
                description,
                difficulty,
                points,
                flag_hash
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            Number(category_id),
            title.trim(),
            description.trim(),
            difficulty,
            pointValue,
            flagHash
        );

        // Sekmingo sukurimo pranesimas
        return redirectWithSuccess(req, res, next, 'created');

    } catch (error) {
        next(error);
    }
});

// Uzdavinio redagavimo puslapis
router.get('/admin/challenges/:id/edit', requireAdmin, (req, res) => {

    const challenge = db.prepare(`
        SELECT id, title, description,
               category_id, difficulty, points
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

    const categories = db.prepare(`
        SELECT id, name
        FROM categories
        ORDER BY name
    `).all();

    res.render('admin-challenge-edit', {
        challenge,
        categories
    });
});

// Uzdavinio pakeitimu issaugojimas
router.post('/admin/challenges/:id/edit', requireAdmin, (req, res, next) => {
    try {
        const challenge = db.prepare(`
            SELECT id, title, description,
                   category_id, difficulty, points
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

        const { title, description, category_id,
                difficulty, points, flag } = req.body ?? {};

        const errors = {};

        const categories = db.prepare(`
            SELECT id, name
            FROM categories
            ORDER BY name
        `).all();

        // Pavadinimo tikrinimas
        if (typeof title !== 'string' ||
            title.trim().length === 0 ||
            title.length > 100) {
            errors.title = 'Netinkamas uždavinio pavadinimas.';
        }

        // Aprasymo tikrinimas
        if (typeof description !== 'string' ||
            description.trim().length === 0 ||
            description.length > 5000) {
            errors.description = 'Netinkamas uždavinio aprašymas.';
        }

        // Kategorijos tikrinimas
        if (typeof category_id !== 'string' ||
            !categories.some(category =>
                category.id === Number(category_id))) {
            errors.category_id = 'Pasirinkite tinkamą kategoriją.';
        }

        // Sunkumo tikrinimas
        if (!['Lengvas', 'Vidutinis', 'Sunkus'].includes(difficulty)) {
            errors.difficulty = 'Netinkamas sunkumo lygis.';
        }

        // Tasku tikrinimas
        const pointValue = Number(points);

        if (typeof points !== 'string' ||
            !Number.isInteger(pointValue) ||
            pointValue < 1 ||
            pointValue > 1000) {
            errors.points = 'Taškų skaičius turi būti nuo 1 iki 1000.';
        }

        // Flag tikrinimas
        if (typeof flag !== 'string' ||
            flag.length > 200 ||
            (flag.trim() !== '' &&
            !/^CTF\{[^{}\s]+\}$/.test(flag.trim()))) {
            errors.flag = 'Flag turi būti CTF{flag} formato.';
        }

        // Klaidu atvaizdavimas
        if (Object.keys(errors).length > 0) {
            return res.status(400).render('admin-challenge-edit', {
                challenge,
                categories,
                errors,
                formValues: getChallengeFormValues(req.body ?? {})
            });
        }

        // Nauja flag maisa, jeigu flag pakeistas
        const flagHash = flag.trim()
            ? hashFlag(flag.trim())
            : null;

        // Uzdavinio atnaujinimas
        db.prepare(`
            UPDATE challenges
            SET title = ?,
                description = ?,
                category_id = ?,
                difficulty = ?,
                points = ?,
                flag_hash = COALESCE(?, flag_hash)
            WHERE id = ?
        `).run(
            title.trim(),
            description.trim(),
            Number(category_id),
            difficulty,
            pointValue,
            flagHash,
            challenge.id
        );

        // Sekmingo atnaujinimo pranesimas
        return redirectWithSuccess(req, res, next, 'updated');

    } catch (error) {
        next(error);
    }
});

// Uzdavinio salinimas
router.post('/admin/challenges/:id/delete', requireAdmin, (req, res, next) => {
    try {
        const challenge = db.prepare(`
            SELECT id FROM challenges
            WHERE id = ?
        `).get(req.params.id);

        if (!challenge) {
            return res.status(404).render('error', {
                statusCode: 404,
                title: 'Uždavinys nerastas',
                message: 'Ieškomas uždavinys neegzistuoja.'
            });
        }

        // Saliname tik uzdavinius be sprendimo istorijos
        const result = db.prepare(`
            DELETE FROM challenges
            WHERE id = ?
            AND NOT EXISTS (
                SELECT 1 FROM submissions
                WHERE challenge_id = ?
            )
            AND NOT EXISTS (
                SELECT 1 FROM solves
                WHERE challenge_id = ?
            )
        `).run(challenge.id, challenge.id, challenge.id);

        if (result.changes === 0) {
            return res.status(409).render('error', {
                statusCode: 409,
                title: 'Uždavinio pašalinti negalima',
                message: 'Šis uždavinys turi naudotojų sprendimo istoriją.'
            });
        }

        // Sekmingo pasalinimo pranesimas
        return redirectWithSuccess(req, res, next, 'deleted');

    } catch (error) {
        next(error);
    }
});

module.exports = router;
