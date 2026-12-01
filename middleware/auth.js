
const db = require('../database/db');

// Tikriname ar naudotojas prisijunges
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.redirect('/login');
    }

    next();
}

// Tikriname administratoriaus teises
function requireAdmin(req, res, next) {
    if (!req.session.userId) {
        return res.redirect('/login');
    }

    const user = db.prepare(`
        SELECT role FROM users
        WHERE id = ?
    `).get(req.session.userId);

    if (!user || user.role !== 'admin') {
        return res.status(403).send('Prieiga uzdrausta.');
    }

    next();
}

module.exports = {
    requireAuth,
    requireAdmin
};
