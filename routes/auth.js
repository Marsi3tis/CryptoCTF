const express = require('express');
const db = require('../database/db');
const { validateRegistration } = require('../utils/validation');
const { hashPassword, verifyPassword } = require('../utils/password');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

// Registracijos puslapis
router.get('/register', (req, res) => {
    res.render('register');
});

// Naudotojo registracija
router.post('/register', registerLimiter, async (req, res, next) => {
    try {
        const result = validateRegistration(req.body ?? {});

        // Saugus formos duomenu issaugojimas
        res.locals.formValues = {
            username: result.username,
            email: result.email
        };

        if (!result.isValid) {
            return res.status(400).render('register', {
                errors: result.errors
            });
        }

        const { username, email, password } = result;

        // Tikriname, ar naudotojas jau egzistuoja
        const existingUser = db.prepare(`
            SELECT id FROM users
            WHERE username = ? COLLATE NOCASE
            OR email = ? COLLATE NOCASE
        `).get(username, email);

        if (existingUser) {
            return res.status(409).render('register', {
                formError: 'Naudotojo vardas arba el. paštas jau naudojamas.'
            });
        }

        // Slaptazodzio maisymas
        const passwordHash = await hashPassword(password);

        // Naudotojo issaugojimas
        db.prepare(`
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
        `).run(username, email, passwordHash);

        // Sekmingos registracijos pranesimas
        req.session.registrationSuccess = true;

        req.session.save(error => {
            if (error) {
                return next(error);
            }

            res.redirect(303, '/login');
        });

    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).render('register', {
                formError: 'Naudotojo vardas arba el. paštas jau naudojamas.'
            });
        }

        next(error);
    }
});

// Prisijungimo puslapis
router.get('/login', (req, res) => {
    if (req.user) {
        return res.redirect('/');
    }

    // Vienkartinis registracijos pranesimas
    const registrationSuccess =
        req.session.registrationSuccess === true;

    delete req.session.registrationSuccess;

    res.render('login', {
        registrationSuccess
    });
});

// Saugus prisijungimo vardo issaugojimas
function preserveLoginIdentifier(req, res, next) {
    const identifier = req.body?.identifier;

    res.locals.loginIdentifier =
        typeof identifier === 'string'
            ? identifier.slice(0, 254)
            : '';

    next();
}

// Naudotojo prisijungimas
router.post('/login', preserveLoginIdentifier, loginLimiter, async (req, res, next) => {
    try {
        const { identifier, password } = req.body ?? {};

        // Ivestu duomenu tikrinimas
        if (typeof identifier !== 'string' ||
            typeof password !== 'string' ||
            identifier.trim().length === 0 ||
            identifier.length > 254 ||
            password.length === 0 ||
            password.length > 128) {
            return res.status(400).render('login', {
                loginError: 'Neteisingi prisijungimo duomenys.',
                loginErrorEn: 'Invalid login credentials.'
            });
        }

        // Naudotojo paieska duomenu bazeje
        const user = db.prepare(`
            SELECT id, password_hash, role, auth_version
            FROM users
            WHERE username = ? COLLATE NOCASE
            OR email = ? COLLATE NOCASE
        `).get(identifier.trim(), identifier.trim());

        // Slaptazodzio tikrinimas
        if (!user || !(await verifyPassword(user.password_hash, password))) {
            return res.status(401).render('login', {
                loginError: 'Neteisingi prisijungimo duomenys.',
                loginErrorEn: 'Invalid login credentials.'
            });
        }

        // Naujo sesijos identifikatoriaus generavimas
        req.session.regenerate(error => {
            if (error) {
                return next(error);
            }

            // Issaugome naudotojo ID ir dabartini vaidmeni
            req.session.userId = user.id;
            req.session.userRole = user.role;
            req.session.authVersion = user.auth_version;

            // Sesijos issaugojimas
            req.session.save(error => {
                if (error) {
                    return next(error);
                }

                res.redirect(303, '/');
            });
        });

    } catch (error) {
        next(error);
    }
});

// Naudotojo atsijungimas
router.post('/logout', (req, res, next) => {
    req.session.destroy(error => {
        if (error) {
            return next(error);
        }

        res.clearCookie('cryptoctf.sid');
        res.redirect(303, '/login');
    });
});

module.exports = router;
