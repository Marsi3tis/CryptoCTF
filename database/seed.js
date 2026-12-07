const db = require('./db');
const { hashFlag } = require('../utils/flag');
const challenges = require('./challenge-data');
const flags = require('./challenge-flags.json');
// Leidimas atnaujinti esamus uzdavinius
const updateExisting = process.argv.includes('--update-existing');

// Unikalios uzdaviniu kategorijos
const categories = [
    ...new Set(challenges.map(challenge => challenge.category))
];

const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name)
    VALUES (?)
`);

const getCategory = db.prepare(`
    SELECT id
    FROM categories
    WHERE name = ?
`);

const getChallenge = db.prepare(`
    SELECT id, description, flag_hash
    FROM challenges
    WHERE title = ?
`);

const insertChallenge = db.prepare(`
    INSERT INTO challenges (
        category_id,
        title,
        description,
        difficulty,
        points,
        flag_hash
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const updateChallenge = db.prepare(`
    UPDATE challenges
    SET description = ?,
        flag_hash = ?
    WHERE id = ?
`);

// Duomenu uzpildymo transakcija
const seedDatabase = db.transaction(() => {

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    // Kategoriju sukurimas
    for (const category of categories) {
        insertCategory.run(category);
    }

    // Uzdaviniu pridejimas ir atnaujinimas
    for (const challenge of challenges) {

        const category = getCategory.get(challenge.category);
        const existing = getChallenge.get(challenge.title);
        const flag = flags[challenge.title];

        // Flag egzistavimo ir formato tikrinimas
        if (typeof flag !== 'string' ||
            !/^CTF\{[^{}\s]+\}$/.test(flag)) {
            throw new Error(
                `Nerastas arba netinkamas flag: ${challenge.title}`
            );
        }

        const flagHash = hashFlag(flag);

        if (!existing) {

            insertChallenge.run(
                category.id,
                challenge.title,
                challenge.description,
                challenge.difficulty,
                challenge.points,
                flagHash
            );

            inserted++;

        } else if (
            existing.description !== challenge.description ||
            existing.flag_hash !== flagHash
        ) {

            // Atnaujinimas galimas tik su specialiu parametru
            if (!updateExisting) {
                throw new Error(
                    `Uzdavinys pakeistas: ${challenge.title}. ` +
                    `Naudok --update-existing parametra.`
                );
            }

            updateChallenge.run(
                challenge.description,
                flagHash,
                existing.id
            );

            updated++;

        } else {

            skipped++;

        }
    }

    return { inserted, updated, skipped };
});

const result = seedDatabase();

console.log('Database seeded successfully!');
console.log(`Inserted challenges: ${result.inserted}`);
console.log(`Updated challenges: ${result.updated}`);
console.log(`Skipped challenges: ${result.skipped}`);

console.table(db.prepare(`
    SELECT
        challenges.id,
        challenges.title,
        categories.name AS category,
        challenges.difficulty,
        challenges.points
    FROM challenges
    INNER JOIN categories
        ON challenges.category_id = categories.id
    ORDER BY challenges.id
`).all());

db.close();
