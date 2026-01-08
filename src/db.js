const path = require('path');
const fs = require('fs');

const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const DB_FILE = process.env.DB_FILE || './data/app.db';

let dbPromise;

function ensureDbDirExists(dbFile) {
  const resolved = path.resolve(dbFile);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
  return resolved;
}

async function initDb() {
  const resolvedDbFile = ensureDbDirExists(DB_FILE);

  const db = await open({
    filename: resolvedDbFile,
    driver: sqlite3.Database
  });

  await db.exec('PRAGMA foreign_keys = ON;');

  const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
  const seedPath = path.join(__dirname, '..', 'sql', 'seed.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await db.exec(schemaSql);

  const usersCount = await db.get('SELECT COUNT(*) AS count FROM users');
  if ((usersCount?.count || 0) === 0) {
    const seedSql = fs.readFileSync(seedPath, 'utf8');
    await db.exec(seedSql);
  }

  return db;
}

function getDb() {
  if (!dbPromise) {
    dbPromise = initDb();
  }
  return dbPromise;
}

module.exports = {
  getDb
};
