"use client";

import { useMemo } from "react";
import {
  Container,
  Box,
  Text,
  Paper,
  Center,
  Stack,
  SimpleGrid,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import PagesHeader from "@/components/main/PagesHeader";
import { TeamCategoryColumn } from "@/app/(site)/team/page-local/TeamCategoryColumn";
import { TeamCategoryHorizontal } from "@/app/(site)/team/page-local/TeamCategoryHorizontal";
import { TeamCategoryPair } from "@/app/(site)/team/page-local/TeamCategoryPair";
import content from "@/../public/json/pages-headers.json";
import { IconUsers } from "@tabler/icons-react";
import { TeamMember } from "./page-local/membertype";
import { sortTeamMembers } from "@/components/main/lib/Utils";

type GroupedTeam = Record<string, TeamMember[]>;

// Agrupa por cargo na ordem oficial; alumni ficam num grupo próprio no fim.
function groupByPosition(team: TeamMember[]): GroupedTeam {
  const grouped: GroupedTeam = {};
  sortTeamMembers(team.filter((member) => !member.is_alumni)).forEach((member) => {
    grouped[member.position] ??= [];
    grouped[member.position].push(member);
  });

  const alumni = sortTeamMembers(team.filter((member) => member.is_alumni));
  if (alumni.length > 0) grouped.Alumni = alumni;

  return grouped;
}

export default function TeamView({ team }: { team: TeamMember[] }) {
  const teamData = useMemo(() => groupByPosition(team), [team]);
  const isMobile = useMediaQuery("(max-width: 62em)");

  // As posições já vêm ordenadas do agrupamento
  const effectiveOrderedPositions = useMemo<string[]>(
    () => Object.keys(teamData),
    [teamData]
  );
  const membersCount = useMemo(
    () => Object.values(teamData).flat().length,
    [teamData]
  );
  const positionsCount = useMemo(
    () => effectiveOrderedPositions.length,
    [effectiveOrderedPositions]
  );

  // Agrupa categorias consecutivas com soma total ≤ 3 membros
  const groupedCategories = useMemo(() => {
    const result: Array<
      | {
          type: "single";
          position: string;
          members: TeamMember[];
          index: number;
        }
      | {
          type: "pair";
          categories: Array<{ position: string; members: TeamMember[] }>;
          index: number;
        }
    > = [];

    let i = 0;
    while (i < effectiveOrderedPositions.length) {
      const currentPosition = effectiveOrderedPositions[i];
      const currentMembers = teamData[currentPosition];
      const nextPosition = effectiveOrderedPositions[i + 1];
      const nextMembers = nextPosition ? teamData[nextPosition] : [];

      // Se há uma próxima categoria e a soma total é ≤ 3, agrupa
      if (nextPosition && currentMembers.length + nextMembers.length <= 3) {
        result.push({
          type: "pair",
          categories: [
            { position: currentPosition, members: currentMembers },
            { position: nextPosition, members: nextMembers },
          ],
          index: i,
        });
        i += 2; // Pula ambas as categorias
      } else {
        // Categoria individual
        result.push({
          type: "single",
          position: currentPosition,
          members: currentMembers,
          index: i,
        });
        i += 1;
      }
    }

    return result;
  }, [effectiveOrderedPositions, teamData]);

  return (
    <Box
      style={{
        position: "relative",
        minHeight: "100vh",
        backgroundColor: "var(--primary)",
        paddingTop: isMobile ? 80 : 100,
        paddingBottom: isMobile ? 60 : 80,
        overflow: "hidden",
      }}
    >
      {/* Fundo animado */}
      <FlickeringGrid
        squareSize={8}
        gridGap={6}
        color="rgb(255, 255, 255)"
        maxOpacity={0.4}
        flickerChance={0.005}
      />

      <Container size="xl" style={{ position: "relative", zIndex: 1 }}>
        {/* Cabeçalho */}
        <PagesHeader
          icon={IconUsers}
          title={content.teamHero.title}
          subtitle={content.teamHero.subtitle}
          metrics={
            positionsCount > 0
              ? [
                  {
                    label: "Team Members",
                    value: membersCount,
                  },
                ]
              : []
          }
        />

        {/* Conteúdo */}
        <Paper
          shadow="xl"
          p={isMobile ? "lg" : "xl"}
          style={{
            background: "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(10px)",
          }}
        >
          {positionsCount > 0 ? (
            isMobile ? (
              // Layout MOBILE: colunas verticais com barra lateral
              <SimpleGrid cols={1} spacing="md" verticalSpacing="md">
                {effectiveOrderedPositions.map((position, index) => (
                  <TeamCategoryColumn
                    key={position}
                    position={position}
                    members={teamData[position]}
                    index={index}
                  />
                ))}
              </SimpleGrid>
            ) : (
              // Layout DESKTOP: barras horizontais com grid (agrupa categorias pequenas consecutivas)
              <Stack gap="xl">
                {groupedCategories.map((item) =>
                  item.type === "pair" ? (
                    <TeamCategoryPair
                      key={`pair-${item.categories[0].position}-${item.categories[1].position}`}
                      categories={item.categories}
                      startIndex={item.index}
                      />
                  ) : (
                    <TeamCategoryHorizontal
                      key={item.position}
                      position={item.position}
                      members={item.members}
                      index={item.index}
                      />
                  )
                )}
              </Stack>
            )
          ) : (
            <Center h={300}>
              <Text ta="center" c="dimmed" size="lg">
                No team members found.
              </Text>
            </Center>
          )}
        </Paper>
      </Container>
    </Box>
  );
}
