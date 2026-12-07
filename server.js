require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const Database = require('better-sqlite3');
const SQLiteStore = require('better-sqlite3-session-store')(session);
const { csrfSync } = require('csrf-sync');
const challenges = require('./database/challenge-data');


const { loadCurrentUser } = require('./middleware/auth');

// Marsrutai
const adminRoutes = require('./routes/admin');
const challengeRoutes = require('./routes/challenges');
const pageRoutes = require('./routes/pages');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const leaderboardRoutes = require('./routes/leaderboard');
const settingsRoutes = require('./routes/settings');

const app = express();

// vietinis Nginx reverse proxy
app.set('trust proxy', 'loopback');

// Express paslepimas
app.disable('x-powered-by');

// Papildomos HTTP saugumo antrastes
app.use((req, res, next) => {

    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.setHeader('X-Frame-Options', 'DENY');

    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    res.setHeader(
        'Permissions-Policy',
        'camera=(), microphone=(), geolocation=()'
    );

    next();
});

// Content Security Policy
app.use((req, res, next) => {
    res.setHeader(
        'Content-Security-Policy',
        [
            "default-src 'self'",
            "script-src 'self' https://cdn.jsdelivr.net",
            "style-src 'self' https://cdn.jsdelivr.net https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data:",
            "connect-src 'self'",
            "object-src 'none'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'"
        ].join('; ')
    );

    next();
});

const PORT = process.env.PORT || 3000;

// Uzdaviniu aprasymu vertimai
app.locals.challengeDescriptionsEn = new Map(
    challenges.map(challenge => [
        challenge.title,
        challenge.descriptionEn
    ])
);

// Kategoriju vertimai
app.locals.challengeCategoriesEn = new Map([
    ['Klasikiniai šifrai', 'Classical Ciphers'],
    ['Kodavimas', 'Encoding'],
    ['XOR', 'XOR'],
    ['RSA', 'RSA'],
    ['Raktų apsikeitimas', 'Key Exchange'],
    ['Kombinuoti šifrai', 'Combined Ciphers'],
    ['Modulinė aritmetika', 'Modular Arithmetic']
]);

// Sudetingumo vertimai
app.locals.challengeDifficultiesEn = new Map([
    ['Lengvas', 'Easy'],
    ['Vidutinis', 'Medium'],
    ['Sunkus', 'Hard']
]);

// EJS sablonu variklis
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Statiniai failai
app.use(express.static(path.join(__dirname, 'public')));

// Slapto sesijos rakto tikrinimas
if (!/^[a-f0-9]{64}$/i.test(process.env.SESSION_SECRET || '')) {
    throw new Error('Netinkamas SESSION_SECRET faile .env');
}

// Atskira duomenu baze sesijoms
const sessionsDb = process.env.NODE_ENV === 'test'
    ? null
    : new Database(
        path.join(__dirname, 'database', 'sessions.sqlite')
    );

// Sesiju konfiguracija
app.use(session({
    name: 'cryptoctf.sid',

    store: sessionsDb
        ? new SQLiteStore({ client: sessionsDb })
        : undefined,

    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 2
    }
}));

// HTML formu duomenu nuskaitymas
app.use(express.urlencoded({
    extended: false,
    limit: '64kb'
}));

// CSRF apsaugos konfiguracija
const {
    generateToken,
    csrfSynchronisedProtection
} = csrfSync({
    getTokenFromRequest: (req) => {
        return req.body?._csrf || req.headers['x-csrf-token'];
    }
});

// CSRF apsaugos aktyvavimas
app.use(csrfSynchronisedProtection);

// Aktualus naudotojo duomenys
app.use(loadCurrentUser);

// CSRF zetonas EJS sablonams
app.use((req, res, next) => {
    res.locals.csrfToken = generateToken(req);
    next();
});

// Dabartinio puslapio adresas navigacijai
app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    next();
});

// Marsrutu prijungimas
app.use(adminRoutes);
app.use(challengeRoutes);
app.use(pageRoutes);
app.use(authRoutes);
app.use(profileRoutes);
app.use(leaderboardRoutes);
app.use(settingsRoutes);

// 404 klaidos puslapis
app.use((req, res) => {
    res.status(404).render('error', {
        statusCode: 404,
        title: 'Puslapis nerastas',
        message: 'Ieškomas puslapis neegzistuoja.'
    });
});

// Bendras klaidu apdorojimas
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    // CSRF klaida
    if (error.code === 'EBADCSRFTOKEN') {
        return res.status(403).render('error', {
            statusCode: 403,
            title: 'Užklausa atmesta',
            message: 'Atnaujinkite puslapį ir bandykite dar kartą.'
        });
    }

    // Per didele uzklausa
    if (error.status === 413) {
        return res.status(413).render('error', {
            statusCode: 413,
            title: 'Užklausa per didelė',
            message: 'Pateikta per daug duomenų. Sumažinkite duomenų kiekį ir bandykite dar kartą.'
        });
    }

    // Netinkama uzklausa
    if (error.status === 400) {
        return res.status(400).render('error', {
            statusCode: 400,
            title: 'Netinkama užklausa',
            message: 'Pateikti netinkami užklausos duomenys.'
        });
    }

    // Nepalaikomas duomenu formatas
    if (error.status === 415) {
        return res.status(415).render('error', {
            statusCode: 415,
            title: 'Nepalaikomas duomenų formatas',
            message: 'Pateiktas nepalaikomas užklausos duomenų formatas.'
        });
    }

    // Serverio klaida
    // Neregistruojame konfidencialiu duomenu
    console.error('Serverio klaida:', {
        method: req.method,
        name: error.name,
        code: error.code
    });

    // Klaidu diagnostika tik programavimo aplinkoje
    if (process.env.NODE_ENV === 'development') {
        console.error(error.stack);
    }

    return res.status(500).render('error', {
        statusCode: 500,
        title: 'Serverio klaida',
        message: 'Įvyko netikėta klaida.'
    });
});

// Serverio paleidimas
if(require.main === module) {
    app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server is up: http://127.0.0.1:${PORT}`);
    });
}
module.exports = app;