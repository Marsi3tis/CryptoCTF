const db = require('../database/db');

// Uzdavinio statistikos gavimas
function getChallengeStats(challengeId) {

    // Uzdavini issprendusiu naudotoju skaicius
    const solved = db.prepare(`
        SELECT COUNT(DISTINCT solves.user_id) AS total
        FROM solves
        INNER JOIN users
            ON solves.user_id = users.id
        WHERE solves.challenge_id = ?
            AND users.role = 'user'
    `).get(challengeId).total;

    // Uzdavini bandziusiu naudotoju skaicius
    const attempted = db.prepare(`
        SELECT COUNT(*) AS total
        FROM (
            SELECT submissions.user_id
            FROM submissions
            INNER JOIN users
                ON submissions.user_id = users.id
            WHERE submissions.challenge_id = ?
                AND users.role = 'user'

            UNION

            SELECT solves.user_id
            FROM solves
            INNER JOIN users
                ON solves.user_id = users.id
            WHERE solves.challenge_id = ?
                AND users.role = 'user'
        )
    `).get(challengeId, challengeId).total;

    // Pirmasis uzdavini issprendes naudotojas
    const firstSolve = db.prepare(`
        SELECT
            users.username,
            solves.solved_at
        FROM solves
        INNER JOIN users
            ON solves.user_id = users.id
        WHERE solves.challenge_id = ?
            AND users.role = 'user'
        ORDER BY solves.solved_at ASC, solves.id ASC
        LIMIT 1
    `).get(challengeId) ?? null;

    // Sekmingai issprendusiu naudotoju procentas
    const solveRate = attempted > 0
        ? (solved / attempted) * 100
        : 0;

    return {
        solved,
        attempted,
        firstSolve,
        solveRate
    };
}

module.exports = { getChallengeStats };