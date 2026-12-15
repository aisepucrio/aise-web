"use client";

import {
  Group,
  Text,
  Stack,
  Anchor,
  Container,
  Grid,
  Divider,
  ActionIcon,
  Box,
  Flex,
  Paper,
} from "@mantine/core";
import {
  IconMail,
  IconMapPin,
  IconArrowUp,
  IconTool,
  IconUsers,
  IconFlask,
  IconFileText,
} from "@tabler/icons-react";
import footerData from "@/../public/json/footer.json";

export interface FooterCounts {
  team: number;
  research: number;
  publications: number;
  tools: number;
}

// As contagens vêm do servidor (SiteLayout), já prontas na primeira pintura.
export default function Footer({ counts }: { counts: FooterCounts }) {
  const placeholders = footerData.statsPlaceholder;
  const stats = [
    { label: "Members", icon: IconUsers, value: counts.team || placeholders.members },
    { label: "Research", icon: IconFlask, value: counts.research || placeholders.research },
    { label: "Publications", icon: IconFileText, value: counts.publications || placeholders.publications },
    { label: "Tools", icon: IconTool, value: counts.tools || placeholders.tools },
  ];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Box
      component="footer"
      style={{
        backgroundColor: "white",
        color: "#374151",
        marginTop: "auto",
        borderTop: "1px solid #e5e7eb",
      }}
    >
      <Container px="xl" py="xl" style={{ maxHeight: 9999, maxWidth: 9999 }}>
        <Grid gutter="xl">
          {/* Section 1: Logos */}
          <Grid.Col span={{ base: 12, md: 3 }} visibleFrom="md">
            <Stack gap="xl" align="center" h="100%" justify="center">
              {/* AISE Logo */}
              <img
                src={footerData.logos.aise}
                alt="AISE Logo"
                width={200}
                height="auto"
                style={{ objectFit: "contain" }}
              />

              {/* PUC-Rio Logo */}
              <img
                src={footerData.logos.puc}
                alt="PUC-Rio Logo"
                width={200}
                height="auto"
                style={{ objectFit: "contain", backgroundColor: "transparent" }}
              />
            </Stack>
          </Grid.Col>

          {/* Section 2: Description & Stats */}
          <Grid.Col span={{ base: 12, md: 5.5 }}>
            <Stack gap="lg" h="100%" justify="center">
              {/* Description */}
              <Stack gap="md">
                <Text size="lg" fw={600} c="gray.8">
                  {footerData.content.title}
                </Text>
                <Text size="sm" c="gray.6" lh={1.6}>
                  {footerData.content.description}
                </Text>
              </Stack>

              {/* Quick Stats */}
              <Group gap="xl">
                {stats.map(({ label, icon: Icon, value }) => (
                  <Flex key={label} align="center" gap="xs">
                    <Icon size={20} color="var(--primary)" />
                    <Stack gap={0}>
                      <Text size="sm" fw={600} c="gray.8">
                        {value}
                      </Text>
                      <Text size="xs" c="gray.6">
                        {label}
                      </Text>
                    </Stack>
                  </Flex>
                ))}
              </Group>
            </Stack>
          </Grid.Col>

          {/* Section 3: Contact & Location */}
          <Grid.Col span={{ base: 12, md: 3.5 }}>
            <Stack gap="md" h="100%" justify="center" align="center">
              <Paper
                p="lg"
                radius="md"
                withBorder
                style={{
                  borderColor: "#e5e7eb",
                  backgroundColor: "#f9fafb",
                  width: "100%",
                }}
              >
                <Stack gap="md">
                  <Text fw={600} size="md" c="gray.8" ta="center">
                    Contact & Location
                  </Text>
                  <Stack gap="sm">
                    <Flex align="flex-start" gap="xs">
                      <IconMapPin
                        size={16}
                        color="#6b7280"
                        style={{ marginTop: 2, flexShrink: 0 }}
                      />
                      <Text size="sm" c="gray.6" lh={1.4}>
                        {footerData.contact.address.street}
                        <br />
                        {footerData.contact.address.neighborhood}
                        <br />
                        {footerData.contact.address.zipCode}
                        <br />
                        {footerData.contact.address.floor}
                      </Text>
                    </Flex>

                    <Flex align="center" gap="xs">
                      <IconMail size={16} color="#6b7280" />
                      <Anchor
                        c="var(--primary)"
                        td="none"
                        href={`mailto:${footerData.contact.email}`}
                        size="sm"
                        fw={500}
                      >
                        {footerData.contact.email}
                      </Anchor>
                    </Flex>
                  </Stack>
                </Stack>
              </Paper>
            </Stack>
          </Grid.Col>
        </Grid>

        <Divider my="xl" color="gray.3" />

        {/* Rodapé inferior */}
        <Flex
          justify="space-between"
          align="center"
          direction={{ base: "column", sm: "row" }}
          gap="md"
        >
          <Text size="sm" c="gray.6" ta={{ base: "center", sm: "left" }}>
            © {new Date().getFullYear()} {footerData.footer.copyright}
          </Text>
          <ActionIcon
            variant="subtle"
            size="sm"
            c="gray.6"
            onClick={scrollToTop}
            aria-label="Back to top"
            style={{
              backgroundColor: "#f3f4f6",
              "&:hover": { backgroundColor: "#e5e7eb" },
            }}
          >
            <IconArrowUp size={16} />
          </ActionIcon>
        </Flex>
      </Container>
    </Box>
  );
}
