// Cria uma migration a partir do que mudou no schema.prisma e aplica no banco
// local.
//
//   npm run db:new-migration -- nome_da_mudanca
//
// Use este comando em vez de `prisma migrate dev`: as migrations rodam em
// ordem alfabética, e o Prisma nomeia as novas com a data (2026...), o que as
// coloca ANTES da V1_init — num banco novo elas falhariam, porque as tabelas
// ainda não existem. Aqui o nome ganha um "V" na frente (V2026...).

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PRISMA_DIR = fileURLToPath(new URL("../prisma/", import.meta.url));
const MIGRATIONS_DIR = join(PRISMA_DIR, "migrations");
const PRISMA_CLI = createRequire(import.meta.url).resolve("prisma/build/index.js");

function fail(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function prisma(...args) {
  const { status } = spawnSync(
    process.execPath,
    [PRISMA_CLI, ...args, `--schema=${join(PRISMA_DIR, "schema.prisma")}`],
    { stdio: "inherit" },
  );
  return status === 0;
}

const name = process.argv[2];
if (!name || !/^[a-z0-9_]+$/.test(name)) {
  fail("Uso: npm run db:new-migration -- nome_da_mudanca (minúsculas, números e _)");
}

// `migrate dev` pode propor apagar o banco: só no banco local.
const host = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).hostname;
if (host !== "localhost" && host !== "127.0.0.1") {
  fail("DATABASE_URL precisa apontar para o banco local. Nos outros, use npm run db:migrate.");
}

const before = new Set(readdirSync(MIGRATIONS_DIR));
if (!prisma("migrate", "dev", "--create-only", "--name", name)) {
  fail("A migration não foi criada.");
}

const created = readdirSync(MIGRATIONS_DIR).find((dir) => !before.has(dir));
if (!created) fail("Nenhuma migration foi criada.");

const sqlFile = join(MIGRATIONS_DIR, created, "migration.sql");
if (!existsSync(sqlFile) || /^\s*(--.*\s*)*$/.test(readFileSync(sqlFile, "utf8"))) {
  rmSync(join(MIGRATIONS_DIR, created), { recursive: true });
  fail("Nada mudou no schema.prisma, então não há migration para criar.");
}

renameSync(join(MIGRATIONS_DIR, created), join(MIGRATIONS_DIR, `V${created}`));

// `deploy` só aplica o que falta, nunca apaga dados.
if (!prisma("migrate", "deploy") || !prisma("generate")) {
  fail(`A migration V${created} foi criada, mas houve um erro ao aplicar. Veja a mensagem acima.`);
}
console.log(`\nPronto: V${created} criada e aplicada no banco local.`);
