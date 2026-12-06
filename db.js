const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const seed = require('./seed-data');

const db = new DatabaseSync(process.env.DB_FILE || path.join(__dirname, 'cinecritica.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 0, -- sobe quando a senha muda e encerra as outras sessões
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS movies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tmdb_id INTEGER UNIQUE,
  title TEXT NOT NULL,
  original_title TEXT,
  release_date TEXT,
  runtime INTEGER,
  genres TEXT,
  director TEXT,
  "cast" TEXT,
  synopsis TEXT,
  poster_url TEXT,
  backdrop_url TEXT,
  popularity REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
  text TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, movie_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_movie ON reviews(movie_id);

CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tmdb_id INTEGER UNIQUE,
  name TEXT NOT NULL,
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS movie_cast (
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  character TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (movie_id, person_id)
);
CREATE INDEX IF NOT EXISTS idx_cast_person ON movie_cast(person_id);

-- Biblioteca pessoal: "quero assistir" e "assistido"
CREATE TABLE IF NOT EXISTS library (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('watchlist', 'watched')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, movie_id)
);

-- Redefinição de senha: só o hash do token é guardado; o pedido some ao ser usado
CREATE TABLE IF NOT EXISTS password_resets (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL
);
`);

// Executa fn dentro de uma transação (desfaz tudo se der erro)
db.tx = (fn) => {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
};

// Catálogo inicial (só quando o banco está vazio), já com os atores ligados aos filmes
if (!db.prepare('SELECT 1 FROM movies').get()) {
  const addMovie = db.prepare(
    `INSERT INTO movies (title, original_title, release_date, runtime, genres, director, "cast", synopsis, popularity)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const addPerson = db.prepare('INSERT INTO people (name) VALUES (?)');
  const link = db.prepare('INSERT INTO movie_cast (movie_id, person_id, position) VALUES (?, ?, ?)');
  db.tx(() => {
    const people = new Map();
    for (const row of seed) {
      const movieId = addMovie.run(...row).lastInsertRowid;
      row[6].split(/\s*,\s*/).forEach((name, i) => {
        if (!people.has(name)) people.set(name, addPerson.run(name).lastInsertRowid);
        link.run(movieId, people.get(name), i);
      });
    }
  });
  console.log(`Catálogo inicial criado com ${seed.length} filmes.`);
}

module.exports = db;
