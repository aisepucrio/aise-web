import { prisma } from "./client";
import type {
  Team_Members,
  Team_Member_Editables,
  Team_Member_Items,
  TeamMemberItemType,
  TeamRole,
} from "@prisma/client";

// Mapeia entre as 3 tabelas normalizadas (Team_Members, Team_Member_Editables,
// Team_Member_Items) e o shape "achatado" que o front-end/editor já consomem
// (o mesmo shape que vinha do Google Sheets).
//
// Decisão de design: google_email (identidade/auth, Team_Members) e
// contact_email (Team_Member_Editables) são gravados com o MESMO valor —
// hoje a app só conhece um campo "email" só, então preservamos isso gravando
// nos dois lugares. Isso resolve o bug histórico de duas pessoas com o mesmo
// email (unique constraint no banco), mantendo o contrato externo idêntico.

export interface LegacyTeamMember {
  name: string;
  position: string;
  is_alumni?: boolean;
  // Só leitura: o editor muda pelo toggle "Ativo", nunca pelo formulário.
  is_active?: boolean;
  university?: string;
  imageUrl: string;
  description: string;
  email: string;
  researchInterests: string[];
  technologies: string[];
  knowledge: string[];
  birthday?: string;
  socialLinks?: {
    lattes?: string;
    personalWebsite?: string;
    linkedin?: string;
    github?: string;
    googleScholar?: string;
    orcid?: string;
  };
}

type MemberWithRelations = Team_Members & {
  editable:
    | (Team_Member_Editables & { items: Team_Member_Items[] })
    | null;
};

/* ----------------------------------- Email ----------------------------------- */

/**
 * Formato único de email no banco: sem espaços nas pontas e minúsculo. Toda
 * leitura e escrita passa por aqui, e o CHECK da migration V2 garante que
 * nada fora desse formato entre por outro caminho.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/* ------------------------------ Datas (DD/MM/YYYY) ----------------------------- */

function parseBirthday(birthday?: string | null): Date | null {
  if (!birthday) return null;
  const match = birthday.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  return new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd)));
}

function formatBirthday(date: Date | null): string {
  if (!date) return "";
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getUTCFullYear()}`;
}

/* --------------------------------- Read mapping --------------------------------- */

function itemsByType(items: Team_Member_Items[], type: TeamMemberItemType): string[] {
  return items
    .filter((i) => i.type === type)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((i) => i.value);
}

function toLegacy(row: MemberWithRelations): LegacyTeamMember {
  const editable = row.editable!;
  return {
    name: row.name ?? "",
    position: editable.position ?? "",
    is_alumni: editable.is_alumni,
    is_active: row.is_active,
    university: editable.university ?? "",
    imageUrl: editable.imageUrl ?? "",
    description: editable.description ?? "",
    email: row.google_email,
    researchInterests: itemsByType(editable.items, "research_interest"),
    technologies: itemsByType(editable.items, "technology"),
    knowledge: itemsByType(editable.items, "knowledge"),
    birthday: formatBirthday(row.birth_date),
    socialLinks: {
      lattes: editable.lattes ?? "",
      personalWebsite: editable.personalWebsite ?? "",
      linkedin: editable.linkedin ?? "",
      github: editable.github ?? "",
      googleScholar: editable.googleScholar ?? "",
      orcid: editable.orcid ?? "",
    },
  };
}

/* --------------------------------- Write mapping --------------------------------- */

function buildEditableData(member: LegacyTeamMember) {
  return {
    position: member.position || null,
    university: member.university || null,
    imageUrl: member.imageUrl || null,
    description: member.description || null,
    contact_email: member.email ? normalizeEmail(member.email) : null,
    lattes: member.socialLinks?.lattes || null,
    personalWebsite: member.socialLinks?.personalWebsite || null,
    linkedin: member.socialLinks?.linkedin || null,
    github: member.socialLinks?.github || null,
    googleScholar: member.socialLinks?.googleScholar || null,
    orcid: member.socialLinks?.orcid || null,
    is_alumni: !!member.is_alumni,
  };
}

function buildItems(member: LegacyTeamMember) {
  const items: { type: TeamMemberItemType; value: string; position: number }[] = [];
  (member.researchInterests || []).forEach((v, i) =>
    items.push({ type: "research_interest", value: v, position: i }),
  );
  (member.technologies || []).forEach((v, i) =>
    items.push({ type: "technology", value: v, position: i }),
  );
  (member.knowledge || []).forEach((v, i) =>
    items.push({ type: "knowledge", value: v, position: i }),
  );
  return items;
}

/* ----------------------------------- Reads ----------------------------------- */

export async function listTeamMembers(
  opts: { onlyActive?: boolean; onlyCompleted?: boolean; email?: string } = {},
): Promise<LegacyTeamMember[]> {
  const rows = await prisma.team_Members.findMany({
    where: {
      ...(opts.email ? { google_email: emailEquals(opts.email) } : {}),
      ...(opts.onlyActive ? { is_active: true } : {}),
      ...(opts.onlyCompleted ? { profile_completed: true } : {}),
    },
    include: { editable: { include: { items: true } } },
    orderBy: { id: "asc" },
  });
  return rows.filter((r): r is MemberWithRelations & { editable: NonNullable<MemberWithRelations["editable"]> } => !!r.editable).map(toLegacy);
}

/** Dados que podem sair do servidor nas páginas públicas e na API do site. */
export async function listPublicTeamMembers(isAdmin: boolean) {
  const members = await listTeamMembers(isAdmin ? { onlyCompleted: true } : { onlyActive: true });
  return members.map(({ birthday: _birthday, ...profile }) => profile);
}

/* --------------------------- Usuários / acesso (WAIS19) --------------------------- */
// Team_Members é a fonte de autorização do editor: ter um registro aqui é o
// que permite logar, e `role` define admin/user (substitui a aba "Login" da
// planilha).

export interface TeamUser {
  email: string;
  name: string;
  role: TeamRole;
  is_active: boolean;
}

/** Usado pela sessão (JWT guarda só o id): email e papel atuais do membro. */
export async function findUserById(id: number) {
  const row = await prisma.team_Members.findUnique({
    where: { id },
    select: {
      id: true, google_email: true, role: true, name: true,
      editable: { select: { imageUrl: true } },
    },
  });
  return row && {
    userId: row.id,
    email: normalizeEmail(row.google_email),
    role: row.role,
    name: row.name?.trim() || undefined,
    profileImageUrl: row.editable?.imageUrl?.trim() || undefined,
  };
}

function emailEquals(email: string) {
  return { equals: normalizeEmail(email), mode: "insensitive" as const };
}

// No Gmail os pontos antes do @ não contam: "joao.silva@gmail.com" e
// "joaosilva@gmail.com" são a mesma conta (o Google não deixa criar as duas).
// Já o login do Google informa o email do jeito que a conta foi criada, então
// um email cadastrado com outra pontuação (ex.: vindo da planilha) não bateria.
// Só vale para Gmail: em outros domínios (ex.: da PUC) o ponto faz diferença.
const GMAIL_DOMAINS = ["gmail.com", "googlemail.com"];

/** Forma "sem pontos" de um email Gmail, para comparar; null se não for Gmail. */
function gmailKey(email: string): string | null {
  const [local, domain] = email.trim().toLowerCase().split("@");
  if (!local || !domain || !GMAIL_DOMAINS.includes(domain)) return null;
  return `${local.replace(/\./g, "")}@gmail.com`;
}

/**
 * Acha o membro pelo email: primeiro exato (sem diferenciar maiúsculas); se
 * não achar e for Gmail, ignorando os pontos. Se a busca sem pontos achar mais
 * de um, não escolhe nenhum (ambíguo).
 */
async function findMemberByEmail(
  email: string,
): Promise<{ id: number; google_email: string } | null> {
  const exact = await prisma.team_Members.findFirst({
    where: { google_email: emailEquals(email) },
    select: { id: true, google_email: true },
  });
  if (exact) return exact;

  const key = gmailKey(email);
  if (!key) return null;
  const candidates = await prisma.team_Members.findMany({
    where: {
      OR: GMAIL_DOMAINS.map((d) => ({
        google_email: { endsWith: `@${d}`, mode: "insensitive" as const },
      })),
    },
    select: { id: true, google_email: true },
  });
  const matches = candidates.filter((c) => gmailKey(c.google_email) === key);
  return matches.length === 1 ? matches[0] : null;
}

/** Papel de acesso ao editor + nome e foto do perfil, ou null se o email não está cadastrado. */
export async function findUserByEmail(email: string) {
  const member = await findMemberByEmail(email);
  return member && findUserById(member.id);
}

/**
 * Chamado no login, com o email que o Google confirmou: se o cadastro está
 * com outra pontuação de Gmail, corrige para a forma do Google. Assim só os
 * emails escritos diferente da conta mudam, e só quando o dono loga.
 */
export async function syncLoginEmail(googleEmail: string): Promise<void> {
  const email = googleEmail.trim().toLowerCase();
  const member = await findMemberByEmail(email);
  if (!member || member.google_email === email) return;

  const oldEmail = member.google_email;
  await prisma.$transaction([
    prisma.team_Members.update({
      where: { id: member.id },
      data: { google_email: email },
    }),
    // O email de contato é gravado igual ao de login (ver topo do arquivo).
    prisma.team_Member_Editables.updateMany({
      where: { team_member_id: member.id, contact_email: emailEquals(oldEmail) },
      data: { contact_email: email },
    }),
  ]);
  console.info(`Email de login do membro ${member.id} corrigido para a forma do Google`);
}

export async function listUsers(): Promise<TeamUser[]> {
  const rows = await prisma.team_Members.findMany({
    select: { google_email: true, name: true, role: true, is_active: true },
    orderBy: { id: "asc" },
  });
  return rows.map((r) => ({
    email: r.google_email,
    name: r.name ?? "",
    role: r.role,
    is_active: r.is_active,
  }));
}

/**
 * Cria um usuário só com o email (papel `user` por padrão). O perfil fica
 * vazio e inativo (fora do site público) até o próprio membro logar e
 * completá-lo — upsertTeamMember reativa no primeiro salvamento.
 * Retorna false se o email já está cadastrado.
 */
export async function createUser(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  // Também conta como "já existe" o mesmo Gmail com outra pontuação.
  if (await findMemberByEmail(normalized)) return false;

  await prisma.team_Members.create({
    data: {
      google_email: normalized,
      is_active: false,
      editable: { create: {} },
    },
  });
  return true;
}

/** Retorna false se o email não está cadastrado. */
export async function setUserRole(email: string, role: TeamRole): Promise<boolean> {
  const result = await prisma.team_Members.updateMany({
    where: { google_email: emailEquals(email) },
    data: { role },
  });
  return result.count > 0;
}

/**
 * Mostra ou esconde o membro do site público, sem mexer no acesso ao editor.
 * Retorna "not_found" se o email não está cadastrado e "empty_profile" ao
 * tentar ativar quem ainda não preencheu o perfil (sairia um card vazio no site).
 */
export async function setUserActive(
  email: string,
  isActive: boolean,
): Promise<"ok" | "not_found" | "empty_profile"> {
  const existing = await prisma.team_Members.findFirst({
    where: { google_email: emailEquals(email) },
    select: { id: true, name: true },
  });
  if (!existing) return "not_found";
  if (isActive && !existing.name) return "empty_profile";

  await prisma.team_Members.update({
    where: { id: existing.id },
    data: { is_active: isActive },
  });
  return "ok";
}

/**
 * Exclui o usuário de vez: acesso ao editor e perfil. Perfil (editable),
 * itens e vínculos com researches/tools saem junto pelo ON DELETE CASCADE.
 * Retorna false se o email não está cadastrado.
 */
export async function deleteUser(email: string): Promise<boolean> {
  const result = await prisma.team_Members.deleteMany({
    where: { google_email: emailEquals(email) },
  });
  return result.count > 0;
}

/* -------------------------- Create/update (editor CRUD) -------------------------- */

/** Espelha updateTeamMember(member, isNew, originalEmail) do fluxo antigo. */
export async function upsertTeamMember(
  member: LegacyTeamMember,
  isNew: boolean,
  originalEmail: string = member.email,
): Promise<void> {
  const email = normalizeEmail(member.email);
  const editableData = buildEditableData(member);
  const items = buildItems(member);
  const birth_date = parseBirthday(member.birthday);

  if (isNew) {
    const existing = await findMemberByEmail(member.email);
    if (existing) {
      throw new Error("Já existe um membro cadastrado com este email");
    }

    await prisma.team_Members.create({
      data: {
        google_email: email,
        name: member.name || null,
        birth_date,
        profile_completed: true,
        editable: { create: { ...editableData, items: { create: items } } },
      },
    });
    return;
  }

  const existing = await prisma.team_Members.findFirst({
    where: { google_email: emailEquals(originalEmail) },
  });
  if (!existing) {
    throw new Error("Membro não encontrado para atualização");
  }
  const sameEmail = await findMemberByEmail(member.email);
  if (sameEmail && sameEmail.id !== existing.id) {
    throw new Error("Já existe um membro cadastrado com este email");
  }

  await prisma.$transaction(async (tx) => {
    await tx.team_Members.update({
      where: { id: existing.id },
      // Só ativa no primeiro preenchimento do perfil. Depois disso quem
      // decide é o toggle "Ativo" do admin, então salvar não pode reativar.
      data: {
        google_email: email,
        name: member.name || null,
        birth_date,
        ...(existing.profile_completed
          ? {}
          : { is_active: true, profile_completed: true }),
      },
    });

    const editable = await tx.team_Member_Editables.upsert({
      where: { team_member_id: existing.id },
      update: editableData,
      create: { team_member_id: existing.id, ...editableData },
    });

    await tx.team_Member_Items.deleteMany({
      where: { team_member_editable_id: editable.id },
    });
    if (items.length) {
      await tx.team_Member_Items.createMany({
        data: items.map((it) => ({ ...it, team_member_editable_id: editable.id })),
      });
    }
  });
}
