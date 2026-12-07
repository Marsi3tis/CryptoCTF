const express = require('express');
const db = require('../database/db');

const { requireAuth } = require('../middleware/auth');
const { settingsLimiter } = require('../middleware/rateLimit');
const { validateAccount } = require('../utils/validation');

const {
    hashPassword,
    verifyPassword
} = require('../utils/password');

const {
    validateCurrentPassword,
    validatePasswordConfirmation,
    validateDeleteConfirmation
} = require('../utils/settingsValidation');

const router = express.Router();

// Saugus naudotojo paskyros istrynimas
const deleteAccount = db.transaction((userId, passwordHash) => {

    // Pakartotinis paskyros duomenu tikrinimas
    const user = db.prepare(`
        SELECT id, role, password_hash
        FROM users
        WHERE id = ?
    `).get(userId);

    if (!user ||
        user.role !== 'user' ||
        user.password_hash !== passwordHash) {
        return false;
    }

    // Naudotojo bandymu istorijos istrynimas
    db.prepare(`
        DELETE FROM submissions
        WHERE user_id = ?
    `).run(userId);

    // Issprestu uzdaviniu ir tasku istrynimas
    db.prepare(`
        DELETE FROM solves
        WHERE user_id = ?
    `).run(userId);

    // Naudotojo paskyros istrynimas
    db.prepare(`
        DELETE FROM users
        WHERE id = ?
    `).run(userId);

    return true;
});

// Paskyros informacijos gavimas
function getAccount(userId) {

    return db.prepare(`
        SELECT id, username, email, role, created_at
        FROM users
        WHERE id = ?
    `).get(userId);
}

// Nustatymu klaidos atvaizdavimas
function renderSettingsError(
    req, res, status, message, messageEn
) {

    const account = getAccount(req.user.id);

    if (!account) {
        return res.redirect('/login');
    }

    return res.status(status).render('settings', {
        account,
        settingsError: message,
        settingsErrorEn: messageEn
    });
}

// Paskyros nustatymu puslapis
router.get('/settings', requireAuth, (req, res) => {

    const account = getAccount(req.user.id);

    if (!account) {
        return res.redirect('/login');
    }

    // Vienkartinis sekmes pranesimas
    const success = req.session.settingsSuccess;

    delete req.session.settingsSuccess;

    res.render('settings', {
        account,
        settingsSuccess: success?.lt,
        settingsSuccessEn: success?.en
    });
});

// Naudotojo vardo ir el. pasto keitimas
router.post(
    '/settings/account',
    requireAuth,
    settingsLimiter,
    async (req, res, next) => {

        try {

            const result = validateAccount(req.body ?? {});
            const currentPassword = req.body?.currentPassword;

            // Naudotojo vardo validavimas
            if (result.errors.username) {
                return renderSettingsError(
                    req, res, 400,
                    result.errors.username,
                    'Username must contain 3–30 letters, numbers or underscores.'
                );
            }

            // El. pasto validavimas
            if (result.errors.email) {
                return renderSettingsError(
                    req, res, 400,
                    result.errors.email,
                    'Invalid email address.'
                );
            }

            // Dabartinio slaptazodzio validavimas
            if (!validateCurrentPassword(currentPassword)) {
                return renderSettingsError(
                    req, res, 400,
                    'Įveskite dabartinį slaptažodį.',
                    'Enter your current password.'
                );
            }

            // Dabartinio slaptazodzio maisa
            const user = db.prepare(`
                SELECT password_hash
                FROM users
                WHERE id = ?
            `).get(req.user.id);

            // Slaptazodzio patvirtinimas
            if (!user || !(await verifyPassword(
                user.password_hash,
                currentPassword
            ))) {
                return renderSettingsError(
                    req, res, 401,
                    'Neteisingas dabartinis slaptažodis.',
                    'Incorrect current password.'
                );
            }

            // Tikriname, ar duomenys jau naudojami
            const existingUser = db.prepare(`
                SELECT id
                FROM users
                WHERE id != ?
                AND (
                    username = ? COLLATE NOCASE
                    OR email = ? COLLATE NOCASE
                )
            `).get(
                req.user.id,
                result.username,
                result.email
            );

            if (existingUser) {
                return renderSettingsError(
                    req, res, 409,
                    'Naudotojo vardas arba el. paštas jau naudojamas.',
                    'Username or email is already in use.'
                );
            }

            // Paskyros duomenu atnaujinimas
            const updated = db.prepare(`
                UPDATE users
                SET username = ?, email = ?
                WHERE id = ? AND password_hash = ?
            `).run(
                result.username,
                result.email,
                req.user.id,
                user.password_hash
            );

            if (updated.changes !== 1) {
                return renderSettingsError(
                    req, res, 409,
                    'Paskyros duomenys pasikeitė. Bandykite dar kartą.',
                    'Account data has changed. Please try again.'
                );
            }

            // Sekmes pranesimas
            req.session.settingsSuccess = {
                lt: 'Paskyros informacija sėkmingai atnaujinta.',
                en: 'Account information updated successfully.'
            };

            req.session.save(error => {

                if (error) {
                    return next(error);
                }

                res.redirect(303, '/settings');
            });

        } catch (error) {

            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return renderSettingsError(
                    req, res, 409,
                    'Naudotojo vardas arba el. paštas jau naudojamas.',
                    'Username or email is already in use.'
                );
            }

            next(error);
        }
    }
);

// Naudotojo slaptazodzio keitimas
router.post(
    '/settings/password',
    requireAuth,
    settingsLimiter,
    async (req, res, next) => {

        try {

            const {
                currentPassword,
                newPassword,
                confirmPassword
            } = req.body ?? {};

            // Dabartinio slaptazodzio validavimas
            if (!validateCurrentPassword(currentPassword)) {
                return renderSettingsError(
                    req, res, 400,
                    'Įveskite dabartinį slaptažodį.',
                    'Enter your current password.'
                );
            }

            // Naujo slaptazodzio validavimas
            if (typeof newPassword !== 'string' ||
                newPassword.length < 15 ||
                newPassword.length > 128) {

                return renderSettingsError(
                    req, res, 400,
                    'Slaptažodis turi būti 15–128 simbolių ilgio.',
                    'Password must be 15–128 characters long.'
                );
            }

            // Slaptazodziu sutapimo tikrinimas
            if (!validatePasswordConfirmation(
                newPassword,
                confirmPassword
            )) {
                return renderSettingsError(
                    req, res, 400,
                    'Slaptažodžiai nesutampa.',
                    'Passwords do not match.'
                );
            }

            // Naudotojo duomenu gavimas
            const user = db.prepare(`
                SELECT id, password_hash, role, auth_version
                FROM users
                WHERE id = ?
            `).get(req.user.id);

            // Dabartinio slaptazodzio tikrinimas
            if (!user || !(await verifyPassword(
                user.password_hash,
                currentPassword
            ))) {
                return renderSettingsError(
                    req, res, 401,
                    'Neteisingas dabartinis slaptažodis.',
                    'Incorrect current password.'
                );
            }

            // Naujas slaptazodis turi skirtis
            if (newPassword === currentPassword) {
                return renderSettingsError(
                    req, res, 400,
                    'Naujas slaptažodis turi skirtis nuo dabartinio.',
                    'New password must differ from the current password.'
                );
            }

            // Naujo slaptazodzio maisymas
            const passwordHash = await hashPassword(
                newPassword
            );

            // Slaptazodzio ir autentifikacijos versijos atnaujinimas
            const updated = db.prepare(`
                UPDATE users
                SET password_hash = ?,
                    auth_version = auth_version + 1
                WHERE id = ?
                    AND password_hash = ?
                    AND auth_version = ?
            `).run(
                passwordHash,
                user.id,
                user.password_hash,
                user.auth_version
            );

            if (updated.changes !== 1) {
                return renderSettingsError(
                    req, res, 409,
                    'Paskyros duomenys pasikeitė. Bandykite dar kartą.',
                    'Account data has changed. Please try again.'
                );
            }

            // Naujos sesijos generavimas
            req.session.regenerate(error => {

                if (error) {
                    return next(error);
                }

                req.session.userId = user.id;
                req.session.userRole = user.role;

                // Aktualios autentifikacijos versijos issaugojimas
                req.session.authVersion = user.auth_version + 1;

                req.session.settingsSuccess = {
                    lt: 'Slaptažodis sėkmingai pakeistas.',
                    en: 'Password changed successfully.'
                };

                req.session.save(error => {

                    if (error) {
                        return next(error);
                    }

                    res.redirect(303, '/settings');
                });
            });

        } catch (error) {
            next(error);
        }
    }
);

// Naudotojo paskyros istrynimas
router.post(
    '/settings/delete',
    requireAuth,
    settingsLimiter,
    async (req, res, next) => {

        try {

            const {
                currentPassword,
                confirmDelete
            } = req.body ?? {};

            // Administratoriaus paskyros apsauga
            if (req.user.role === 'admin') {
                return renderSettingsError(
                    req, res, 403,
                    'Administratoriaus paskyros ištrinti negalima.',
                    'Administrator accounts cannot be deleted here.'
                );
            }

            // Istrynimo patvirtinimas
            if (!validateDeleteConfirmation(confirmDelete)) {
                return renderSettingsError(
                    req, res, 400,
                    'Patvirtinkite paskyros ištrynimą.',
                    'Confirm account deletion.'
                );
            }

            // Dabartinio slaptazodzio validavimas
            if (!validateCurrentPassword(currentPassword)) {
                return renderSettingsError(
                    req, res, 400,
                    'Įveskite dabartinį slaptažodį.',
                    'Enter your current password.'
                );
            }

            // Naudotojo slaptazodzio maisos gavimas
            const user = db.prepare(`
                SELECT id, password_hash
                FROM users
                WHERE id = ?
            `).get(req.user.id);

            // Slaptazodzio tikrinimas
            if (!user || !(await verifyPassword(
                user.password_hash,
                currentPassword
            ))) {
                return renderSettingsError(
                    req, res, 401,
                    'Neteisingas dabartinis slaptažodis.',
                    'Incorrect current password.'
                );
            }

            // Paskyros ir susijusiu duomenu istrynimas
            const deleted = deleteAccount.immediate(
                user.id,
                user.password_hash
            );

            if (!deleted) {
                return renderSettingsError(
                    req, res, 409,
                    'Paskyros duomenys pasikeitė. Bandykite dar kartą.',
                    'Account data has changed. Please try again.'
                );
            }

            // Aktyvios sesijos panaikinimas
            req.session.destroy(error => {

                if (error) {
                    return next(error);
                }

                res.clearCookie('cryptoctf.sid');

                return res.redirect(303, '/login');
            });

        } catch (error) {
            next(error);
        }
    }
);

module.exports = router;