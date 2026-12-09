"use client";

import { useMemo } from "react";
import { Box, Container, Text, Center } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import SectionWithHeader from "@/components/main/home/SectionWithHeader";
import homeTexts from "@/../public/json/home.json";
import AwardedPublicationCard from "./AwardedPublicationCard";
import { Carousel } from "@/components/ui";

/* ========= Tipos ========= */

export type Publication = {
  title: string;
  year: string | number;
  link: string;
  awards?: string;
  citation_number?: number;
};

/* ========= Seção de publicações premiadas no header ========= */

export default function AwardedPublicationsHeaderSection({
  publications: allPublications,
}: {
  publications: Publication[];
}) {
  const publications = useMemo(
    () => allPublications.filter((p) => p.awards?.trim()),
    [allPublications],
  );
  const isMobile = useMediaQuery("(max-width: 62em)");

  const hasPublications = publications.length > 0;
  const texts = homeTexts.publicationSections.awarded;

  return (
    <SectionWithHeader
      title={texts.title}
      subtitle={texts.subtitle}
      button={texts.button}
      isMobile={isMobile}
    >
      <Container size="xl" style={{ padding: 0 }}>
        {!hasPublications ? (
          <Center h={120}>
            <Text ta="center" c="dimmed" size="sm">
              No awards yet.
            </Text>
          </Center>
        ) : (
          <Box>
            <Carousel
              itemsPerView={3}
              itemsPerViewMobile={1}
              itemWidth={360}
              itemWidthMobile={280}
              itemGap={20}
              itemGapMobile={14}
              containerSize="xl"
              autoPlay={true}
              autoPlayInterval={20000}
              showDots={true}
              showNavButtons={true}
              enableDrag={true}
            >
              {publications.map((publication, index) => (
                <AwardedPublicationCard
                  key={`${publication.title}-${index}`}
                  publication={publication}
                  index={index}
                />
              ))}
            </Carousel>
          </Box>
        )}
      </Container>
    </SectionWithHeader>
  );
}
