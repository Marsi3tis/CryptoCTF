
function validateRegistration(username, email, password, confirmPassword) {
    const errors = [];

    // Naudotojo vardo tikrinimas
    if (typeof username !== 'string' ||
        !/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
        errors.push('Netinkamas naudotojo vardas.');
    }

    // El. pasto tikrinimas
    if (typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Netinkamas el. pastas.');
    }

    // Slaptazodzio tikrinimas
    if (typeof password !== 'string' ||
        password.length < 15 ||
        password.length > 128) {
        errors.push('Slaptazodis turi buti 15-128 simboliu.');
    }

    // Slaptazodziu sutapimo tikrinimas
    if (password !== confirmPassword) {
        errors.push('Slaptazodziai nesutampa.');
    }

    return errors;
}

module.exports = {
    validateRegistration
};
