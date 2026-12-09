import { getSiteTeam } from "@/lib/site-data";
import TeamView from "./TeamView";

export default async function TeamPage() {
  return <TeamView team={await getSiteTeam()} />;
}
