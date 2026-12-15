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
  if (isBlank(value)) errors.push(`✖ ${label}: Required`);
};

const requireEmail = (errors: string[], value?: string | null) => {
  if (isBlank(value) || !EMAIL_REGEX.test(value!)) {
    errors.push("✖ Email: A valid email is required");
    return;
  }
  if (value === "example@mail.com") {
    errors.push(
      "✖ Email: The example email can't be used. Use your real email"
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
    errors.push(`✖ ${label}: Required`);
    return;
  }
  if (!allowed.includes(value as T)) {
    errors.push(
      `✖ ${label}: Must be one of: "${allowed.join(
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
    errors.push(`✖ ${label}: Required`);
    return;
  }

  const len = value!.trim().length;
  if (len < min) {
    errors.push(
      `✖ ${label}: Too short (${len} characters). Minimum: ${min}`
    );
  } else if (len > max) {
    errors.push(
      `✖ ${label}: Too long (${len} characters). Maximum: ${max}`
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
    errors.push(`✖ ${label}: Required`);
    return;
  }

  const len = value!.length;
  if (len < min) {
    errors.push(`✖ ${label}: Too short (${len} characters). Minimum: ${min}`);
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
 * Validates that a link contains a specific keyword.
 * Link fields are optional - if empty/null/undefined, no validation is performed.
 */
const validateLinkWithKeyword = (
  errors: string[],
  label: string,
  value: unknown,
  keyword: string
) => {
  if (value === undefined || value === null) return;

  const str = String(value);
  if (isBlank(str)) return; // empty is valid (means the link is not provided)

  if (!str.toLowerCase().includes(keyword.toLowerCase())) {
    errors.push(`✖ ${label}: The link must contain "${keyword}"`);
  }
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
        `✖ ${fieldLabel}: The ${fieldLabel} of ${itemType} can't be changed. It must be "${originalValue}"`,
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
    data.email ?? "",
    routeEmail,
    "Email",
    "an existing profile"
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
    "an existing research"
  );
}

// Validates that the ID of a tool has not been changed
export function validateToolIdUnchanged(
  data: ToolData,
  originalId: string
): ValidationResult {
  return validateImmutableField(data.id, originalId, "ID", "an existing tool");
}

export function validateResearchBeforeUpdate(
  research: ResearchData
): ValidationResult {
  const errors: string[] = [];

  requireText(errors, "ID", research?.id);
  requireText(errors, "Name", research?.name);

  if (!errors.length && isReservedId("RESEARCH", research?.id)) {
    errors.push("✖ Reserved ID. Use a unique ID for the research.");
  }

  return result(errors);
}

export function validateToolBeforeUpdate(tool: ToolData): ValidationResult {
  const errors: string[] = [];

  requireText(errors, "ID", tool?.id);
  requireText(errors, "Name", tool?.name);

  if (!errors.length && isReservedId("TOOL", tool?.id)) {
    errors.push("✖ Reserved ID. Use a unique ID for the tool.");
  }

  return result(errors);
}

export function validateMemberBeforeUpdate(
  member: TeamMemberData
): ValidationResult {
  const errors: string[] = [];

  // keep it consistent with the main email rule
  requireEmail(errors, member?.email);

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

  requireText(errors, "Name", member.name);
  requireEmail(errors, member.email);

  requireEnum(errors, "Position", member.position, VALID_POSITIONS);
  if (
    member.is_alumni !== undefined &&
    typeof member.is_alumni !== "boolean"
  ) {
    errors.push("✖ Alumni: Must be true or false");
  }

  if (isBlank(member.imageUrl)) {
    errors.push("✖ Photo: Required");
  } else if (!validateImgboxUrl(member.imageUrl)) {
    errors.push(
      "✖ Photo: Invalid image. Upload a JPG, JPEG or PNG"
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
    `✖ Research Interests: Add at least ${limits.RESEARCH_INTERESTS_MIN}`,
    (count) =>
      `✖ Research Interests: Minimum ${limits.RESEARCH_INTERESTS_MIN} (you have ${count})`,
    (count) =>
      `✖ Research Interests: Maximum ${limits.RESEARCH_INTERESTS_MAX} (you have ${count})`
  );

  validateCountRange(
    errors,
    member.technologies,
    limits.TECHNOLOGIES_MIN,
    limits.TECHNOLOGIES_MAX,
    `✖ Technologies: Add at least ${limits.TECHNOLOGIES_MIN}`,
    (count) =>
      `✖ Technologies: Minimum ${limits.TECHNOLOGIES_MIN} (you have ${count})`,
    (count) =>
      `✖ Technologies: Maximum ${limits.TECHNOLOGIES_MAX} (you have ${count})`
  );

  const knowledgeCount = member.knowledge?.length ?? 0;
  if (knowledgeCount === 0) {
    errors.push(
      `✖ Knowledge: Add at least ${limits.KNOWLEDGE_MIN}`
    );
  } else if (knowledgeCount > limits.KNOWLEDGE_MAX) {
    errors.push(
      `✖ Knowledge: Maximum ${limits.KNOWLEDGE_MAX} (you have ${knowledgeCount})`
    );
  }

  const social = member.socialLinks || {};
  validateLinkWithKeyword(errors, "Lattes", social.lattes, "lattes");
  validateLinkWithKeyword(errors, "LinkedIn", social.linkedin, "linkedin");
  validateLinkWithKeyword(errors, "GitHub", social.github, "github");
  validateLinkWithKeyword(
    errors,
    "Google Scholar",
    social.googleScholar,
    "scholar"
  );
  validateLinkWithKeyword(errors, "ORCID", social.orcid, "orcid");

  // Validate birthday format if provided
  if (member.birthday && !isBlank(member.birthday)) {
    if (!validateBirthday(member.birthday)) {
      errors.push(
        "✖ Date of birth: Invalid format. Use DD/MM/YYYY (e.g. 15/01/1990)"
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
    errors.push("✖ Tagline: Required");
  } else if (tool.tagline.length < limits.TAGLINE_MIN) {
    errors.push(
      `✖ Tagline: Too short (${tool.tagline.length} characters). Minimum: ${limits.TAGLINE_MIN}`
    );
  } else if (tool.tagline.length > limits.TAGLINE_MAX) {
    errors.push(
      `✖ Tagline: Too long (${tool.tagline.length} characters). Maximum: ${limits.TAGLINE_MAX}`
    );
  }

  if (isBlank(tool.description)) {
    errors.push("✖ Description: Required");
  } else if (tool.description.length < limits.DESCRIPTION_MIN) {
    errors.push(
      `✖ Description: Too short (${tool.description.length} characters). Minimum: ${limits.DESCRIPTION_MIN}`
    );
  }

  requireText(errors, "Category", tool.category);

  if (isBlank(tool.highlightImageUrl)) {
    errors.push("✖ Highlight Image URL: Required");
  } else if (!validateImgboxUrl(tool.highlightImageUrl)) {
    errors.push("✖ Highlight Image URL: Invalid URL");
  }

  if (isBlank(tool.duration)) {
    errors.push("✖ Duration: Required");
  } else if (!validateDuration(tool.duration)) {
    errors.push(
      "✖ Duration: Invalid format. Use 'Jan 2025 – present' or 'Jan 2024 – Dec 2024'"
    );
  }

  const links = tool.links || {};
  validateLinkWithKeyword(errors, "Github Link", links.github, "github");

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
    errors.push("✖ Duration: Required");
  } else if (!validateDuration(research.duration)) {
    errors.push(
      "✖ Duration: Invalid format. Use 'Jan 2025 – present' or 'Jan 2024 – Dec 2024'"
    );
  }

  return result(errors);
}
