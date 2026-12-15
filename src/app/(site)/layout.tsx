import "@mantine/notifications/styles.css";
import { Notifications } from "@mantine/notifications";
import Header from "@/components/main/header/Header";
import Footer from "@/components/main/footer/Footer";
import { UnsavedChangesProvider } from "@/components/edit/UnsavedChanges";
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
    <UnsavedChangesProvider>
      {/* zIndex acima da header fixa (1000) */}
      <Notifications position="top-right" zIndex={1300} />
      <Header />
      {children}
      <Footer counts={counts} />
    </UnsavedChangesProvider>
  );
}
