import { notFound } from "next/navigation";
import { generateSlug } from "@/components/main/lib/Utils";
import { getSiteTeam } from "@/lib/site-data";
import TeamMemberView from "./TeamMemberView";

export default async function TeamMemberPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name: slug } = await params;
  const member = (await getSiteTeam()).find((m) => generateSlug(m.name) === slug);
  if (!member) notFound();

  return <TeamMemberView member={member} />;
}
