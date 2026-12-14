import { prisma } from "./client";
import type { Publications as PublicationRow } from "@prisma/client";

// Mapeia entre a tabela normalizada (Postgres) e o shape "achatado" que o
// front-end e o editor já consomem (o mesmo shape que vinha do Google Sheets).
// citation_number/year nunca eram null no Sheets (defaultavam pra 0/""),
// então preservamos esse comportamento aqui pra não mudar nada rio abaixo.

export interface LegacyPublication {
  id?: number;
  title: string;
  link: string;
  authors_list: string;
  publication_place: string;
  citation_number: number;
  year: string;
  awards: string;
  acronym?: string;
}

function toLegacy(row: PublicationRow): LegacyPublication {
  return {
    id: row.id,
    title: row.title,
    link: row.link ?? "",
    authors_list: row.authors_list ?? "",
    publication_place: row.publication_place ?? "",
    citation_number: row.citation_number ?? 0,
    year: row.year != null ? String(row.year) : "",
    awards: row.awards ?? "",
    acronym: row.acronym ?? "",
  };
}

function toDbCreateInput(pub: Partial<LegacyPublication>) {
  const parsedYear = pub.year ? parseInt(pub.year, 10) : NaN;
  const parsedCitations =
    typeof pub.citation_number === "number"
      ? pub.citation_number
      : parseInt(String(pub.citation_number ?? ""), 10);

  return {
    title: pub.title ?? "",
    link: pub.link || null,
    authors_list: pub.authors_list || null,
    publication_place: pub.publication_place || null,
    citation_number: Number.isNaN(parsedCitations) ? null : parsedCitations,
    year: Number.isNaN(parsedYear) ? null : parsedYear,
    awards: pub.awards || null,
    acronym: pub.acronym || null,
  };
}

export async function listPublications(): Promise<LegacyPublication[]> {
  const rows = await prisma.publications.findMany({ orderBy: { id: "asc" } });
  return rows.map(toLegacy);
}

/** Insere as publicações informadas, mantendo as que já existem (== "append" do Sheets). */
export async function appendPublications(
  items: Partial<LegacyPublication>[],
): Promise<void> {
  if (!items.length) return;
  await prisma.publications.createMany({ data: items.map(toDbCreateInput) });
}

const titleKey = (title: string) => title.trim().toLowerCase();

/** Retém apenas links que identificam uma única publicação na lista. */
function uniqueLinks<T extends { link?: string | null }>(rows: T[]) {
  const links = new Map<string, T | null>();
  for (const row of rows) {
    if (row.link) links.set(row.link, links.has(row.link) ? null : row);
  }
  return links;
}

export async function replacePublications(
  items: Partial<LegacyPublication>[],
): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      const rows = await tx.publications.findMany({ orderBy: { id: "asc" } });
      const remaining = new Map(rows.map(row => [row.id, row]));
      const matches = new Map<Partial<LegacyPublication>, PublicationRow>();
      for (const item of items) {
        if (item.id === undefined) continue;
        const row = remaining.get(item.id);
        if (!row) throw new Error("Publicação inválida ou repetida. Recarregue a lista.");
        matches.set(item, row);
        remaining.delete(row.id);
      }

      // A importação do Scholar não contém os IDs do nosso banco.
      const byTitle = new Map<string, PublicationRow[]>();
      for (const row of remaining.values()) {
        const key = titleKey(row.title);
        const group = byTitle.get(key);
        if (group) group.push(row);
        else byTitle.set(key, [row]);
      }
      for (const item of items) {
        if (matches.has(item)) continue;
        const row = byTitle.get(titleKey(item.title ?? ""))?.shift();
        if (row) {
          matches.set(item, row);
          remaining.delete(row.id);
        }
      }

      const storedLinks = uniqueLinks(rows);
      const incomingLinks = uniqueLinks(items);
      const toCreate: ReturnType<typeof toDbCreateInput>[] = [];
      for (const item of items) {
        const data = toDbCreateInput(item);
        let row = matches.get(item);
        if (!row && item.link && incomingLinks.get(item.link) === item) {
          const linked = storedLinks.get(item.link);
          if (linked && remaining.delete(linked.id)) row = linked;
        }
        if (!row) {
          toCreate.push(data);
          continue;
        }
        const fields = Object.keys(data) as (keyof typeof data)[];
        if (fields.some((field) => data[field] !== row[field])) {
          await tx.publications.update({ where: { id: row.id }, data });
        }
      }

      const removedIds = [...remaining.keys()];
      await tx.publications.deleteMany({ where: { id: { in: removedIds } } });
      if (toCreate.length) await tx.publications.createMany({ data: toCreate });
    },
    // O padrão (5s) pode não bastar para uma lista grande.
    { timeout: 30_000 },
  );
}
