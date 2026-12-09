import { getSiteResearches } from "@/lib/site-data";
import ResearchesView from "./ResearchesView";

export default async function ResearchesPage() {
  return <ResearchesView researches={await getSiteResearches()} />;
}
