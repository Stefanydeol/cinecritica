/*
 * Importa do TMDB (API gratuita) pôsteres, diretor e elenco com fotos e personagens.
 *   1. Preenche os filmes que você já tem (as avaliações são mantidas).
 *   2. Importa os filmes mais populares.
 *
 * Chave (v3 "Chave da API" ou v4 "Token de leitura"): TMDB_API_KEY no arquivo .env ou no ambiente.
 *   npm run import-tmdb          filmes atuais + ~100 populares
 *   npm run import-tmdb -- 10    filmes atuais + ~200 populares
 *   npm run import-tmdb -- 0     só preenche os filmes atuais
 */
const db = require('../db');

const KEY = (process.env.TMDB_API_KEY || '').trim();
if (!KEY) {
  console.error('Falta a chave do TMDB. Crie uma em https://www.themoviedb.org (Configurações > API) e coloque TMDB_API_KEY=sua_chave no arquivo .env.');
  process.exit(1);
}

const PAGES = Math.min(25, Number(process.argv[2] ?? 5) || 0);
const IMG = 'https://image.tmdb.org/t/p';
const V4 = KEY.length > 40; // o token v4 é um JWT longo; a chave v3 tem 32 caracteres

async function tmdb(endpoint, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
  url.search = new URLSearchParams({ language: 'pt-BR', ...(V4 ? {} : { api_key: KEY }), ...params });
  const res = await fetch(url, { headers: V4 ? { Authorization: `Bearer ${KEY}` } : {} });
  if (res.status === 401) {
    console.error('O TMDB recusou a chave (401). Confira se copiou a chave inteira, sem aspas nem espaços.');
    process.exit(1);
  }
  if (!res.ok) throw new Error(`TMDB respondeu ${res.status} em ${endpoint}`);
  return res.json();
}

const COLUMNS = ['tmdb_id', 'title', 'original_title', 'release_date', 'runtime', 'genres', 'director', 'cast', 'synopsis', 'poster_url', 'backdrop_url', 'popularity'];
const quote = (c) => `"${c}"`;
// Cria o filme, ou atualiza se o id já existir (id nulo = filme novo)
const upsertMovie = db.prepare(`
  INSERT INTO movies (id, ${COLUMNS.map(quote)}) VALUES (@id, ${COLUMNS.map((c) => `@${c}`)})
  ON CONFLICT(id) DO UPDATE SET ${COLUMNS.map((c) => `${quote(c)} = excluded.${quote(c)}`)}
  RETURNING id`);
const movieByTmdb = db.prepare('SELECT id FROM movies WHERE tmdb_id = ?');
// Atores antigos (só com nome) são "adotados" pelo id do TMDB; depois, cria ou atualiza pelo id
const adoptPerson = db.prepare('UPDATE OR IGNORE people SET tmdb_id = ? WHERE tmdb_id IS NULL AND name = ? COLLATE NOCASE');
const upsertPerson = db.prepare(`
  INSERT INTO people (tmdb_id, name, photo_url) VALUES (?, ?, ?)
  ON CONFLICT(tmdb_id) DO UPDATE SET name = excluded.name, photo_url = excluded.photo_url
  RETURNING id`);
const linkCast = db.prepare('INSERT OR REPLACE INTO movie_cast (movie_id, person_id, character, position) VALUES (?, ?, ?, ?)');

// Busca os detalhes no TMDB e grava. fallbackId = linha existente a preencher (se o filme ainda não tiver tmdb_id)
async function importOne(tmdbId, fallbackId = null) {
  const d = await tmdb(`/movie/${tmdbId}`, { append_to_response: 'credits' });
  const { cast, crew } = d.credits;
  const image = (size, file) => file && `${IMG}/${size}${file}`;

  db.tx(() => {
    const { id } = upsertMovie.get({
      id: movieByTmdb.get(d.id)?.id ?? fallbackId,
      tmdb_id: d.id,
      title: d.title,
      original_title: d.original_title,
      release_date: d.release_date || null,
      runtime: d.runtime || null,
      genres: d.genres.map((g) => g.name).join(', '),
      director: crew.filter((c) => c.job === 'Director').map((c) => c.name).join(', '),
      cast: cast.slice(0, 6).map((c) => c.name).join(', '),
      synopsis: d.overview || null,
      poster_url: image('w500', d.poster_path),
      backdrop_url: image('w1280', d.backdrop_path),
      popularity: Math.min(100, Math.round(d.popularity)),
    });
    db.prepare('DELETE FROM movie_cast WHERE movie_id = ?').run(id);
    cast.slice(0, 12).forEach((c, position) => {
      adoptPerson.run(c.id, c.name);
      const person = upsertPerson.get(c.id, c.name, image('w185', c.profile_path));
      linkCast.run(id, person.id, c.character || null, position);
    });
  });
}

// Não interrompe a importação se um filme falhar
const attempt = (label, work) => work.catch((e) => console.warn(`  Pulando ${label}: ${e.message}`));
const find = async (query, year) => (await tmdb('/search/movie', { query, ...(year && { year }) })).results?.[0];

async function enrichExisting() {
  const movies = db.prepare('SELECT id, title, original_title, release_date FROM movies WHERE tmdb_id IS NULL').all();
  for (const m of movies) {
    await attempt(`"${m.title}"`, (async () => {
      const year = m.release_date?.slice(0, 4);
      const found = (await find(m.original_title || m.title, year)) ?? (await find(m.title, year)) ?? (await find(m.title));
      if (found) await importOne(found.id, m.id);
      else console.warn(`  Não encontrei "${m.title}" no TMDB.`);
    })());
  }
  console.log(`Filmes do catálogo processados: ${movies.length}.`);
}

async function importPopular(pages) {
  for (let page = 1; page <= pages; page++) {
    for (const { id } of (await tmdb('/movie/popular', { page })).results) await attempt(`filme ${id}`, importOne(id));
    console.log(`Populares: página ${page}/${pages} concluída…`);
  }
}

(async () => {
  await enrichExisting();
  await importPopular(PAGES);
  db.exec('DELETE FROM people WHERE id NOT IN (SELECT person_id FROM movie_cast)'); // atores sem nenhum filme
  const count = (table, column) => db.prepare(`SELECT COUNT(${column}) AS n FROM ${table}`).get().n;
  console.log(`Pronto! ${count('movies', 'poster_url')} filmes com pôster e ${count('people', 'photo_url')} atores com foto.`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
