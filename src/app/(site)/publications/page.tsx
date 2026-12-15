import { getSitePublications } from "@/lib/site-data";
import PublicationsView from "./PublicationsView";

export default async function PublicationsPage() {
  return <PublicationsView publications={await getSitePublications()} />;
}
