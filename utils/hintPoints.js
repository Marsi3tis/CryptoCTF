const db = require('../database/db');

// Naudotojo atrakintu uzuominu numeriai
function getUnlockedHints(userId, challengeId) {

    return db.prepare(`
        SELECT hint_number
        FROM user_hints
        WHERE user_id = ?
            AND challenge_id = ?
        ORDER BY hint_number
    `).all(userId, challengeId)
        .map(row => row.hint_number);
}

// Tasku skaiciavimas pagal panaudotas uzuominas
function calculateHintPoints(points, hintCount) {

    return Math.max(
        1,
        Math.floor(points / Math.pow(2, hintCount))
    );
}

// Galimi gauti taskai uz uzdavini
function getAvailablePoints(userId, challengeId, points) {

    const unlockedHints = getUnlockedHints(
        userId,
        challengeId
    );

    return calculateHintPoints(
        points,
        unlockedHints.length
    );
}

module.exports = {
    getUnlockedHints,
    calculateHintPoints,
    getAvailablePoints
};