
const crypto = require('crypto');

// Flag sha generavimas
function hashFlag(flag) {
    return crypto
        .createHash('sha256')
        .update(flag)
        .digest('hex');
}

// Flag tikrinimas
function verifyFlag(flag, flagHash) {
    return hashFlag(flag) === flagHash;
}

module.exports = {
    hashFlag,
    verifyFlag
};
