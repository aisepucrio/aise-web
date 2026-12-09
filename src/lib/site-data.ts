// Leituras do site público, feitas no servidor (Server Components) direto no
// banco, em vez de cada página buscar /api/* pelo navegador.
// `cache` do React deduplica dentro de uma mesma renderização: a página e o
// rodapé pedem a equipe, mas o banco é consultado uma vez só.

import "server-only";
import { cache } from "react";
import {
  listPublications,
  listResearches,
  listTeamMembers,
  listTools,
} from "@shared/db";
import { getSessionFromCookies } from "@/lib/auth-server";
import { signContentImages } from "@/lib/sign-content-images";

/** Membros ativos; admin também vê os inativos, que o site marca como tal. */
export const getSiteTeam = cache(async () => {
  const session = await getSessionFromCookies();
  const team = await listTeamMembers(
    session?.role === "admin" ? { onlyCompleted: true } : { onlyActive: true },
  );
  return signContentImages(team);
});

export const getSiteTools = cache(async () =>
  signContentImages(await listTools({ onlyActive: true })),
);

export const getSiteResearches = cache(async () =>
  signContentImages(await listResearches()),
);

export const getSitePublications = cache(() => listPublications());

type TeamMember = Awaited<ReturnType<typeof getSiteTeam>>[number];
type Publication = Awaited<ReturnType<typeof getSitePublications>>[number];

/** Cards dos membros vinculados (por nome) a uma tool ou research, com o papel de cada um. */
export function linkedTeamMembers(
  team: TeamMember[],
  links: Array<{ name: string; roles?: string[] }> = [],
) {
  const rolesByName = new Map(links.map((link) => [link.name, link.roles ?? []]));
  return team
    .filter((member) => rolesByName.has(member.name))
    .map((member) => ({
      name: member.name,
      position: member.position,
      imageUrl: member.imageUrl,
      description: member.description,
      roles: rolesByName.get(member.name),
    }));
}

/** Publicações vinculadas (por título) a uma tool ou research. */
export function linkedPublications(
  publications: Publication[],
  titles: string[] = [],
) {
  const wanted = new Set(titles);
  return publications.filter((publication) => wanted.has(publication.title));
}

function capitalize(text: string): string {
  return text
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Junta os itens de todos os membros sem repetir (ignorando maiúsculas) e embaralha.
function uniqueBadges(lists: Array<string[] | undefined>): string[] {
  const unique = new Set(lists.flatMap((list) => list ?? []).map((item) => item.toLowerCase().trim()));
  return shuffle([...unique].map(capitalize));
}

/** Badges do letreiro da home, derivados do que os membros ativos preenchem. */
export function teamBadges(team: TeamMember[]) {
  const active = team.filter((member) => member.is_active !== false);
  return {
    researchInterests: uniqueBadges(active.map((member) => member.researchInterests)),
    technologies: uniqueBadges(active.map((member) => member.technologies)),
    knowledge: uniqueBadges(active.map((member) => member.knowledge)),
  };
}
