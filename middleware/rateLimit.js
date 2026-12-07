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

module.exports = {
    loginLimiter,
    flagLimiter
};
