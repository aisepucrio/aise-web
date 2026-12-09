"use client";

import { useRouter } from "next/navigation";
import { Box, Container } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { motion } from "framer-motion";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import BackButton from "@/components/main/BackButton";
import { ResearchDetailView, type ResearchDetailViewProps } from "@/components/ui";

export default function ResearchDetailPageView(props: ResearchDetailViewProps) {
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
      <FlickeringGrid
        squareSize={8}
        gridGap={6}
        color="rgb(255, 255, 255)"
        maxOpacity={0.4}
        flickerChance={0.005}
      />

      <Container size="xl" style={{ position: "relative", zIndex: 1 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <BackButton onClick={() => router.push("/research")}>
            Back to Research Lines
          </BackButton>
        </motion.div>

        <ResearchDetailView {...props} />
      </Container>
    </Box>
  );
}
