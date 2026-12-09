import { TeamMemberData, ToolData, ResearchData } from "./types";

/* ------------------------------ Validation data ----------------------------- */

export const VALID_POSITIONS = [
  "Laboratory Head",
  "Postdoctoral Researcher",
  "PhD Student",
  "MSc Student",
  "BSc Student",
  "Collaborator",
] as const;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const IMAGE_EXTENSION_REGEX = /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i;
export const DURATION_REGEX =
  /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\s*[–-]\s*(present|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4})$/i;
export const BIRTHDAY_REGEX =
  /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(\d{4})$/;

export const RESERVED_IDS = {
  RESEARCH: ["new-research", "example-research"],
  TOOL: ["new-tool", "example-tool"],
} as const;

export const VALIDATION_LIMITS = {
  MEMBER: {
    DESCRIPTION_MIN: 50,
    DESCRIPTION_MAX: 750,
    RESEARCH_INTERESTS_MIN: 2,
    RESEARCH_INTERESTS_MAX: 10,
    TECHNOLOGIES_MIN: 3,
    TECHNOLOGIES_MAX: 15,
    KNOWLEDGE_MIN: 1,
    KNOWLEDGE_MAX: 8,
  },
  TOOL: {
    TAGLINE_MIN: 20,
    TAGLINE_MAX: 150,
    DESCRIPTION_MIN: 50,
  },
  RESEARCH: {
    SHORT_DESCRIPTION_MIN: 50,
    LONG_DESCRIPTION_MIN: 100,
  },
} as const;

/* ---------------------------------- Shared --------------------------------- */

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const isBlank = (value?: string | null) => !value || value.trim() === "";

const result = (errors: string[]): ValidationResult => ({
  valid: errors.length === 0,
  errors,
});

const requireText = (
  errors: string[],
  label: string,
  value?: string | null
) => {
  if (isBlank(value)) errors.push(`✖ ${label}: Campo obrigatório`);
};

const requireEmail = (errors: string[], value?: string | null) => {
  if (isBlank(value) || !EMAIL_REGEX.test(value!)) {
    errors.push("✖ Email: Email válido é obrigatório");
    return;
  }
  if (value === "example@mail.com") {
    errors.push(
      "✖ Email: Não é possível usar o email de exemplo. Use seu email real"
    );
  }
};

const requireEnum = <T extends string>(
  errors: string[],
  label: string,
  value: string | undefined | null,
  allowed: readonly T[]
) => {
  if (isBlank(value)) {
    errors.push(`✖ ${label}: Campo obrigatório`);
    return;
  }
  if (!allowed.includes(value as T)) {
    errors.push(
      `✖ ${label}: Deve ser exatamente uma das opções: "${allowed.join(
        '", "'
      )}"`
    );
  }
};

const requireLengthRange = (
  errors: string[],
  label: string,
  value: string | undefined | null,
  min: number,
  max: number
) => {
  if (isBlank(value)) {
    errors.push(`✖ ${label}: Campo obrigatório`);
    return;
  }

  const len = value!.trim().length;
  if (len < min) {
    errors.push(
      `✖ ${label}: Muito curta (${len} caracteres). Mínimo: ${min} caracteres`
    );
  } else if (len > max) {
    errors.push(
      `✖ ${label}: Muito longa (${len} caracteres). Máximo: ${max} caracteres`
    );
  }
};

const requireMinLength = (
  errors: string[],
  label: string,
  value: string | undefined | null,
  min: number
) => {
  if (isBlank(value)) {
    errors.push(`✖ ${label}: Campo obrigatório`);
    return;
  }

  const len = value!.length;
  if (len < min) {
    errors.push(`✖ ${label}: Muito curta (${len} caracteres). Mínimo: ${min}`);
  }
};

const validateCountRange = (
  errors: string[],
  items: unknown[] | undefined | null,
  min: number,
  max: number,
  emptyMessage: string,
  tooFewMessage: (count: number) => string,
  tooManyMessage: (count: number) => string
) => {
  const count = items?.length ?? 0;

  if (count === 0) {
    errors.push(emptyMessage);
    return;
  }
  if (count < min) errors.push(tooFewMessage(count));
  else if (count > max) errors.push(tooManyMessage(count));
};

const isReservedId = (
  kind: keyof typeof RESERVED_IDS,
  id: string | undefined | null
) => !!id && (RESERVED_IDS[kind] as readonly string[]).includes(id);

export function validateEmail(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

export function validateUrl(url: string): boolean {
  if (isBlank(url)) return true; // optional

  const raw = url.trim();

  try {
    new URL(raw);
    return true;
  } catch {
    // allow URLs without protocol (e.g. "example.com")
    try {
      new URL(`https://${raw}`);
      return true;
    } catch {
      return false;
    }
  }
}

export function validateImgboxUrl(url: string): boolean {
  if (isBlank(url)) return false;

  return (
    IMAGE_EXTENSION_REGEX.test(url) ||
    url.includes("imgbox.com") ||
    url.startsWith("/images/")
  );
}

export function validateDuration(duration: string): boolean {
  return DURATION_REGEX.test(duration);
}

export function validateBirthday(birthday: string): boolean {
  if (isBlank(birthday)) return true; // optional field

  if (!BIRTHDAY_REGEX.test(birthday)) return false;

  // Validate it's a valid date
  const [day, month, year] = birthday.split("/").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/**
 * Lê o link como URL http(s); sem protocolo vale como https (ex.: "github.com/x").
 * Qualquer outro protocolo (javascript:, data:...) devolve null.
 */
function toHttpUrl(value: string): URL | null {
  const raw = value.trim();
  const hasProtocol = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  try {
    const url = new URL(hasProtocol ? raw : `https://${raw}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

// Aceita o domínio, subdomínios (www.) e sufixo de país (scholar.google.com.br).
function hostMatches(host: string, domain: string): boolean {
  const withoutCountry = host.replace(/\.[a-z]{2}$/, "");
  return [host, withoutCountry].some(
    (candidate) => candidate === domain || candidate.endsWith(`.${domain}`)
  );
}

/**
 * Link opcional: se preenchido, tem que ser http(s) e, quando informado,
 * do domínio esperado. Evita link de phishing ou javascript: no site.
 */
const validateLink = (
  errors: string[],
  label: string,
  value: unknown,
  domain?: string
) => {
  if (value === undefined || value === null) return;

  const str = String(value);
  if (isBlank(str)) return; // vazio = link não informado

  const url = toHttpUrl(str);
  if (!url) {
    errors.push(`✖ ${label}: Use um link http ou https`);
    return;
  }
  if (domain && !hostMatches(url.hostname.toLowerCase(), domain)) {
    errors.push(`✖ ${label}: O link deve ser do ${domain}`);
  }
};

const validateMemberLinks = (
  errors: string[],
  social: TeamMemberData["socialLinks"] = {}
) => {
  validateLink(errors, "Lattes", social.lattes, "lattes.cnpq.br");
  validateLink(errors, "Linkedin", social.linkedin, "linkedin.com");
  validateLink(errors, "Github", social.github, "github.com");
  validateLink(errors, "GoogleScholar", social.googleScholar, "scholar.google.com");
  validateLink(errors, "Orcid", social.orcid, "orcid.org");
  validateLink(errors, "Site pessoal", social.personalWebsite);
};

const validateToolLinks = (
  errors: string[],
  links: Partial<ToolData["links"]> = {}
) => {
  validateLink(errors, "Github Link", links.github, "github.com");
  validateLink(errors, "Webapp Link", links.webapp);
  validateLink(errors, "API Link", links.api);
  validateLink(errors, "Docs Link", links.docs);
};

/* ----------------------------- Before update/create ------------------------- */

// Validates that a field meant to be immutable has not been changed
const validateImmutableField = (
  currentValue: string,
  originalValue: string,
  fieldLabel: string,
  itemType: string
): ValidationResult => {
  if (currentValue.toLowerCase() !== originalValue.toLowerCase()) {
    return {
      valid: false,
      errors: [
        `✖ ${fieldLabel}: Não é possível alterar o ${fieldLabel.toLowerCase()} de ${itemType}. O valor deve ser "${originalValue}"`,
      ],
    };
  }
  return { valid: true, errors: [] };
};

// Validates that the email of a team member has not been changed
export function validateMemberEmailUnchanged(
  data: TeamMemberData,
  originalEmail: string
): ValidationResult {
  const routeEmail = decodeURIComponent(originalEmail);
  return validateImmutableField(
    data.email,
    routeEmail,
    "Email",
    "um perfil existente"
  );
}

// Validates that the ID of a research has not been changed
export function validateResearchIdUnchanged(
  data: ResearchData,
  originalId: string
): ValidationResult {
  return validateImmutableField(
    data.id,
    originalId,
    "ID",
    "uma research existente"
  );
}

// Validates that the ID of a tool has not been changed
export function validateToolIdUnchanged(
  data: ToolData,
  originalId: string
): ValidationResult {
  return validateImmutableField(data.id, originalId, "ID", "um tool existente");
}

export function validateResearchBeforeUpdate(
  research: ResearchData
): ValidationResult {
  const errors: string[] = [];

  requireText(errors, "Campos obrigatórios: id", research?.id);
  requireText(errors, "Campos obrigatórios: name", research?.name);

  if (!errors.length && isReservedId("RESEARCH", research?.id)) {
    errors.push("✖ ID reservado. Use um ID único para a research.");
  }

  return result(errors);
}

export function validateToolBeforeUpdate(tool: ToolData): ValidationResult {
  const errors: string[] = [];

  requireText(errors, "Campos obrigatórios: id", tool?.id);
  requireText(errors, "Campos obrigatórios: name", tool?.name);

  if (!errors.length && isReservedId("TOOL", tool?.id)) {
    errors.push("✖ ID reservado. Use um ID único para o tool.");
  }

  validateToolLinks(errors, tool?.links);

  return result(errors);
}

export function validateMemberBeforeUpdate(
  member: TeamMemberData
): ValidationResult {
  const errors: string[] = [];

  // keep it consistent with the main email rule
  requireEmail(errors, member?.email);
  validateMemberLinks(errors, member?.socialLinks);

  return result(errors);
}

export function validateNewUser(data: {
  email?: string | null;
}): ValidationResult {
  const errors: string[] = [];

  requireEmail(errors, data?.email);

  return result(errors);
}

/* ----------------------------------- Teams --------------------------------- */

export function validateMemberData(member: TeamMemberData): ValidationResult {
  const errors: string[] = [];
  const limits = VALIDATION_LIMITS.MEMBER;

  requireText(errors, "Nome", member.name);
  requireEmail(errors, member.email);

  requireEnum(errors, "Position", member.position, VALID_POSITIONS);
  if (
    member.is_alumni !== undefined &&
    typeof member.is_alumni !== "boolean"
  ) {
    errors.push("✖ is_alumni: Deve ser booleano (true ou false)");
  }

  if (isBlank(member.imageUrl)) {
    errors.push("✖ Image URL: Campo obrigatório");
  } else if (!validateImgboxUrl(member.imageUrl)) {
    errors.push(
      "✖ Image URL: URL inválida. Use uma URL do imgbox.com ou uma URL de imagem válida"
    );
  }

  requireLengthRange(
    errors,
    "Description",
    member.description,
    limits.DESCRIPTION_MIN,
    limits.DESCRIPTION_MAX
  );

  validateCountRange(
    errors,
    member.researchInterests,
    limits.RESEARCH_INTERESTS_MIN,
    limits.RESEARCH_INTERESTS_MAX,
    `✖ Research Interests: Pelo menos ${limits.RESEARCH_INTERESTS_MIN} interesses são obrigatórios`,
    (count) =>
      `✖ Research Interests: Mínimo ${limits.RESEARCH_INTERESTS_MIN} interesses (você tem ${count})`,
    (count) =>
      `✖ Research Interests: Máximo ${limits.RESEARCH_INTERESTS_MAX} interesses (você tem ${count})`
  );

  validateCountRange(
    errors,
    member.technologies,
    limits.TECHNOLOGIES_MIN,
    limits.TECHNOLOGIES_MAX,
    `✖ Technologies: Pelo menos ${limits.TECHNOLOGIES_MIN} tecnologias são obrigatórias`,
    (count) =>
      `✖ Technologies: Mínimo ${limits.TECHNOLOGIES_MIN} tecnologias (você tem ${count})`,
    (count) =>
      `✖ Technologies: Máximo ${limits.TECHNOLOGIES_MAX} tecnologias (você tem ${count})`
  );

  const knowledgeCount = member.knowledge?.length ?? 0;
  if (knowledgeCount === 0) {
    errors.push(
      `✖ knowledge: Pelo menos ${limits.KNOWLEDGE_MIN} área de conhecimento é obrigatória`
    );
  } else if (knowledgeCount > limits.KNOWLEDGE_MAX) {
    errors.push(
      `✖ knowledge: Máximo ${limits.KNOWLEDGE_MAX} áreas (você tem ${knowledgeCount})`
    );
  }

  validateMemberLinks(errors, member.socialLinks);

  // Validate birthday format if provided
  if (member.birthday && !isBlank(member.birthday)) {
    if (!validateBirthday(member.birthday)) {
      errors.push(
        "✖ Birthday: Formato inválido. Use o formato DD/MM/YYYY (ex: 15/01/1990)"
      );
    }
  }

  return result(errors);
}

/* ----------------------------------- Tools --------------------------------- */

export function validateToolData(tool: ToolData): ValidationResult {
  const errors: string[] = [];
  const limits = VALIDATION_LIMITS.TOOL;

  requireText(errors, "ID", tool.id);
  requireText(errors, "Name", tool.name);

  if (isBlank(tool.tagline)) {
    errors.push("✖ Tagline: Campo obrigatório");
  } else if (tool.tagline.length < limits.TAGLINE_MIN) {
    errors.push(
      `✖ Tagline: Muito curta (${tool.tagline.length} caracteres). Mínimo: ${limits.TAGLINE_MIN}`
    );
  } else if (tool.tagline.length > limits.TAGLINE_MAX) {
    errors.push(
      `✖ Tagline: Muito longa (${tool.tagline.length} caracteres). Máximo: ${limits.TAGLINE_MAX}`
    );
  }

  if (isBlank(tool.description)) {
    errors.push("✖ Description: Campo obrigatório");
  } else if (tool.description.length < limits.DESCRIPTION_MIN) {
    errors.push(
      `✖ Description: Muito curta (${tool.description.length} caracteres). Mínimo: ${limits.DESCRIPTION_MIN}`
    );
  }

  requireText(errors, "Category", tool.category);

  if (isBlank(tool.highlightImageUrl)) {
    errors.push("✖ Highlight Image URL: Campo obrigatório");
  } else if (!validateImgboxUrl(tool.highlightImageUrl)) {
    errors.push("✖ Highlight Image URL: URL inválida");
  }

  if (isBlank(tool.duration)) {
    errors.push("✖ Duration: Campo obrigatório");
  } else if (!validateDuration(tool.duration)) {
    errors.push(
      "✖ Duration: Formato inválido. Use 'Jan 2025 – present' ou 'Jan 2024 – Dec 2024'"
    );
  }

  validateToolLinks(errors, tool.links);

  return result(errors);
}

/* -------------------------------- Researches ------------------------------- */

export function validateResearchData(research: ResearchData): ValidationResult {
  const errors: string[] = [];
  const limits = VALIDATION_LIMITS.RESEARCH;

  requireText(errors, "ID", research.id);
  requireText(errors, "Name", research.name);

  requireMinLength(
    errors,
    "Short Description",
    research.shortDescription,
    limits.SHORT_DESCRIPTION_MIN
  );

  requireMinLength(
    errors,
    "Long Description",
    research.longDescription,
    limits.LONG_DESCRIPTION_MIN
  );

  requireText(errors, "Highlight Image URL", research.highlightImageUrl);

  if (isBlank(research.duration)) {
    errors.push("✖ Duration: Campo obrigatório");
  } else if (!validateDuration(research.duration)) {
    errors.push(
      "✖ Duration: Formato inválido. Use 'Jan 2025 – present' ou 'Jan 2024 – Dec 2024'"
    );
  }

  return result(errors);
}
