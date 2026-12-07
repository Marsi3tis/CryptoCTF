const test = require('node:test');
const assert = require('node:assert/strict');
const challengeData = require('../database/challenge-data');
const flags = require('../database/challenge-flags.json');

// Sujungiami uzdaviniu duomenys ir privatus atsakymai
const challenges = challengeData.map(challenge => ({
    ...challenge,
    flag: flags[challenge.title]
}));
const { hashFlag, verifyFlag } = require('../utils/flag');

const alphabet = 'abcdefghijklmnopqrstuvwxyz';

// Raidziu pakeitimas pagal nurodyta taisykle
function transform(text, rule) {
    return [...text].map((letter, i) => {
        const x = alphabet.indexOf(letter);
        return x === -1 ? letter : alphabet[rule(x, i) % 26];
    }).join('');
}

// Vigenere sifravimas
function vigenere(text, key) {
    return transform(text, (x, i) =>
        x + alphabet.indexOf(key[i % key.length])
    );
}

// Rail Fence sifravimas
function railFence(text) {
    const rails = ['', '', ''];
    const order = [0, 1, 2, 1];

    [...text].forEach((letter, i) => {
        rails[order[i % 4]] += letter;
    });

    return rails.join('');
}

// Kelimas laipsniu pagal moduli
function modPow(base, exponent, mod) {
    let result = 1;

    for (let i = 0; i < exponent; i++) {
        result = (result * base) % mod;
    }

    return result;
}

// Hill sifravimas
function hill(text) {
    assert.equal(text.length % 2, 0);

    let result = '';

    for (let i = 0; i < text.length; i += 2) {
        const x = alphabet.indexOf(text[i]);
        const y = alphabet.indexOf(text[i + 1]);

        result += alphabet[(3 * x + 3 * y) % 26];
        result += alphabet[(2 * x + 5 * y) % 26];
    }

    return result;
}

// Kiekvieno uzdavinio sifravimo taisykle
const rules = {
    'Caesar Cipher': text =>
        transform(text, x => x + 3),

    'ROT13': text =>
        transform(text, x => x + 13),

    'Base64 Encoding': text =>
        Buffer.from(text).toString('base64'),

    'Hexadecimal Encoding': text =>
        Buffer.from(text).toString('hex').match(/../g).join(' '),

    'Atbash Cipher': text =>
        transform(text, x => 25 - x),

    'XOR Challenge': text =>
        Buffer.from([...Buffer.from(text)].map(x => x ^ 0x2A))
            .toString('hex').match(/../g).join(' '),

    'Vigenere Cipher': text =>
        vigenere(text, 'lemon'),

    'Rail Fence Cipher': railFence,

    'Substitution Cipher': text =>
        [...text].map(x =>
            'qwertyuiopasdfghjklzxcvbnm'[alphabet.indexOf(x)]
        ).join(''),

    'Multiple Encodings': text =>
        Buffer.from(Buffer.from(text).toString('hex'))
            .toString('base64'),

    'RSA Challenge': text =>
        [...Buffer.from(text)]
            .map(x => modPow(x, 17, 3233)).join(', '),

    'Affine Cipher': text =>
        transform(text, x => 5 * x + 8),

    'Hill Cipher': hill,

    'Combined Cipher': text =>
        Buffer.from(vigenere(text, 'orbit')).toString('base64')
};

// Salygose nurodyti raktai ir parametrai (LT ir EN)
const parameters = {
    'Caesar Cipher': [
        ['3 pozicijas'],
        ['3 positions']
    ],

    'XOR Challenge': [
        ['0x2A'],
        ['0x2A']
    ],

    'Vigenere Cipher': [
        ['LEMON'],
        ['LEMON']
    ],

    'Rail Fence Cipher': [
        ['3 eilutes'],
        ['3 rails']
    ],

    'Substitution Cipher': [
        [alphabet, 'qwertyuiopasdfghjklzxcvbnm'],
        [alphabet, 'qwertyuiopasdfghjklzxcvbnm']
    ],

    'RSA Challenge': [
        ['n=3233', 'e=17'],
        ['n=3233', 'e=17']
    ],

    'Affine Cipher': [
        ['E(x)=(5x+8) mod 26'],
        ['E(x)=(5x+8) mod 26']
    ],

    'Hill Cipher': [
        ['(3,3)', '(2,5)'],
        ['(3,3)', '(2,5)']
    ],

    'Combined Cipher': [
        ['ORBIT'],
        ['ORBIT']
    ]
};

// Tikrinami visi katalogo uzdaviniai
for (const challenge of challenges) {

    test(challenge.title, () => {

        // Flag formato tikrinimas
        assert.match(challenge.flag, /^CTF\{[^{}\s]+\}$/);

        const answer = challenge.flag.slice(4, -1);

        // Diffie-Hellman uzdavinio tikrinimas
        if (challenge.title === 'Diffie-Hellman') {

            const a = Array.from({ length: 22 }, (_, i) => i)
                .find(i => modPow(5, i, 23) === 8);

            assert.notEqual(a, undefined);

            assert.equal(
                answer,
                String(modPow(19, a, 23))
            );

            for (const description of [
                challenge.description,
                challenge.descriptionEn
            ]) {
                for (const parameter of [
                    'p=23', 'g=5', 'A=8', 'B=19'
                ]) {
                    assert.ok(description.includes(parameter));
                }
            }

        } else {

            // Kitu uzdaviniu sifravimo tikrinimas
            assert.equal(
                typeof rules[challenge.title],
                'function'
            );

            const encrypted = rules[challenge.title](answer);

            assert.ok(
                challenge.description.includes(encrypted),
                'LT: ' + encrypted
            );

            assert.ok(
                challenge.descriptionEn.includes(encrypted),
                'EN: ' + encrypted
            );
        }

        // Sifravimo parametru tikrinimas
        if (parameters[challenge.title]) {

            const [lt, en] = parameters[challenge.title];

            for (const value of lt) {
                assert.ok(
                    challenge.description.includes(value),
                    'LT: ' + value
                );
            }

            for (const value of en) {
                assert.ok(
                    challenge.descriptionEn.includes(value),
                    'EN: ' + value
                );
            }
        }

        // Flag maisos tikrinimas
        const hash = hashFlag(challenge.flag);

        assert.match(hash, /^[a-f0-9]{64}$/);

        assert.equal(
            verifyFlag(challenge.flag, hash),
            true
        );

        assert.equal(
            verifyFlag(challenge.flag + 'x', hash),
            false
        );
    });
}

// Bendras katalogo duomenu tikrinimas
test('Pradinio katalogo duomenys', () => {

    // Uzdaviniu skaicius
    assert.equal(challenges.length, 15);

    // Unikalus pavadinimai
    assert.equal(
        new Set(challenges.map(c => c.title)).size,
        15
    );

    // Unikalus flag atsakymai
    assert.equal(
        new Set(challenges.map(c => c.flag)).size,
        15
    );

    // Kategoriju skaicius
    assert.equal(
        new Set(challenges.map(c => c.category)).size,
        6
    );

    // Bendra tasku suma
    assert.equal(
        challenges.reduce((sum, c) => sum + c.points, 0),
        3000
    );

    // Sudetingumo ir tasku pasiskirstymas
    for (const [difficulty, points] of [
        ['Lengvas', 100],
        ['Vidutinis', 200],
        ['Sunkus', 300]
    ]) {

        const group = challenges.filter(
            c => c.difficulty === difficulty
        );

        assert.equal(group.length, 5);

        assert.ok(
            group.every(c => c.points === points)
        );
    }
});
