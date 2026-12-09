import Header from "@/components/main/header/Header";
import Footer from "@/components/main/footer/Footer";
import { countSiteItems } from "@shared/db";

// O site lê o banco a cada acesso (e a sessão, para a visão de admin), então
// nada aqui pode ser pré-gerado no build.
export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const counts = await countSiteItems();

  return (
    <>
      <Header />
      {children}
      <Footer counts={counts} />
    </>
  );
}
