import { notFound } from "next/navigation";
import {
  getSitePublications,
  getSiteResearches,
  getSiteTeam,
  getSiteTools,
  linkedPublications,
  linkedTeamMembers,
} from "@/lib/site-data";
import ResearchDetailPageView from "./ResearchDetailPageView";

export default async function ResearchDetailPage({
  params,
}: {
  params: Promise<{ researchid: string }>;
}) {
  const { researchid } = await params;
  const research = (await getSiteResearches()).find((r) => r.id === researchid);
  if (!research) notFound();

  const [publications, team, tools] = await Promise.all([
    getSitePublications(),
    getSiteTeam(),
    getSiteTools(),
  ]);

  const toolIds = new Set(research.tools_relationships ?? []);

  return (
    <ResearchDetailPageView
      research={{
        name: research.name,
        shortDescription: research.shortDescription,
        longDescription: research.longDescription,
        imageUrl: research.highlightImageUrl,
        duration: research.duration,
        projects: research.projects,
      }}
      publications={linkedPublications(publications, research.publication_relationships)}
      teamMembers={linkedTeamMembers(team, research.team_relationships)}
      tools={tools.filter((tool) => toolIds.has(tool.id))}
    />
  );
}
