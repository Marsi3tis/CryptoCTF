// Dabartinio slaptazodzio validavimas
function validateCurrentPassword(password) {

    return typeof password === 'string'
        && password.length > 0
        && password.length <= 128;
}

// Naujo slaptazodzio pakartojimo tikrinimas
function validatePasswordConfirmation(password, confirmation) {

    return typeof password === 'string'
        && typeof confirmation === 'string'
        && password === confirmation;
}

// Paskyros istrynimo patvirtinimas
function validateDeleteConfirmation(confirmation) {

    return confirmation === 'yes';
}

module.exports = {
    validateCurrentPassword,
    validatePasswordConfirmation,
    validateDeleteConfirmation
};