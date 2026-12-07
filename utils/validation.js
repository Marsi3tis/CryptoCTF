// Naudotojo vardo ir pasto validavimas
function validateAccount(data = {}) {
    const errors = {};

    const username = typeof data.username === 'string'
        ? data.username.trim() : '';

    const email = typeof data.email === 'string'
        ? data.email.trim().toLowerCase() : '';

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
        errors.username = 'Naudotojo vardas turi būti 3–30 simbolių ir gali turėti tik raides, skaičius bei pabraukimo simbolį.';
    }

    if (email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = 'Neteisingas el. pašto formatas.';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        username,
        email
    };
}

// Registracijos duomenu validavimas
function validateRegistration(data = {}) {

    const { errors, username, email } = validateAccount(data);

    const password = typeof data.password === 'string'
        ? data.password : '';

    const confirmPassword = typeof data.confirmPassword === 'string'
        ? data.confirmPassword : '';

    if (password.length < 15 || password.length > 128) {
        errors.password = 'Slaptažodis turi būti 15–128 simbolių ilgio.';
    }

    if (password !== confirmPassword) {
        errors.confirmPassword = 'Slaptažodžiai nesutampa.';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        username,
        email,
        password
    };
}

module.exports = {
    validateAccount,
    validateRegistration
};