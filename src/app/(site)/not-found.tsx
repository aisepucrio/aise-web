"use client";

import { useRouter } from "next/navigation";
import { Box, Center, Stack, Text } from "@mantine/core";
import BackButton from "@/components/main/BackButton";

// 404 do site público (membro, research ou tool inexistente, ou URL errada).
export default function NotFound() {
  const router = useRouter();

  return (
    <Box style={{ minHeight: "80vh", backgroundColor: "var(--primary)" }}>
      <Center h="80vh">
        <Stack align="center" gap="lg">
          <Text size="xl" c="white" fw={600}>
            Page not found
          </Text>
          <BackButton onClick={() => router.push("/")}>Back to Home</BackButton>
        </Stack>
      </Center>
    </Box>
  );
}
