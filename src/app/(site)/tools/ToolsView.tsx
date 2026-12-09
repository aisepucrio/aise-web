"use client";

import {
  Container,
  Box,
  Text,
  Center,
  Stack,
  ThemeIcon,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import { ToolHeroCard } from "@/components/ui";
import PagesHeader from "@/components/main/PagesHeader";
import { useRouter } from "next/navigation";
import content from "@/../public/json/pages-headers.json";
import { IconTool } from "@tabler/icons-react";

import type { LegacyTool } from "@shared/db";

export default function ToolsView({ tools }: { tools: LegacyTool[] }) {
  const isMobile = useMediaQuery("(max-width: 62em)");
  const router = useRouter();

  return (
    <Box
      style={{
        position: "relative",
        minHeight: "100vh",
        backgroundColor: "var(--primary)",
        paddingTop: isMobile ? 80 : 100,
        paddingBottom: isMobile ? 60 : 100,
        overflow: "hidden",
      }}
    >
      <FlickeringGrid
        squareSize={8}
        gridGap={6}
        color="rgb(255, 255, 255)"
        maxOpacity={0.4}
        flickerChance={0.005}
      />

      <Container
        size="xl"
        style={{ position: "relative", zIndex: 1, maxWidth: 1400 }}
      >
        <PagesHeader
          icon={IconTool}
          title={content.toolsHero.title}
          subtitle={content.toolsHero.subtitle}
          metrics={
            tools.length > 0
              ? [
                  {
                    label: "Total Tools",
                    value: tools.length,
                  },
                ]
              : []
          }
        />

        {tools.length > 0 ? (
          <Box>
            {tools.map((tool, index) => (
              <ToolHeroCard
                key={tool.id}
                tool={tool}
                index={index}
                onClick={() => router.push(`/tools/${tool.id}`)}
              />
            ))}
          </Box>
        ) : (
          <Center h={300}>
            <Stack align="center" gap="md">
              <ThemeIcon size={80} radius="xl" variant="white" color="gray">
                <IconTool size={40} />
              </ThemeIcon>
              <Text ta="center" c="white" size="xl" fw={600}>
                No tools found
              </Text>
            </Stack>
          </Center>
        )}
      </Container>
    </Box>
  );
}
