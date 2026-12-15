"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Paper,
  Title,
  Text,
  Container,
  Center,
  Group,
  Button,
} from "@mantine/core";
import { IconArrowLeft, IconLogout } from "@tabler/icons-react";
import TabNavigation from "@/components/editor/TabNavigation";
import TeamHomePage from "@/components/editor/home/TeamHomePage";
import ResearchesHomePage from "@/components/editor/home/ResearchesHomePage";
import PublicationsHomePage from "@/components/editor/home/PublicationsHomePage";
import ToolsHomePage from "@/components/editor/home/ToolsHomePage";
import BirthdaysHomePage from "@/components/editor/home/birthdays/BirthdaysHomePage";
import { useAuth } from "@/components/auth/AuthContext";
import { safeSitePath } from "@/lib/safe-path";

// Página do site de onde a pessoa abriu o editor. Fica guardada na aba porque
// as telas internas do editor voltam pra /editor sem o ?from=.
const FROM_KEY = "editorBackTo";

function getBackHref(): string {
  const from = new URLSearchParams(window.location.search).get("from");
  if (from) sessionStorage.setItem(FROM_KEY, from);
  return safeSitePath(from ?? sessionStorage.getItem(FROM_KEY), ["/editor", "/login"]);
}

export default function HomePage() {
  const { user, logout, isAdmin } = useAuth();
  // Estado para controlar qual aba está ativa
  const [activeTab, setActiveTab] = useState("team");
  const router = useRouter();

  // Guarda o ?from= assim que o editor abre, antes de alguma tela interna tirá-lo da URL.
  useEffect(() => {
    getBackHref();
  }, []);

  // Função para renderizar o conteúdo baseado na aba ativa
  const renderTabContent = () => {
    switch (activeTab) {
      case "team":
        return <TeamHomePage />;
      case "researches":
        return <ResearchesHomePage />;
      case "publications":
        return isAdmin ? <PublicationsHomePage /> : <TeamHomePage />;
      case "tools":
        return <ToolsHomePage />;
      case "birthdays":
        return isAdmin ? <BirthdaysHomePage /> : <TeamHomePage />;
      default:
        return <TeamHomePage />;
    }
  };

  return (
    <Box
      style={{
        minHeight: "100vh",
        background: "var(--primary)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <Container size="md">
        <Paper
          shadow="xl"
          p="xl"
          radius="lg"
          style={{
            background: "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(10px)",
          }}
        >
          {/* Header */}
          <Box mb="lg">
            <Group justify="space-between" mb="xs">
              <Box>
                <Title
                  order={1}
                  size="h2"
                  style={{
                    background: "var(--primary)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  AISE Web Editor
                </Title>
              </Box>
              <Group gap="xs">
                <Button
                  onClick={() => router.push(getBackHref())}
                  variant="subtle"
                  color="var(--primary)"
                  leftSection={<IconArrowLeft size={16} />}
                  size="sm"
                >
                  Back to site
                </Button>
                <Button
                  variant="subtle"
                  color="var(--primary)"
                  leftSection={<IconLogout size={16} />}
                  onClick={logout}
                  size="sm"
                >
                  Logout
                </Button>
              </Group>
            </Group>
            <Group justify="space-between">
              <Text size="sm" c="dimmed">
                Gerencie o conteúdo do website em tempo real
              </Text>
              <Text size="xs" c="dimmed">
                {user?.email} {isAdmin && "(Admin)"}
              </Text>
            </Group>
          </Box>

          {/* Navegação por abas */}
          <TabNavigation
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isAdmin={isAdmin}
          />

          {/* Conteúdo da aba ativa */}
          <Box>{renderTabContent()}</Box>
        </Paper>

        {/* Footer */}
        <Center mt="xl">
          <Text size="xs" c="white" ta="center">
            © 2025 AISE Lab - Micro App de Edição de Conteúdo
          </Text>
        </Center>
      </Container>
    </Box>
  );
}
