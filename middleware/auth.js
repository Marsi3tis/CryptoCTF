const db = require('../database/db');

// Gauname naudotojo duomenis
function loadCurrentUser(req, res, next) {
    req.user = null;

    if (req.session.userId) {
        req.user = db.prepare(`
            SELECT id, username, role
            FROM users
            WHERE id = ?
        `).get(req.session.userId) || null;

        if (!req.user) {
            delete req.session.userId;
        }
    }

    res.locals.currentUser = req.user;
    next();
}

// Tikriname ar naudotojas prisijunges
function requireAuth(req, res, next) {
    if (!req.user) {
        return res.redirect('/login');
    }

    next();
}

// Tikriname administratoriaus teises
function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.redirect('/login');
    }

    if (req.user.role !== 'admin') {
        return res.status(403).render('error', {
            statusCode: 403,
            title: 'Prieiga draudžiama',
            message: 'Neturite reikiamų teisių šiam puslapiui atidaryti.'
        });
    }

    next();
}

module.exports = {
    loadCurrentUser,
    requireAuth,
    requireAdmin
};
