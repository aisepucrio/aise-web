import Header from "@/components/main/header/Header";
import Footer from "@/components/main/footer/Footer";
import {
  getSitePublications,
  getSiteResearches,
  getSiteTeam,
  getSiteTools,
} from "@/lib/site-data";

// O site lê o banco a cada acesso (e a sessão, para a visão de admin), então
// nada aqui pode ser pré-gerado no build.
export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [team, research, publications, tools] = await Promise.all([
    getSiteTeam(),
    getSiteResearches(),
    getSitePublications(),
    getSiteTools(),
  ]);

  return (
    <>
      <Header />
      {children}
      <Footer
        counts={{
          // Admin também recebe os inativos (para vê-los marcados); a contagem não.
          team: team.filter((member) => member.is_active !== false).length,
          research: research.length,
          publications: publications.length,
          tools: tools.length,
        }}
      />
    </>
  );
}
