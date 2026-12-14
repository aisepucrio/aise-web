# @shared/db — Prisma + PostgreSQL

Acesso ao banco usado pelo site e pelo editor. A estrutura fica em
`prisma/schema.prisma` e as consultas em `src/`. Rode todos os comandos na raiz
do repositório.

## Subir o banco local

1. Abrir o Docker Desktop.
2. Subir o Postgres (`localhost:5432`, usuário/senha/banco `poc`/`poc`/`poc_db`):
   ```bash
   docker compose up -d
   ```
3. Ter `DATABASE_URL` no `.env.local` da raiz (exemplo em `packages/db/.env.example`).
4. Criar as tabelas:
   ```bash
   npm run db:migrate
   ```

## Mudar a estrutura do banco

1. Parar o `npm run dev` (no Windows ele trava os arquivos do Prisma).
2. Editar `prisma/schema.prisma`.
3. Criar a migration e aplicar no banco local:
   ```bash
   npm run db:new-migration -- nome_da_mudanca
   ```
4. Commitar o schema junto com a pasta criada em `prisma/migrations`.

**Não use `prisma migrate dev` direto.** As migrations rodam em ordem
alfabética, e o Prisma nomeia as novas com a data (`2026...`), o que as coloca
antes da `V1_init`: num banco novo elas falhariam, porque as tabelas ainda não
existem. O comando acima põe um `V` na frente do nome (`V2026...`).

Depois de um pull com migration nova, e também em produção, rode
`npm run db:migrate`. Ele só aplica o que falta, nunca apaga dados.

### O Prisma pediu para resetar o banco

Responda **não**: o reset apaga todos os dados. Se o aviso citar migrations que
não existem mais na pasta (`20260903195021_init`,
`20260904164124_remove_has_unpublished_changes`,
`20260907173116_add_research_team_role`), elas foram juntadas na `V1_init` e só
sobrou o registro no banco. Para limpar:

```bash
docker exec aise-web-postgres psql -U poc -d poc_db -c "DELETE FROM _prisma_migrations WHERE migration_name IN ('20260903195021_init', '20260904164124_remove_has_unpublished_changes', '20260907173116_add_research_team_role');"
```

Só rode se a `V1_init` também estiver registrada em `_prisma_migrations`.

## Outros comandos

```bash
npx prisma studio --schema=packages/db/prisma/schema.prisma   # ver/editar o banco
docker compose down      # para o banco (mantém os dados)
docker compose down -v   # para o banco e APAGA os dados
```
