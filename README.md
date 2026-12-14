# AISE Web

Site público do **AISE Lab (PUC-Rio)** e o editor de conteúdo, num app só
(Next.js + Prisma + PostgreSQL).

## Rodar pela primeira vez

Precisa de Node.js 20.9 ou mais novo e do Docker Desktop aberto.

```bash
npm install
cp .env.example .env.local   # depois preencha; cada variável está explicada no arquivo
docker compose up -d         # sobe o banco
npm run db:migrate           # cria as tabelas
npm run dev                  # http://localhost:3000
```

O banco começa vazio, e só entra no editor quem está cadastrado. Para criar o
primeiro admin, rode com o seu email do Google:

```bash
docker exec aise-web-postgres psql -U poc -d poc_db -c "WITH m AS (INSERT INTO \"Team_Members\" (google_email, role, is_active) VALUES ('seuemail@gmail.com', 'admin', false) RETURNING id) INSERT INTO \"Team_Member_Editables\" (team_member_id, updated_at) SELECT id, now() FROM m;"
```

Os outros podem ser criados pelo editor, em "Criar usuário".

## Depois de cada pull

```bash
npm install          # se o package.json mudou
npm run db:migrate   # se entrou uma migration nova
```

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/app/(site)` | Páginas do site público |
| `src/app/editor` | Editor (`/editor`, exige login) |
| `src/app/api` | Rotas da API, usadas pelo site e pelo editor |
| `src/components` | Componentes do site (`main`), do editor (`editor`), de login (`auth`) e compartilhados (`ui`) |
| `packages/db` | Banco: schema, migrations e consultas ([README](packages/db/README.md)) |
| `packages/s3-images` | Links das fotos guardadas no S3 |

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build de produção e servidor |
| `npm run lint` | Verifica o estilo do código |
| `npm run db:migrate` | Aplica as migrations que faltam, sem apagar dados |
| `npm run db:new-migration -- nome` | Cria uma migration depois de mudar o schema |
| `npm run db:studio` | Abre o banco no navegador |
| `npm run db:import-login -- --dry-run` | Mostra o que importaria da aba "Login" da planilha antiga; sem `--dry-run`, importa |

## Antes de publicar

1. Configurar no servidor as variáveis do `.env.example`, com uma `JWT_SECRET` própria.
2. Rodar `npm run db:migrate` com a `DATABASE_URL` de produção.
3. Rodar `npm run db:import-login -- --dry-run`, conferir e rodar sem o
   `--dry-run`. Sem isso ninguém consegue entrar no editor.
