-- Marca quem já preencheu o perfil, para a ativação automática do primeiro
-- save não ser repetida depois que o admin desativa o membro.
ALTER TABLE "Team_Members" ADD COLUMN "profile_completed" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Team_Members" SET "profile_completed" = true WHERE "name" IS NOT NULL;
