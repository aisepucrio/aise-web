"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Container, Box, Text, Loader, Center, Group, Stack } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import BackButton from "@/components/main/BackButton";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import { TeamMemberProfile, TeamMember as TeamMemberType } from "@/components/ui";
import { useAuth } from "@/components/auth/AuthContext";
import { EditBar, EditButton } from "@/components/edit/EditControls";
import TeamMemberForm from "@/components/edit/team/TeamMemberForm";
import { useLeaveGuard } from "@/components/edit/UnsavedChanges";
import { useEditMode } from "@/components/edit/useEditMode";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { canEditMember, isOwnProfile } from "@/lib/permissions";
import type { TeamMemberData } from "@/lib/types";
import { validateMemberData } from "@/lib/validations";

// Tipos essenciais
// Local TeamMember type is compatible with the one exported by the profile component
type TeamMember = TeamMemberType;
type TeamData = { team: TeamMember[] };

// Slug simples a partir do nome
const generateSlug = (name: string): string =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// Hook: carrega um membro específico do JSON
const useTeamMember = (slug: string) => {
  const [member, setMember] = useState<TeamMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    const load = async () => {
      try {
        const res = await fetch("/api/team", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Falha no carregamento");

        const data: TeamData = await res.json();
        const found = data.team.find((m) => generateSlug(m.name) === slug);

        if (!mounted) return;
        if (found) {
          setMember(found);
        } else {
          console.error("Team member not found:", slug);
        }
      } catch {
        if (!mounted) return;
        console.error("Failed to load team member data");
      } finally {
        mounted && setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [slug]);

  return { member, setMember, isLoading };
};

// (SocialLinks was moved into the external TeamMemberProfile component)

export default function TeamMemberPage() {
  const params = useParams<{ name?: string }>();
  const router = useRouter();
  const slug = (params?.name ?? "") as string;
  const { member, setMember, isLoading } = useTeamMember(slug);
  const { user, refreshUser } = useAuth();
  const guardLeave = useLeaveGuard();
  const email = member?.email ?? "";

  const edit = useEditMode<TeamMemberData>({
    load: async () => {
      const { team } = await authFetchJson<{ team: TeamMemberData[] }>(
        "/api/team?scope=editor",
      );
      const data = team.find((m) => m.email === email);
      if (!data) throw new Error("You don't have permission to edit this profile.");
      return data;
    },
    validate: validateMemberData,
    save: async (draft, original) => {
      await authFetchJson("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          isNew: false,
          originalItemId: original.email,
        }),
      });
      setMember(draft);
      // O nome e a foto também aparecem no header.
      if (isOwnProfile(user, original.email)) await refreshUser();
      // O endereço da página vem do nome.
      const newSlug = generateSlug(draft.name);
      if (newSlug !== slug) router.replace(`/team/${newSlug}`);
    },
  });
  const canEdit = member !== null && canEditMember(user, email);
  const draft = canEdit ? edit.draft : null;
  const isMobile = useMediaQuery("(max-width: 62em)");
  const [gridKey, setGridKey] = useState(0);

  // Rebobina leve animação do grid ao terminar carregamento
  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => setGridKey((prev) => prev + 1), 100);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <Box
        style={{
          minHeight: "100vh",
          backgroundColor: "var(--primary)",
          paddingTop: isMobile ? 80 : 100,
        }}
      >
        <Center h={400}>
          <Loader size="lg" color="white" />
        </Center>
      </Box>
    );
  }

  if (!member) {
    return (
      <Box
        style={{
          minHeight: "80vh",
          backgroundColor: "var(--primary)",
          paddingTop: isMobile ? 80 : 100,
        }}
      >
        <Container size="xl">
          <Center h={400}>
            <Stack align="center" gap="lg">
              <Text size="xl" c="white" fw={600}>
                Team member not found
              </Text>
              <BackButton onClick={() => router.push("/team")}>
                Back to Team
              </BackButton>
            </Stack>
          </Center>
        </Container>
      </Box>
    );
  }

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
        key={gridKey}
        squareSize={8}
        gridGap={6}
        color="rgb(255, 255, 255)"
        maxOpacity={0.4}
        flickerChance={0.005}
      />

      <Container size="xl" style={{ position: "relative", zIndex: 1 }}>
        {/* Back button */}
        <Group justify="space-between" align="flex-start" pr={16}>
          <BackButton onClick={() => guardLeave(() => router.push("/team"))}>
            Back to Team
          </BackButton>
          {canEdit && !draft && (
            <EditButton edit={edit}>
              {isOwnProfile(user, email) ? "Edit my profile" : "Edit profile"}
            </EditButton>
          )}
        </Group>

        {draft ? (
          <TeamMemberForm
            draft={draft}
            setField={edit.setField}
            isSaving={edit.isSaving}
            emailLocked={isOwnProfile(user, email)}
          />
        ) : (
          <TeamMemberProfile member={member} />
        )}
      </Container>

      {draft && <EditBar edit={edit} label={`${member.name}'s profile`} />}
    </Box>
  );
}
