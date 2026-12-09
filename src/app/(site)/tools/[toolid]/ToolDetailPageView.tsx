"use client";

import { useRouter } from "next/navigation";
import { Box, Container } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { motion } from "framer-motion";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import BackButton from "@/components/main/BackButton";
import { ToolDetailView, type ToolDetailViewProps } from "@/components/ui";

export default function ToolDetailPageView(props: ToolDetailViewProps) {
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <BackButton onClick={() => router.push("/tools")}>
            Back to Tools
          </BackButton>

          <ToolDetailView {...props} />
        </motion.div>
      </Container>
    </Box>
  );
}
