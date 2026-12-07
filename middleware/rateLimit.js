const { rateLimit } = require('express-rate-limit');

// Prisijungimo bandymu ribojimas
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    skipSuccessfulRequests: true,

    handler: (req, res) => {
        return res.status(429).render('login', {
        loginError: 'Per daug prisijungimo bandymų. Bandykite vėliau.',
        loginErrorEn: 'Too many login attempts. Please try again later.'
        });
    }
});

// Flag pateikimo bandymu ribojimas
const flagLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req) => String(req.user.id),

    handler: (req, res) => {
        return res.status(429).render('error', {
            statusCode: 429,
            title: 'Per daug bandymų',
            message: 'Pateikėte per daug atsakymų. Bandykite vėliau.'
        });
    }
});

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    handler: (req, res) => {
        return res.status(429).render('error', {
            statusCode: 429,
            title: 'Per daug registracijos bandymų',
            message: 'Bandykite užsiregistruoti vėliau.'
        });
    }
});

// Paskyros nustatymu keitimo bandymu ribojimas
const settingsLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req) => String(req.user.id),

    skipSuccessfulRequests: true,

    handler: (req, res) => {
        return res.status(429).render('error', {
            statusCode: 429,
            title: 'Per daug bandymų',
            message: 'Per daug paskyros keitimo bandymų. Bandykite vėliau.'
        });
    }
});

module.exports = {
    loginLimiter,
    registerLimiter,
    flagLimiter,
    settingsLimiter
};