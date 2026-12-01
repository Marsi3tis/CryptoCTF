
const db = require('../database/db');

const username = process.argv[2];

if (!username) {
    console.error('Nurodykite naudotojo varda.');
    process.exit(1);
}

const result = db.prepare(`
    UPDATE users
    SET role = 'admin'
    WHERE username = ?
`).run(username);

if (result.changes === 0) {
    console.error('Naudotojas nerastas.');
    process.exit(1);
}

console.log(`Naudotojui ${username} suteiktos administratoriaus teises.`);
