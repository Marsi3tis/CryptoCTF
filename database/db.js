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

// Esamos duomenu bazes atnaujinimas
const userColumns = db.pragma('table_info(users)');

if (!userColumns.some(column => column.name === 'auth_version')) {

    db.exec(`
        ALTER TABLE users
        ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0
    `);

    console.log('Migration completed: auth_version added');
}

console.log('Database initialized successfully!');

module.exports = db;