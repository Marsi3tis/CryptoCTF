
require('dotenv').config();
const { csrfSync } = require('csrf-sync');
const { validateRegistration } = require('./utils/validation');
const { hashPassword, verifyPassword } = require('./utils/password');
const { requireAuth, requireAdmin } = require('./middleware/auth');

const express = require('express');
const path = require('path');
const db = require('./database/db');

const session = require('express-session');
const Database = require('better-sqlite3');
const SQLiteStore = require('better-sqlite3-session-store')(session);



const app = express();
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
    ]
]);
app.locals.challengeCategoriesEn = new Map([
    ['Klasikiniai šifrai', 'Classical ciphers']
]);

app.locals.challengeDifficultiesEn = new Map([
    ['Lengvas', 'Easy'],
    ['Vidutinis', 'Medium'],
    ['Sunkus', 'Hard']
]);
const PORT = process.env.PORT || 3000;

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


// Naudotojo informacija EJS sablonams
app.use((req, res, next) => {
    res.locals.currentUser = req.session.userId
        ? {
            id: req.session.userId,
            username: req.session.username,
            role: req.session.role
        }
        : null;

    res.locals.csrfToken = generateToken(req);

    next();
});


// Pradzios puslapis
app.get('/', requireAuth, (req, res) => {
    res.render('index');
});


// Uzdaviniu katalogas
app.get('/challenges', requireAuth, (req, res) => {
    const challenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.description,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        ORDER BY challenges.id
    `).all();

    res.render('challenges', { challenges });
});
// game
app.get('/game', requireAuth, (req, res) => {
    res.render('game');
})
// Atskiro uzdavinio puslapis
app.get('/challenges/:id', requireAuth, (req, res) => {
    const challenge = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.description,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        WHERE challenges.id = ?
    `).get(req.params.id);

    if (!challenge) {
        return res.status(404).send('Uždavinys nerastas');
    }

    res.render('challenge', { challenge });
});

// Registracijos puslapis
app.get('/register', (req, res) => {
    res.render('register', {
        csrfToken: generateToken(req)
    });
});


// Naudotojo registracija
app.post('/register', async (req, res) => {
    try {
        const { username, email, password, confirmPassword } = req.body;

        // Duomenu validavimas
        const errors = validateRegistration(
            username,
            email,
            password,
            confirmPassword
        );

        if (errors.length > 0) {
            return res.status(400).send(errors.join(' '));
        }

        // El. pasto normalizavimas
        const normalizedEmail = email.toLowerCase();

        // Tikriname, ar naudotojas jau egzistuoja
        const existingUser = db.prepare(`
            SELECT id FROM users
            WHERE username = ? COLLATE NOCASE
            OR email = ? COLLATE NOCASE
        `).get(username, normalizedEmail);

        if (existingUser) {
            return res.status(409).send(
                'Naudotojo vardas arba el. pastas jau naudojamas.'
            );
        }

        // Slaptazodzio maisymas
        const passwordHash = await hashPassword(password);

        // Naudotojo issaugojimas
        db.prepare(`
            INSERT INTO users (username, email, password_hash, role)
            VALUES (?, ?, ?, ?)
        `).run(username, normalizedEmail, passwordHash, 'user');

        // Nukreipimas i prisijungimo puslapi
        res.redirect(303, '/login');

    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).send(
                'Naudotojo vardas arba el. pastas jau naudojamas.'
            );
        }

        console.error('Registracijos klaida:', error.code);
        res.status(500).send('Registracijos klaida.');
    }
});


// Prisijungimo puslapis
app.get('/login', (req, res) => {
    res.render('login', {
        csrfToken: generateToken(req)
    });
});


// Naudotojo prisijungimas
app.post('/login', async (req, res) => {
    try {
        const { identifier, password } = req.body;

        // Ivestu duomenu tikrinimas
        if (typeof identifier !== 'string' ||
            typeof password !== 'string' ||
            identifier.trim().length === 0 ||
            identifier.length > 254 ||
            password.length === 0 ||
            password.length > 128) {
            return res.status(400).send('Netinkami duomenys.');
        }

        // Naudotojo paieska duomenu bazeje
        const user = db.prepare(`
            SELECT id, username, email, password_hash, role
            FROM users
            WHERE username = ? COLLATE NOCASE
            OR email = ? COLLATE NOCASE
        `).get(identifier.trim(), identifier.trim());

        // Slaptazodzio tikrinimas
        if (!user || !(await verifyPassword(user.password_hash, password))) {
            return res.status(401).send(
                'Neteisingas naudotojo vardas, el. pastas arba slaptazodis.'
            );
        }

        // Naujo sesijos identifikatoriaus generavimas
        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).send('Sesijos klaida.');
            }

            // Naudotojo informacija sesijoje
            req.session.userId = user.id;
            req.session.username = user.username;
            req.session.role = user.role;

            // Sesijos issaugojimas
            req.session.save((error) => {
                if (error) {
                    return res.status(500).send('Sesijos klaida.');
                }

                res.redirect(303, '/');
            });
        });

    } catch (error) {
        console.error('Prisijungimo klaida:', error.code);
        res.status(500).send('Prisijungimo klaida.');
    }
});


// Naudotojo atsijungimas
app.post('/logout', (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).send('Atsijungimo klaida.');
        }

        res.clearCookie('cryptoctf.sid');

        res.redirect(303, '/login');
    });
});


// Administratoriaus puslapis
app.get('/admin', requireAdmin, (req, res) => {
    res.render('admin');
});

// Administratoriaus uzdaviniu sarasas
app.get('/admin/challenges', requireAdmin, (req, res) => {
    const challenges = db.prepare(`
        SELECT
            challenges.id,
            challenges.title,
            challenges.difficulty,
            challenges.points,
            categories.name AS category
        FROM challenges
        INNER JOIN categories
            ON challenges.category_id = categories.id
        ORDER BY challenges.id
    `).all();

    res.render('admin-challenges', { challenges });
});


// Serverio paleidimas
app.listen(PORT, () => {
    console.log(`Server is up: http://localhost:${PORT}`);
});
