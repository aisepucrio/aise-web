"use client";

import {
  Container,
  Box,
  Text,
  Center,
  Stack,
  ThemeIcon,
  SimpleGrid,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import { ResearchCard } from "@/components/ui";
import PagesHeader from "@/components/main/PagesHeader";
import content from "@/../public/json/pages-headers.json";
import { IconFlask } from "@tabler/icons-react";

import type { LegacyResearch } from "@shared/db";

export default function ResearchesView({
  researches,
}: {
  researches: LegacyResearch[];
}) {
  const isMobile = useMediaQuery("(max-width: 62em)");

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
          icon={IconFlask}
          title={content.researchesHero.title}
          subtitle={content.researchesHero.subtitle}
          metrics={
            researches.length > 0
              ? [
                  {
                    label: "Active Lines",
                    value: researches.length,
                  },
                ]
              : []
          }
        />

        {researches.length > 0 ? (
          <SimpleGrid
            cols={{ base: 1, md: 2 }}
            spacing={isMobile ? "lg" : "xl"}
          >
            {researches.map((research, index) => (
              <ResearchCard
                key={research.id}
                research={research}
                index={index}
              />
            ))}
          </SimpleGrid>
        ) : (
          <Center h={300}>
            <Stack align="center" gap="md">
              <ThemeIcon size={80} radius="xl" variant="white" color="gray">
                <IconFlask size={40} />
              </ThemeIcon>
              <Text ta="center" c="white" size="xl" fw={600}>
                No research found
              </Text>
            </Stack>
          </Center>
        )}
      </Container>
    </Box>
  );
}
