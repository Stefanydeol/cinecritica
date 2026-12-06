# CineCrítica — API

JSON em tudo; erros vêm como `{ "error": "mensagem" }`. A sessão é um cookie httpOnly chamado `token`
(definido por `/api/auth/login` e `/api/auth/register`), então mantenha o cookie entre as chamadas.

| Método | Rota | Login | Descrição |
|---|---|---|---|
| POST | `/api/auth/register` | – | Cadastro (`name`, `email`, `password`); já faz login |
| POST | `/api/auth/login` | – | Login (`email`, `password`); 10 tentativas/15 min por IP |
| POST | `/api/auth/logout` | – | Logout |
| GET | `/api/auth/me` | – | Usuário atual ou `null` |
| POST | `/api/auth/forgot` | – | Pede o link de redefinição (`email`); resposta sempre igual; 5/15 min |
| POST | `/api/auth/reset` | – | Nova senha (`token`, `password`); o link vale 1 h e é de uso único |
| PUT | `/api/account` | ✔ | Editar `name` e `email` (trocar o e-mail exige `current_password`) |
| PUT | `/api/account/password` | ✔ | `current_password`, `new_password` |
| DELETE | `/api/account` | ✔ | Excluir a conta (`password`); apaga avaliações e biblioteca |
| GET | `/api/movies` | – | Catálogo: `q`, `genre`, `director`, `actor` (id), `year_from`, `year_to`, `sort` (`popular`, `rating`, `recent`, `title`), `page`, `limit` |
| GET | `/api/movies/trending` | – | Filmes em alta (top 10) |
| GET | `/api/movies/{id}` | – | Detalhes, elenco e avaliações (com login: `myReview` e `libraryStatus`) |
| GET | `/api/genres` · `/api/directors` | – | Valores para os filtros |
| PUT | `/api/movies/{id}/review` | ✔ | Avaliar: `rating` (1–10) e `text`; marca o filme como assistido |
| DELETE | `/api/movies/{id}/review` | ✔ | Excluir minha avaliação |
| PUT | `/api/movies/{id}/library` | ✔ | `status`: `watchlist`, `watched` ou `null` (remover) |
| GET | `/api/library` | ✔ | Minha biblioteca (`?status=watchlist` ou `watched`) |
| GET | `/api/people` · `/api/people/{id}` | – | Atores (`q`, `page`, `limit`) e filmografia |
| GET | `/api/profile` | ✔ | Estatísticas e minhas avaliações |

## Roteiro com curl

```bash
H=http://localhost:3000
# cadastrar (o cookie fica em jar.txt)
curl -c jar.txt -H 'Content-Type: application/json' -d '{"name":"Professor","email":"prof@teste.com","password":"abc123"}' $H/api/auth/register
# catálogo e avaliação
curl "$H/api/movies?sort=rating&limit=3"
curl -b jar.txt -X PUT -H 'Content-Type: application/json' -d '{"rating":9,"text":"Ótimo!"}' $H/api/movies/1/review
# biblioteca
curl -b jar.txt -X PUT -H 'Content-Type: application/json' -d '{"status":"watchlist"}' $H/api/movies/2/library
curl -b jar.txt $H/api/library
# recuperar senha: o link aparece no terminal do servidor (sem SMTP)
curl -H 'Content-Type: application/json' -d '{"email":"prof@teste.com"}' $H/api/auth/forgot
curl -H 'Content-Type: application/json' -d '{"token":"<TOKEN DO LINK>","password":"nova123"}' $H/api/auth/reset
```
