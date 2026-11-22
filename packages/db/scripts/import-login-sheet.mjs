// Importação única da aba "Login" da planilha pro banco (WAIS19): desde que a
// autorização do editor passou a vir de Team_Members.role, quem estava só na
// planilha perderia o acesso. Rodar uma vez por ambiente, antes do deploy.
//
//   npm run db:import-login -- --dry-run   (só mostra o que faria)
//   npm run db:import-login
//
// Re-rodar é seguro: emails que já existem no banco só podem ser PROMOVIDOS a
// admin, nunca rebaixados (o banco passa a ser a fonte da verdade).

import { google } from "googleapis";
import { PrismaClient } from "@prisma/client";

const DRY_RUN = process.argv.includes("--dry-run");

function requireEnv(key) {
  const value = process.env[key];
  if (!value) throw new Error(`${key} não configurado`);
  return value;
}

async function readLoginSheet() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: requireEnv("GOOGLE_CLIENT_EMAIL"),
      private_key: requireEnv("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  const sheets = google.sheets({ version: "v4", auth });
  const sheetName = process.env.LOGIN_SHEET_NAME || "Login";
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: requireEnv("GOOGLE_SHEETS_ID"),
    range: `${sheetName}!A1:B`,
  });
  return (response.data.values || []).slice(1);
}

// Linhas duplicadas na planilha: se qualquer uma diz admin, vale admin.
function dedupe(rows) {
  const byEmail = new Map();
  for (const [rawEmail, rawRole] of rows) {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email) continue;
    const role = String(rawRole || "").trim().toLowerCase() === "admin" ? "admin" : "user";
    if (byEmail.get(email) !== "admin") byEmail.set(email, role);
  }
  return byEmail;
}

async function main() {
  const prisma = new PrismaClient();
  const users = dedupe(await readLoginSheet());
  const counts = { created: 0, promoted: 0, unchanged: 0 };

  try {
    for (const [email, role] of users) {
      const existing = await prisma.team_Members.findFirst({
        where: { google_email: { equals: email, mode: "insensitive" } },
      });

      if (!existing) {
        counts.created++;
        console.log(`+ criar    ${email} (${role})`);
        if (!DRY_RUN) {
          await prisma.team_Members.create({
            data: {
              google_email: email,
              role,
              is_active: false,
              editable: { create: {} },
            },
          });
        }
      } else if (role === "admin" && existing.role !== "admin") {
        counts.promoted++;
        console.log(`^ promover ${email} (user -> admin)`);
        if (!DRY_RUN) {
          await prisma.team_Members.update({
            where: { id: existing.id },
            data: { role: "admin" },
          });
        }
      } else {
        counts.unchanged++;
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log(
    `\n${DRY_RUN ? "[DRY RUN] " : ""}${users.size} emails na planilha — ` +
      `${counts.created} criados, ${counts.promoted} promovidos a admin, ` +
      `${counts.unchanged} já estavam corretos.`,
  );
}

main().catch((error) => {
  console.error("Erro na importação:", error.message);
  process.exit(1);
});
