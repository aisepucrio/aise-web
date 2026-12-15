import { notFound } from "next/navigation";
import {
  getSitePublications,
  getSiteTeam,
  getSiteTools,
  linkedPublications,
  linkedTeamMembers,
} from "@/lib/site-data";
import ToolDetailPageView from "./ToolDetailPageView";

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ toolid: string }>;
}) {
  const { toolid } = await params;
  const tool = (await getSiteTools()).find((t) => t.id === toolid);
  if (!tool) notFound();

  const [publications, team] = await Promise.all([
    getSitePublications(),
    getSiteTeam(),
  ]);

  return (
    <ToolDetailPageView
      tool={{
        name: tool.name,
        tagline: tool.tagline,
        description: tool.description,
        longDescription: tool.longDescription,
        imageUrl: tool.highlightImageUrl,
        duration: tool.duration,
        techStack: tool.techStack,
        objectives: tool.objectives,
        features: tool.features,
        gallery: tool.galleryImagesUrl,
        links: tool.links,
      }}
      publications={linkedPublications(publications, tool.publication_relationships)}
      teamMembers={linkedTeamMembers(team, tool.team_relationships)}
    />
  );
}
