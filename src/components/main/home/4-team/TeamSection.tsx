"use client";

import { useEffect, useState } from "react";
import { Text, Loader, Center, Stack } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Carousel } from "@/components/ui";
import { InactiveMemberWrapper, PersonCard, PersonCardProps } from "@/components/ui";
import SectionWithHeader from "@/components/main/home/SectionWithHeader";
import homeContent from "@/../public/json/home.json";
import { sortTeamMembers } from "@/components/main/lib/Utils";

interface TeamMember {
  name: string;
  position: string;
  imageUrl: string;
  description: string;
  is_active?: boolean;
}

type TeamCard = PersonCardProps & { inactive: boolean };

interface TeamData {
  team: TeamMember[];
}

// Hook personalizado para carregar dados do time
const useTeamData = () => {
  const [teamData, setTeamData] = useState<TeamCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadTeamData = async () => {
      try {
        const res = await fetch("/api/team", {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Failed to load team data");
        }

        const data: TeamData = await res.json();

        // Ordena por position (tag) usando ordem customizada e depois alfabeticamente por nome
        const sortedTeam = sortTeamMembers(data.team);

        // Converter dados para formato do PersonCard
        const formatted: TeamCard[] = sortedTeam.map((member) => ({
          name: member.name,
          position: member.position,
          imageUrl: member.imageUrl,
          description: member.description,
          inactive: member.is_active === false,
        }));

        if (mounted) {
          setHasError(false);
          setTeamData(formatted);
        }
      } catch {
        if (mounted) {
          setHasError(true);
          setTeamData([]);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadTeamData();

    return () => {
      mounted = false;
    };
  }, []);

  return { teamData, isLoading, hasError };
};

// Componente de loading
const LoadingState = () => (
  <Center h={400}>
    <Loader size="lg" color="var(--primary)" />
  </Center>
);

// Componente de estado vazio
const EmptyState = () => (
  <Center h={200}>
    <Text ta="center" c="dimmed">
      No team members found.
    </Text>
  </Center>
);

const ErrorState = () => (
  <Center h={200}>
    <Stack gap={4} align="center">
      <Text fw={600}>Error loading team</Text>
    </Stack>
  </Center>
);

export default function TeamSection() {
  const { teamData, isLoading, hasError } = useTeamData();
  const isMobile = useMediaQuery("(max-width: 62em)");

  return (
    <SectionWithHeader
      title={homeContent.teamSection.title}
      subtitle={homeContent.teamSection.subtitle}
      button={homeContent.teamSection.button}
      isMobile={isMobile}
      paperProps={{ px: 8 }}
    >
      {isLoading ? (
        <LoadingState />
      ) : hasError ? (
        <ErrorState />
      ) : teamData.length > 0 ? (
        <Carousel
          autoPlay
          autoPlayInterval={5000}
          showDots
          itemWidth={280}
          itemWidthMobile={200}
          itemsPerView={4}
          itemsPerViewMobile={1}
        >
          {teamData.map(({ inactive, ...person }, index) => (
            <InactiveMemberWrapper key={`${person.name}-${index}`} inactive={inactive}>
              <PersonCard {...person} cardWidth={isMobile ? 200 : 280} />
            </InactiveMemberWrapper>
          ))}
        </Carousel>
      ) : (
        <EmptyState />
      )}
    </SectionWithHeader>
  );
}
