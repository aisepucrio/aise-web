"use client";

import { useMemo } from "react";
import { Text, Center } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Carousel } from "@/components/ui";
import { InactiveMemberWrapper, PersonCard } from "@/components/ui";
import SectionWithHeader from "@/components/main/home/SectionWithHeader";
import homeContent from "@/../public/json/home.json";
import { sortTeamMembers } from "@/components/main/lib/Utils";

import type { LegacyTeamMember } from "@shared/db";

// Componente de estado vazio
const EmptyState = () => (
  <Center h={200}>
    <Text ta="center" c="dimmed">
      No team members found.
    </Text>
  </Center>
);

export default function TeamSection({ team }: { team: LegacyTeamMember[] }) {
  const isMobile = useMediaQuery("(max-width: 62em)");
  const cards = useMemo(() => sortTeamMembers(team), [team]);

  return (
    <SectionWithHeader
      title={homeContent.teamSection.title}
      subtitle={homeContent.teamSection.subtitle}
      button={homeContent.teamSection.button}
      isMobile={isMobile}
      paperProps={{ px: 8 }}
    >
      {cards.length > 0 ? (
        <Carousel
          autoPlay
          autoPlayInterval={5000}
          showDots
          itemWidth={280}
          itemWidthMobile={200}
          itemsPerView={4}
          itemsPerViewMobile={1}
        >
          {cards.map((member, index) => (
            <InactiveMemberWrapper
              key={`${member.name}-${index}`}
              inactive={member.is_active === false}
            >
              <PersonCard
                name={member.name}
                position={member.position}
                imageUrl={member.imageUrl}
                description={member.description}
                cardWidth={isMobile ? 200 : 280}
              />
            </InactiveMemberWrapper>
          ))}
        </Carousel>
      ) : (
        <EmptyState />
      )}
    </SectionWithHeader>
  );
}
