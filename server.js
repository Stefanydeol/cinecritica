const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./db');
const { sendMail } = require('./mailer');

const PORT = process.env.PORT || 3000;
const DIST = path.join(__dirname, 'client', 'dist');

// Segredo do JWT: variável de ambiente ou um arquivo local gerado na primeira execução
function loadSecret() {
  const file = path.join(__dirname, '.jwt-secret');
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(file, 'utf8');
}
const JWT_SECRET = process.env.JWT_SECRET || loadSecret();

// ---------- Utilidades ----------
const fail = (status, error) => {
  throw Object.assign(new Error(error), { status });
};
const check = (condition, status, error) => condition || fail(status, error);
const str = (v) => (typeof v === 'string' ? v : '');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
const formatMovie = (m) => ({ ...m, genres: list(m.genres), cast: list(m.cast), year: m.release_date?.slice(0, 4) ?? null });

function pageOf(query, defaultLimit, maxLimit) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

// Limite de tentativas por IP (em memória), contra adivinhação de senha
const hits = new Map();
const rateLimit = (name, max, windowMs) => (req, _res, next) => {
  const key = `${name}:${req.ip}`;
  const now = Date.now();
  const entry = hits.get(key)?.reset > now ? hits.get(key) : { count: 0, reset: now + windowMs };
  hits.set(key, entry);
  check(++entry.count <= max, 429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
  next();
};
setInterval(() => hits.forEach((v, k) => v.reset < Date.now() && hits.delete(k)), 10 * 60 * 1000).unref();
const authLimit = rateLimit('auth', 10, 15 * 60 * 1000);
const forgotLimit = rateLimit('forgot', 5, 15 * 60 * 1000);

// ---------- Sessão ----------
const app = express();
app.use(express.json({ limit: '50kb' }), cookieParser());
app.use(express.static(DIST));

// O cookie guarda o id e a versão do token: trocar a senha invalida as sessões antigas
const login = (res, id, version = 0) =>
  res.cookie('token', jwt.sign({ id, v: version }, JWT_SECRET, { expiresIn: '7d' }), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

function loadUser(req, _res, next) {
  try {
    // Sem cookie, token inválido ou usuário apagado: qualquer uma dessas falhas cai no catch (visitante)
    const { id, v } = jwt.verify(req.cookies.token, JWT_SECRET);
    const { token_version, ...user } = db.prepare('SELECT id, name, email, created_at, token_version FROM users WHERE id = ?').get(id);
    req.user = token_version === v ? user : null;
  } catch {
    req.user = null;
  }
  next();
}
app.use(loadUser);

const requireAuth = (req, _res, next) => (check(req.user, 401, 'Faça login para continuar.'), next());

function profileFields(body) {
  const name = str(body.name).trim();
  const email = str(body.email).trim().toLowerCase();
  check(name.length >= 2, 400, 'Informe seu nome (mínimo 2 letras).');
  check(isEmail(email), 400, 'E-mail inválido.');
  return { name, email };
}
const checkPassword = (p) => check(p.length >= 6, 400, 'A senha precisa ter pelo menos 6 caracteres.');

function confirmPassword(userId, password, error) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  check(bcrypt.compareSync(password, row.password_hash), 403, error);
  return row;
}

// ---------- Autenticação ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email } = profileFields(req.body);
  const password = str(req.body.password);
  checkPassword(password);
  check(!db.prepare('SELECT 1 FROM users WHERE email = ?').get(email), 409, 'Este e-mail já está cadastrado.');

  const { lastInsertRowid: id } = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, bcrypt.hashSync(password, 10));
  login(res, id);
  res.status(201).json({ user: { id, name, email } });
});

app.post('/api/auth/login', authLimit, (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(str(req.body.email).trim().toLowerCase());
  check(row && bcrypt.compareSync(str(req.body.password), row.password_hash), 401, 'E-mail ou senha incorretos.');
  login(res, row.id, row.token_version);
  res.json({ user: { id: row.id, name: row.name, email: row.email } });
});

app.post('/api/auth/logout', (_req, res) => res.clearCookie('token').json({ ok: true }));
app.get('/api/auth/me', (req, res) => res.json({ user: req.user }));

// Recuperação de senha: a resposta é sempre a mesma, exista o e-mail ou não
app.post('/api/auth/forgot', forgotLimit, (req, res) => {
  const email = str(req.body.email).trim().toLowerCase();
  check(isEmail(email), 400, 'Informe um e-mail válido.');

  const user = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(email);
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
    db.prepare(`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(user.id, sha256(token));
    // APP_URL evita montar o link a partir do cabeçalho Host da requisição
    const link = `${process.env.APP_URL || `http://localhost:${PORT}`}/redefinir-senha?token=${token}`;
    sendMail({
      to: user.email,
      subject: 'CineCrítica: redefinição de senha',
      text: `Olá, ${user.name}!\n\nUse o link abaixo para redefinir sua senha (vale por 1 hora e só pode ser usado uma vez):\n\n${link}\n\nSe não foi você, ignore este e-mail.`,
    }).catch((e) => console.error('Falha ao enviar o e-mail de redefinição:', e.message));
  }
  res.json({ ok: true, message: 'Se este e-mail estiver cadastrado, enviamos as instruções para redefinir a senha.' });
});

app.post('/api/auth/reset', authLimit, (req, res) => {
  const password = str(req.body.password);
  checkPassword(password);
  const reset = db
    .prepare(`SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > datetime('now')`)
    .get(sha256(str(req.body.token)));
  check(reset, 400, 'Link inválido ou expirado. Peça um novo link.');

  db.tx(() => {
    db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(bcrypt.hashSync(password, 10), reset.user_id);
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(reset.user_id);
  });
  res.clearCookie('token').json({ ok: true });
});

// ---------- Conta ----------
// Trocar o e-mail exige a senha atual
app.put('/api/account', requireAuth, (req, res) => {
  const { name, email } = profileFields(req.body);
  if (email !== req.user.email) {
    confirmPassword(req.user.id, str(req.body.current_password), 'Para trocar o e-mail, informe sua senha atual corretamente.');
    check(!db.prepare('SELECT 1 FROM users WHERE email = ?').get(email), 409, 'Este e-mail já está em uso.');
  }
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.user.id);
  res.json({ user: { ...req.user, name, email } });
});

// Trocar a senha encerra as outras sessões e mantém esta
app.put('/api/account/password', requireAuth, (req, res) => {
  const { token_version } = confirmPassword(req.user.id, str(req.body.current_password), 'A senha atual está incorreta.');
  const password = str(req.body.new_password);
  checkPassword(password);
  db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(bcrypt.hashSync(password, 10), req.user.id);
  login(res, req.user.id, token_version + 1);
  res.json({ ok: true });
});

// Apaga a conta e, em cascata, avaliações e biblioteca
app.delete('/api/account', requireAuth, (req, res) => {
  confirmPassword(req.user.id, str(req.body.password), 'Senha incorreta. A conta não foi excluída.');
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  res.clearCookie('token').json({ ok: true });
});

// ---------- Filmes ----------
const MOVIE_SELECT = `
  SELECT m.*, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count
  FROM movies m LEFT JOIN reviews r ON r.movie_id = m.id`;

// Filtros do catálogo: parâmetro da URL → [condição SQL, valores]
const like = (v) => `%${v}%`;
const year = 'CAST(substr(m.release_date, 1, 4) AS INTEGER)';
const FILTERS = {
  q: ['(m.title LIKE ? OR m.original_title LIKE ? OR m.director LIKE ? OR m."cast" LIKE ?)', (v) => Array(4).fill(like(v))],
  genre: ['m.genres LIKE ?', (v) => [like(v)]],
  director: ['m.director LIKE ?', (v) => [like(v)]],
  actor: ['m.id IN (SELECT movie_id FROM movie_cast WHERE person_id = ?)', (v) => [parseInt(v) || 0]],
  year_from: [`${year} >= ?`, (v) => [parseInt(v) || 0]],
  year_to: [`${year} <= ?`, (v) => [parseInt(v) || 9999]],
};
const ORDERS = {
  __proto__: null,
  popular: 'm.popularity DESC',
  rating: 'avg_rating DESC NULLS LAST, review_count DESC',
  recent: 'm.release_date DESC',
  title: 'm.title COLLATE NOCASE ASC',
};

app.get('/api/movies', (req, res) => {
  const { page, limit, offset } = pageOf(req.query, 12, 48);
  const active = Object.entries(FILTERS).filter(([key]) => req.query[key]);
  const where = ['1', ...active.map(([, [sql]]) => sql)].join(' AND ');
  const params = active.flatMap(([key, [, values]]) => values(req.query[key]));

  const { n: total } = db.prepare(`SELECT COUNT(*) AS n FROM movies m WHERE ${where}`).get(...params);
  const rows = db
    .prepare(`${MOVIE_SELECT} WHERE ${where} GROUP BY m.id ORDER BY ${ORDERS[req.query.sort] || ORDERS.popular} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  res.json({ movies: rows.map(formatMovie), total, page, pages: Math.ceil(total / limit) });
});

// Em alta: popularidade + avaliações dos últimos 30 dias
app.get('/api/movies/trending', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count,
              m.popularity + 5 * TOTAL(r.created_at >= datetime('now', '-30 days')) AS score
       FROM movies m LEFT JOIN reviews r ON r.movie_id = m.id
       GROUP BY m.id ORDER BY score DESC LIMIT 10`
    )
    .all();
  res.json({ movies: rows.map(formatMovie) });
});

// Conta quantos filmes têm cada valor de uma coluna de lista (gêneros, diretores)
function tally(column) {
  const counts = new Map();
  for (const row of db.prepare(`SELECT ${column} AS value FROM movies`).all()) {
    list(row.value).forEach((name) => counts.set(name, (counts.get(name) || 0) + 1));
  }
  return counts;
}
const byName = (a, b) => a.localeCompare(b, 'pt');

app.get('/api/genres', (_req, res) => res.json({ genres: [...tally('genres').keys()].sort(byName) }));
app.get('/api/directors', (_req, res) => {
  const directors = [...tally('director')].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || byName(a.name, b.name));
  res.json({ directors });
});

app.get('/api/movies/:id', (req, res) => {
  const movie = db.prepare(`${MOVIE_SELECT} WHERE m.id = ? GROUP BY m.id`).get(req.params.id);
  check(movie, 404, 'Filme não encontrado.');

  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.text, r.created_at, r.updated_at, r.user_id, u.name AS user_name
       FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.movie_id = ? ORDER BY r.updated_at DESC`
    )
    .all(movie.id);
  const cast_members = db
    .prepare(
      `SELECT p.id, p.name, p.photo_url, mc.character
       FROM movie_cast mc JOIN people p ON p.id = mc.person_id WHERE mc.movie_id = ? ORDER BY mc.position`
    )
    .all(movie.id);

  const userId = req.user?.id ?? 0; // 0 nunca é um usuário: visitantes não têm avaliação nem biblioteca
  const mine = reviews.find((r) => r.user_id === userId);
  res.json({
    movie: { ...formatMovie(movie), cast_members },
    libraryStatus: db.prepare('SELECT status FROM library WHERE user_id = ? AND movie_id = ?').get(userId, movie.id)?.status ?? null,
    reviews: reviews.map(({ user_id, ...r }) => ({ ...r, mine: user_id === userId })),
    myReview: mine ? { rating: mine.rating, text: mine.text } : null,
  });
});

// ---------- Biblioteca e avaliações ----------
const movieOr404 = (id) => check(db.prepare('SELECT id FROM movies WHERE id = ?').get(id), 404, 'Filme não encontrado.');

const setLibrary = (userId, movieId, status) =>
  db
    .prepare(
      `INSERT INTO library (user_id, movie_id, status) VALUES (?, ?, ?)
       ON CONFLICT(user_id, movie_id) DO UPDATE SET status = excluded.status, updated_at = datetime('now')`
    )
    .run(userId, movieId, status);

function libraryCounts(userId) {
  const counts = { watchlist: 0, watched: 0 };
  for (const { status, n } of db.prepare('SELECT status, COUNT(*) AS n FROM library WHERE user_id = ? GROUP BY status').all(userId)) counts[status] = n;
  return counts;
}

// ?status=watchlist|watched filtra; sem o parâmetro, traz tudo
app.get('/api/library', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count,
              l.status, ur.rating AS my_rating
       FROM library l
       JOIN movies m ON m.id = l.movie_id
       LEFT JOIN reviews r ON r.movie_id = m.id
       LEFT JOIN reviews ur ON ur.movie_id = m.id AND ur.user_id = l.user_id
       WHERE l.user_id = ? AND l.status = COALESCE(?, l.status)
       GROUP BY m.id ORDER BY l.updated_at DESC`
    )
    .all(req.user.id, str(req.query.status) || null);
  res.json({ movies: rows.map(formatMovie), counts: libraryCounts(req.user.id) });
});

// status: "watchlist", "watched" ou null (remove da biblioteca)
app.put('/api/movies/:id/library', requireAuth, (req, res) => {
  const { id } = movieOr404(req.params.id);
  const { status } = req.body;
  check([null, 'watchlist', 'watched'].includes(status), 400, 'Status inválido.');
  if (status) setLibrary(req.user.id, id, status);
  else db.prepare('DELETE FROM library WHERE user_id = ? AND movie_id = ?').run(req.user.id, id);
  res.json({ status });
});

// Avaliar um filme significa que você o assistiu
app.put('/api/movies/:id/review', requireAuth, (req, res) => {
  const { id } = movieOr404(req.params.id);
  const rating = Number(req.body.rating);
  const text = str(req.body.text).trim();
  check(Number.isInteger(rating) && rating >= 1 && rating <= 10, 400, 'A nota deve ser um número inteiro de 1 a 10.');
  check(text.length <= 3000, 400, 'O texto da avaliação pode ter no máximo 3000 caracteres.');

  db.tx(() => {
    db.prepare(
      `INSERT INTO reviews (user_id, movie_id, rating, text) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, movie_id) DO UPDATE SET rating = excluded.rating, text = excluded.text, updated_at = datetime('now')`
    ).run(req.user.id, id, rating, text);
    setLibrary(req.user.id, id, 'watched');
  });
  res.json({ ok: true });
});

app.delete('/api/movies/:id/review', requireAuth, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE user_id = ? AND movie_id = ?').run(req.user.id, req.params.id);
  res.json({ ok: true });
});

// ---------- Atores ----------
app.get('/api/people', (req, res) => {
  const { page, limit, offset } = pageOf(req.query, 24, 60);
  const name = like(str(req.query.q).trim());
  const { n: total } = db.prepare('SELECT COUNT(*) AS n FROM people WHERE name LIKE ?').get(name);
  const people = db
    .prepare(
      `SELECT p.id, p.name, p.photo_url, COUNT(mc.movie_id) AS movie_count
       FROM people p LEFT JOIN movie_cast mc ON mc.person_id = p.id
       WHERE p.name LIKE ?
       GROUP BY p.id ORDER BY movie_count DESC, (p.photo_url IS NULL), p.name COLLATE NOCASE
       LIMIT ? OFFSET ?`
    )
    .all(name, limit, offset);
  res.json({ people, total, page, pages: Math.ceil(total / limit) });
});

app.get('/api/people/:id', (req, res) => {
  const person = db.prepare('SELECT id, name, photo_url FROM people WHERE id = ?').get(req.params.id);
  check(person, 404, 'Ator não encontrado.');
  const movies = db
    .prepare(
      `SELECT m.*, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count, mc.character
       FROM movie_cast mc
       JOIN movies m ON m.id = mc.movie_id
       LEFT JOIN reviews r ON r.movie_id = m.id
       WHERE mc.person_id = ? GROUP BY m.id ORDER BY m.release_date DESC`
    )
    .all(person.id);
  res.json({ person, movies: movies.map(formatMovie) });
});

// ---------- Perfil ----------
app.get('/api/profile', requireAuth, (req, res) => {
  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.text, r.created_at, r.updated_at, m.id AS movie_id, m.title, m.poster_url, m.release_date
       FROM reviews r JOIN movies m ON m.id = r.movie_id WHERE r.user_id = ? ORDER BY r.updated_at DESC`
    )
    .all(req.user.id);
  const sum = reviews.reduce((total, r) => total + r.rating, 0);
  const avg_rating = reviews.length ? Math.round((sum / reviews.length) * 10) / 10 : null;
  res.json({ user: req.user, stats: { total: reviews.length, avg_rating, ...libraryCounts(req.user.id) }, reviews });
});

// ---------- Final: 404 da API, front-end (Vue Router) e erros ----------
app.use('/api', () => fail(404, 'Rota não encontrada.'));
app.get('*', (_req, res) =>
  res.sendFile(path.join(DIST, 'index.html'), (err) => err && res.status(503).send('Front-end ainda não compilado. Rode: npm run build'))
);
app.use((e, _req, res, _next) => res.status(e.status || 500).json({ error: e.status ? e.message : 'Erro interno do servidor.' }));

app.listen(PORT, () => console.log(`CineCrítica rodando em http://localhost:${PORT}`));
