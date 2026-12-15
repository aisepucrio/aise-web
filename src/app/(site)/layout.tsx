import "@mantine/notifications/styles.css";
import { Notifications } from "@mantine/notifications";
import Header from "@/components/main/header/Header";
import Footer from "@/components/main/footer/Footer";
import { UnsavedChangesProvider } from "@/components/edit/UnsavedChanges";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <UnsavedChangesProvider>
      {/* zIndex acima da header fixa (1000) */}
      <Notifications position="top-right" zIndex={1300} />
      <Header />
      {children}
      <Footer />
    </UnsavedChangesProvider>
  );
}
