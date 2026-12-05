require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const Database = require('better-sqlite3');
const SQLiteStore = require('better-sqlite3-session-store')(session);
const { csrfSync } = require('csrf-sync');
const challengeData = require('./database/challenge-data');

const { loadCurrentUser } = require('./middleware/auth');

// Marsrutai
const adminRoutes = require('./routes/admin');
const challengeRoutes = require('./routes/challenges');
const pageRoutes = require('./routes/pages');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');

const app = express();

// vietinis Nginx reverse proxy
app.set('trust proxy', 'loopback');
// Express paslepimas
app.disable('x-powered-by');

const PORT = process.env.PORT || 3000;

// Uzdaviniu aprasymu vertimai
app.locals.challengeDescriptionsEn = new Map([
    [
        'Iššifruok Cezario šifru užkoduotą tekstą.',
        'Decode the text encrypted with the Caesar cipher.'
    ],
    [
        'Išspręsk demonstracinį XOR uždavinį.',
        'Solve the sample XOR challenge.'
    ],
    [
        'Išbandyk savo žinias apie RSA kriptosistemą.',
        'Test your knowledge of the RSA cryptosystem.'
    ],

    ...challengeData.map(challenge => [
        challenge.description,
        challenge.descriptionEn
    ])
]);

// Kategoriju vertimai
app.locals.challengeCategoriesEn = new Map([
    ['Klasikiniai šifrai', 'Classical ciphers'],
    ['Kodavimas', 'Encoding'],
    ['XOR', 'XOR'],
    ['RSA', 'RSA'],
    ['Raktų apsikeitimas', 'Key exchange'],
    ['Kombinuoti šifrai', 'Combined ciphers']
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
const sessionsDb = new Database(
    path.join(__dirname, 'database', 'sessions.sqlite')
);

// Sesiju konfiguracija
app.use(session({
    name: 'cryptoctf.sid',

    store: new SQLiteStore({
        client: sessionsDb
    }),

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
    limit: '10kb'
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

// Marsrutu prijungimas
app.use(adminRoutes);
app.use(challengeRoutes);
app.use(pageRoutes);
app.use(authRoutes);
app.use(profileRoutes);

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

    // Serverio klaida
    console.error(error);

    return res.status(500).render('error', {
        statusCode: 500,
        title: 'Serverio klaida',
        message: 'Įvyko netikėta klaida.'
    });
});

// Serverio paleidimas
app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server is up: http://127.0.0.1:${PORT}`);
});
