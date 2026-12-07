const db = require('../database/db');

// Gauname naudotojo duomenis
function loadCurrentUser(req, res, next) {

    req.user = null;
    res.locals.currentUser = null;

    // Naudotojas neprisijunges
    if (!req.session.userId) {
        return next();
    }

    // Aktualus naudotojo duomenys
    const user = db.prepare(`
        SELECT id, username, role, auth_version
        FROM users
        WHERE id = ?
    `).get(req.session.userId);

    // Esamu sesiju suderinamumas
    const sessionVersion = req.session.authVersion ?? 0;

    // Naudotojo, vaidmens ir sesijos versijos tikrinimas
    if (!user ||
        req.session.userRole !== user.role ||
        sessionVersion !== user.auth_version) {

        return req.session.destroy(error => {

            if (error) {
                return next(error);
            }

            res.clearCookie('cryptoctf.sid');

            return res.redirect(303, '/login');
        });
    }

    // Naudotojo duomenu perdavimas
    req.user = user;
    res.locals.currentUser = user;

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