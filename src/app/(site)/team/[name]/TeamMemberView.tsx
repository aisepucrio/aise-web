"use client";

import { useRouter } from "next/navigation";
import { Container, Box } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import BackButton from "@/components/main/BackButton";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import {
  InactiveMemberWrapper,
  TeamMemberProfile,
  TeamMember,
} from "@/components/ui";

export default function TeamMemberView({ member }: { member: TeamMember }) {
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 62em)");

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
        {/* Back button */}
        <BackButton onClick={() => router.push("/team")}>
          Back to Team
        </BackButton>

        <InactiveMemberWrapper inactive={member.is_active === false}>
          <TeamMemberProfile member={member} />
        </InactiveMemberWrapper>
      </Container>
    </Box>
  );
}
