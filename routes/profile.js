const express = require('express');
const db = require('../database/db');
const { requireAuth } = require('../middleware/auth');
const {
    unlockAchievements,
    getUserAchievements
} = require('../utils/achievements');

const router = express.Router();

// Naudotojo profilis
router.get('/profile', requireAuth, (req, res) => {

    const userId = req.user.id;

    // Ankstesniu pasiekimu atrakinimas
    unlockAchievements(userId);

    // Naudotojo pasiekimai
    const achievements = getUserAchievements(userId);

    // Atrakintu pasiekimu skaicius
    const unlockedAchievements = achievements.filter(
        achievement => achievement.unlocked
    ).length;

    // Pasiekimu progresas
    const achievementProgress = achievements.length > 0
        ? (unlockedAchievements / achievements.length) * 100
        : 0;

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
        solvedChallenges,
        achievements,
        unlockedAchievements,
        achievementProgress
    });
});


// CSV reiksmiu formatavimas
function escapeCsv(value) {
    let text = String(value ?? '');

    // Apsauga nuo CSV formuliu vykdymo
    if (/^\s*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text)) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

// Naudotojo rezultatu eksportavimas i CSV
router.get('/profile/export', requireAuth, (req, res, next) => {
    try {
        const userId = req.user.id;
        // Ankstesniu pasiekimu atrakinimas
        unlockAchievements(userId);

        // Visu naudotojo pasiekimu gavimas
        const achievements = getUserAchievements(userId);

        // Atrakintu pasiekimu skaicius
        const unlockedAchievements = achievements.filter(
            achievement => achievement.unlocked
        ).length;

        // Pasiekimu progresas
        const achievementProgress = achievements.length > 0
            ? (unlockedAchievements / achievements.length) * 100
            : 0;

        // Naudotojo issprestu uzdaviniu istorija
        const challenges = db.prepare(`
            SELECT
                challenges.title,
                categories.name AS category,
                challenges.difficulty,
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

        // CSV stulpeliu pavadinimai
        const rows = [
            [
                'Uždavinys',
                'Kategorija',
                'Sunkumas',
                'Taškai',
                'Išsprendimo data (UTC)'
            ]
        ];

        // Uzdaviniu duomenys
        for (const challenge of challenges) {
            rows.push([
                challenge.title,
                challenge.category,
                challenge.difficulty,
                challenge.points_earned,
                challenge.solved_at
            ]);
        }

        // CSV failo generavimas
        const csv = rows
            .map(row => row.map(escapeCsv).join(','))
            .join('\r\n');

        // Failo atsisiuntimas
        res.setHeader(
            'Content-Type',
            'text/csv; charset=utf-8'
        );

        res.setHeader(
            'Content-Disposition',
            'attachment; filename="cryptoctf-rezultatai.csv"'
        );

        res.setHeader('Cache-Control', 'no-store');

        res.send('\uFEFF' + csv);

    } catch (error) {
        next(error);
    }
});

module.exports = router;
