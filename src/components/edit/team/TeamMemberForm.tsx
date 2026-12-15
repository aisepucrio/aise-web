"use client";

import { useState } from "react";
import {
  Box,
  Container,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  TagsInput,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { IconUserCircle } from "@tabler/icons-react";
import ImageUploadModal from "@/components/editor/image-upload/ImageUploadModal";
import type { TeamMemberData } from "@/lib/types";
import { VALID_POSITIONS, VALIDATION_LIMITS } from "@/lib/validations";
import { EditableArea } from "../EditControls";
import type { EditMode } from "../useEditMode";
import classes from "../edit.module.css";

const LIMITS = VALIDATION_LIMITS.MEMBER;

const SOCIAL_FIELDS = [
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/username" },
  { key: "github", label: "GitHub", placeholder: "github.com/username" },
  { key: "personalWebsite", label: "Personal website", placeholder: "example.com" },
  { key: "lattes", label: "Lattes", placeholder: "lattes.cnpq.br/..." },
  {
    key: "googleScholar",
    label: "Google Scholar",
    placeholder: "scholar.google.com/citations?user=...",
  },
  { key: "orcid", label: "ORCID", placeholder: "orcid.org/0000-0000-0000-0000" },
] as const;

/** O perfil da página do membro em modo de edição, no mesmo desenho da página. */
export default function TeamMemberForm({
  draft,
  setField,
  isSaving,
  emailLocked,
}: Pick<EditMode<TeamMemberData>, "setField" | "isSaving"> & {
  draft: TeamMemberData;
  /** É com o email que a pessoa entra: ninguém troca o próprio. */
  emailLocked: boolean;
}) {
  const [photoOpen, setPhotoOpen] = useState(false);

  return (
    <Container size="xl" style={{ position: "relative", zIndex: 1 }}>
      <Paper shadow="xl" p={{ base: "lg", md: "xl" }} mb={32} radius={24}>
        <EditableArea isSaving={isSaving}>
          <Group align="flex-start" gap="xl">
            <Box w={{ base: "100%", md: 300 }}>
              <UnstyledButton
                className={classes.photo}
                h={{ base: 280, md: 360 }}
                onClick={() => setPhotoOpen(true)}
              >
                {draft.imageUrl ? (
                  <img
                    src={draft.imageUrl}
                    alt={draft.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "top",
                    }}
                  />
                ) : (
                  <Stack align="center" justify="center" h="100%" bg="gray.1">
                    <IconUserCircle size={96} color="#adb5bd" />
                  </Stack>
                )}
                <span className={classes.photoHint}>Click to change the photo</span>
              </UnstyledButton>
            </Box>

            <Stack gap="md" style={{ flex: "1 1 320px", minWidth: 0 }}>
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <TextInput
                  label="Name"
                  required
                  value={draft.name}
                  onChange={(e) => setField("name", e.currentTarget.value)}
                />
                <Select
                  label="Position"
                  required
                  data={VALID_POSITIONS}
                  value={draft.position || null}
                  onChange={(value) => setField("position", value ?? "")}
                  allowDeselect={false}
                />
                <TextInput
                  label="University"
                  placeholder="E.g. PUC-Rio"
                  value={draft.university ?? ""}
                  onChange={(e) => setField("university", e.currentTarget.value)}
                />
                <TextInput
                  label="Date of birth"
                  description="Not shown on the site"
                  placeholder="DD/MM/YYYY"
                  inputWrapperOrder={["label", "input", "description", "error"]}
                  value={draft.birthday ?? ""}
                  onChange={(e) => setField("birthday", e.currentTarget.value)}
                />
              </SimpleGrid>

              <TextInput
                label="Email"
                required
                description={
                  emailLocked
                    ? "This is the email you sign in with. To change it, contact an administrator."
                    : "This is the email the person signs in with."
                }
                inputWrapperOrder={["label", "input", "description", "error"]}
                disabled={emailLocked}
                value={draft.email}
                onChange={(e) => setField("email", e.currentTarget.value)}
              />

              <Textarea
                label="Description"
                required
                description={`In English, ${LIMITS.DESCRIPTION_MIN} to ${LIMITS.DESCRIPTION_MAX} characters (${draft.description.trim().length} so far)`}
                autosize
                minRows={4}
                maxRows={12}
                value={draft.description}
                onChange={(e) => setField("description", e.currentTarget.value)}
              />

              <TagsInput
                label="Research Interests"
                required
                description={`In English, ${LIMITS.RESEARCH_INTERESTS_MIN} to ${LIMITS.RESEARCH_INTERESTS_MAX}. Type and press Enter`}
                value={draft.researchInterests}
                onChange={(value) => setField("researchInterests", value)}
              />
              <TagsInput
                label="Technologies"
                required
                description={`In English, ${LIMITS.TECHNOLOGIES_MIN} to ${LIMITS.TECHNOLOGIES_MAX}. Type and press Enter`}
                value={draft.technologies}
                onChange={(value) => setField("technologies", value)}
              />
              <TagsInput
                label="Knowledge"
                required
                description={`In English, ${LIMITS.KNOWLEDGE_MIN} to ${LIMITS.KNOWLEDGE_MAX}. Type and press Enter`}
                value={draft.knowledge}
                onChange={(value) => setField("knowledge", value)}
              />

              <Text fw={600} mt="xs">
                Links (optional)
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                {SOCIAL_FIELDS.map(({ key, label, placeholder }) => (
                  <TextInput
                    key={key}
                    label={label}
                    placeholder={placeholder}
                    value={draft.socialLinks?.[key] ?? ""}
                    onChange={(e) =>
                      setField("socialLinks", {
                        ...draft.socialLinks,
                        [key]: e.currentTarget.value,
                      })
                    }
                  />
                ))}
              </SimpleGrid>

              <Switch
                label="Alumni (former team member)"
                color="var(--primary)"
                checked={Boolean(draft.is_alumni)}
                onChange={(e) => setField("is_alumni", e.currentTarget.checked)}
              />
            </Stack>
          </Group>
        </EditableArea>
      </Paper>

      <ImageUploadModal
        opened={photoOpen}
        value={draft.imageUrl}
        onClose={() => setPhotoOpen(false)}
        onChange={(url) => setField("imageUrl", url)}
      />
    </Container>
  );
}
