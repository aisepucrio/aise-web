"use client";

import { useRouter } from "next/navigation";
import { Box, Text, Center } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Carousel } from "@/components/ui";
import { ResearchCardCompact } from "@/components/ui";
import SectionWithHeader from "@/components/main/home/SectionWithHeader";
import homeContent from "@/../public/json/home.json";

import type { LegacyResearch } from "@shared/db";

// Empty State Component
const EmptyState = () => (
  <Center h={200}>
    <Text ta="center" c="dimmed">
      No researches found.
    </Text>
  </Center>
);

export default function ResearchesSection({
  researches,
}: {
  researches: LegacyResearch[];
}) {
  const isMobile = useMediaQuery("(max-width: 62em)");
  const router = useRouter();

  const handleResearchClick = (researchId: string) => {
    router.push(`/research/${researchId}`);
  };

  return (
    <SectionWithHeader
      title={homeContent.researchesSection.title}
      subtitle={homeContent.researchesSection.subtitle}
      button={homeContent.researchesSection.button}
      isMobile={isMobile}
    >
      {researches.length > 0 ? (
        <Box>
          {/* Researches Carousel */}
          <Carousel
            autoPlay
            autoPlayInterval={25000}
            showDots
            showNavButtons
            itemsPerView={3}
            itemsPerViewMobile={1}
            itemWidth={500}
            itemWidthMobile="75vw"
            itemGap={32}
            itemGapMobile={24}
          >
            {researches.map((research, index) => (
              <ResearchCardCompact
                key={research.id}
                research={research}
                index={index}
                onClick={() => handleResearchClick(research.id)}
              />
            ))}
          </Carousel>
        </Box>
      ) : (
        <EmptyState />
      )}
    </SectionWithHeader>
  );
}
