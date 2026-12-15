-- Emails sempre sem espaços nas pontas e em minúsculas (normalizeEmail em
-- packages/db/src/team.ts). Se dois registros só diferirem por maiúsculas, o
-- UPDATE falha no unique de google_email: junte os dois à mão e rode de novo.
UPDATE "Team_Members" SET "google_email" = lower(btrim("google_email"));
UPDATE "Team_Member_Editables" SET "contact_email" = lower(btrim("contact_email"))
WHERE "contact_email" IS NOT NULL;

-- Garante no banco que nenhum caminho (script, SQL manual, rota nova) grave
-- email fora do formato. O Prisma não modela CHECK, mas também não remove.
ALTER TABLE "Team_Members"
  ADD CONSTRAINT "Team_Members_google_email_normalized"
  CHECK ("google_email" = lower(btrim("google_email")));
