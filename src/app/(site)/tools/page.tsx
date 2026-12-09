import { getSiteTools } from "@/lib/site-data";
import ToolsView from "./ToolsView";

export default async function ToolsPage() {
  return <ToolsView tools={await getSiteTools()} />;
}
