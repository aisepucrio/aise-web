import { prisma } from "./client";

/** Totais do rodapé do site: só contam, sem carregar as listas. */
export async function countSiteItems() {
  const [team, research, publications, tools] = await Promise.all([
    // Mesmo filtro do site: ativo e com perfil (editable) criado.
    prisma.team_Members.count({ where: { is_active: true, editable: { isNot: null } } }),
    prisma.research_Areas.count(),
    prisma.publications.count(),
    prisma.tools.count({ where: { is_active: true } }),
  ]);
  return { team, research, publications, tools };
}
