export interface TeamMemberData {
  name: string;
  position: string;
  is_alumni?: boolean;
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

export interface Publication {
  id?: number;
  title: string;
  link: string;
  authors_list: string;
  publication_place: string;
  citation_number: number;
  year: string;
  awards: string;
}

export interface ResearchData {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  highlightImageUrl: string;
  duration: string;
  projects?: Array<{
    id?: number;
    name: string;
    imageUrl: string;
    description: string;
  }>;
  team_relationships?: Array<{ name: string }>;
  publication_relationships?: string[];
  tools_relationships?: string[];
}

export interface ToolData {
  id: string;
  name: string;
  tagline: string;
  description: string;
  longDescription?: string;
  category: string;
  highlightImageUrl: string;
  galleryImagesUrl?: string[];
  duration: string;
  objectives?: string[];
  features?: string[];
  techStack?: string[];
  team_relationships?: Array<{ name: string; roles: string[] }>;
  publication_relationships?: string[];
  links: {
    webapp: string;
    github: string;
    api: string;
    docs: string;
  };
}
