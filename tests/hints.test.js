const test = require('node:test');
const assert = require('node:assert/strict');

const challenges = require('../database/challenge-data');
const challengeHints = require('../database/challenge-hints');

// Uzuominu skaicius
test('Visi 30 uzdaviniu turi uzuominas', () => {

    assert.equal(Object.keys(challengeHints).length, 30);

    for (const challenge of challenges) {
        assert.ok(Object.hasOwn(challengeHints, challenge.title));
    }
});

// Kiekvienas uzdavinys turi dvi uzuominas
test('Kiekvienam uzdaviniui priskirtos dvi uzuominos', () => {

    for (const challenge of challenges) {

        const hints = challengeHints[challenge.title];

        assert.ok(Array.isArray(hints));
        assert.equal(hints.length, 2);
    }
});

// Lietuviu ir anglu kalbu palaikymas
test('Visos uzuominos turi LT ir EN vertimus', () => {

    for (const hints of Object.values(challengeHints)) {

        for (const hint of hints) {

            assert.equal(typeof hint.lt, 'string');
            assert.equal(typeof hint.en, 'string');

            assert.ok(hint.lt.trim().length > 0);
            assert.ok(hint.en.trim().length > 0);

            assert.notEqual(hint.lt, hint.en);
        }
    }
});

// Uzuominos negali buti vienodos
test('Uzdavinio uzuominos nesidubliuoja', () => {

    for (const hints of Object.values(challengeHints)) {

        assert.notEqual(hints[0].lt, hints[1].lt);
        assert.notEqual(hints[0].en, hints[1].en);
    }
});

// Nera uzuominu neegzistuojantiems uzdaviniams
test('Uzuominos atitinka uzdaviniu kataloga', () => {

    const titles = new Set(
        challenges.map(challenge => challenge.title)
    );

    for (const title of Object.keys(challengeHints)) {
        assert.ok(titles.has(title));
    }
});
