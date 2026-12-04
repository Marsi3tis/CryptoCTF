const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Testavimo metu naudojama laikina duomenu baze
const db = new Database(
    process.env.NODE_ENV === 'test'
        ? ':memory:'
        : path.join(__dirname, 'cryptoctf.sqlite')
);

db.pragma('foreign_keys = ON');

const schema = fs.readFileSync(
    path.join(__dirname, 'schema.sql'),
    'utf8'
);

db.exec(schema);

console.log('Database initialized successfully!');

module.exports = db;
