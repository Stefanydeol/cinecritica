# CineCrítica

Sistema web de avaliação de filmes: catálogo, filmes em alta, cadastro/login, perfil com suas avaliações (nota de 1 a 10 e crítica), atores, biblioteca pessoal e recuperação de senha.

**Tecnologias:** Vue 3 (Vite + Vue Router) no front-end · Node.js + Express no back-end · SQLite (embutido no Node).

## Como rodar

Requisito: [Node.js](https://nodejs.org) 22.13 ou mais novo.

```bash
npm run setup     # instala tudo e compila o front-end (só na primeira vez)
npm start
```

Abra http://localhost:3000. Na primeira execução o banco (`cinecritica.db`) é criado com 20 filmes de exemplo.

Para desenvolver com recarga automática, use dois terminais: `npm run dev:server` (API na porta 3000) e `npm run dev:client` (Vue em http://localhost:5173).

## Pôsteres, fotos e elenco reais (TMDB)

Sem a chave do TMDB, o site mostra capas coloridas com o título e atores só com o nome. Para ter **pôsteres oficiais, diretores, fotos e personagens**:

1. Crie uma conta grátis em https://www.themoviedb.org e gere uma chave em *Configurações → API*.
2. Copie `.env.example` para `.env` e preencha `TMDB_API_KEY=sua_chave`.
3. Rode `npm run import-tmdb` e reinicie o servidor.

O importador preenche os filmes que você já tem (as avaliações são mantidas) e traz ~100 filmes populares. Para trazer mais: `npm run import-tmdb -- 10`. Para só preencher os atuais: `npm run import-tmdb -- 0`.

Este produto usa a API do TMDB, mas não é endossado nem certificado por ele.

## Recuperação de senha

Sem e-mail configurado, o link de redefinição (vale 1 hora, uso único) é impresso **no terminal do servidor**. Para enviar por e-mail de verdade, preencha `SMTP_*` e `APP_URL` no `.env`.

## API

Todas as rotas estão em [`docs/API.md`](docs/API.md), com um roteiro de testes com curl.

## Estrutura

```
server.js                API (Express) + serve o front-end compilado
db.js                    esquema SQLite e catálogo inicial (seed-data.js)
mailer.js                envio de e-mail (recuperação de senha)
scripts/import-tmdb.js   importador do TMDB
client/src/
  views/                 páginas
  components/            Cover, Field, ActionForm, Tabs, Pager, Status, cards…
  composables.js         useAction, useLoad, useUrlQuery
  router.js · store.js · api.js · utils.js · style.css
```

## Para publicar

Defina `JWT_SECRET` (longo e aleatório), rode `npm run build`, sirva por HTTPS (e adicione `secure: true` ao cookie em `server.js`) e faça backup do `cinecritica.db`.
