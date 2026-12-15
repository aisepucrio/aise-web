"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Container, Box, Group } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import BackButton from "@/components/main/BackButton";
import FlickeringGrid from "@/components/main/FlickeringGrid";
import {
  InactiveMemberWrapper,
  TeamMemberProfile,
  TeamMember,
} from "@/components/ui";
import { useAuth } from "@/components/auth/AuthContext";
import { EditBar, EditButton } from "@/components/edit/EditControls";
import TeamMemberForm from "@/components/edit/team/TeamMemberForm";
import { useLeaveGuard } from "@/components/edit/UnsavedChanges";
import { useEditMode } from "@/components/edit/useEditMode";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { generateSlug } from "@/components/main/lib/Utils";
import { canEditMember, isOwnProfile } from "@/lib/permissions";
import type { TeamMemberData } from "@/lib/types";
import { validateMemberData } from "@/lib/validations";

export default function TeamMemberView({ member: initial }: { member: TeamMember }) {
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 62em)");
  const { user, refreshUser } = useAuth();
  const guardLeave = useLeaveGuard();
  // Depois de salvar, mostra o que foi salvo até o servidor mandar a página
  // atualizada (aí `initial` muda e volta a valer o dado do servidor).
  const [saved, setSaved] = useState<{ from: TeamMember; data: TeamMember } | null>(null);
  const member = saved?.from === initial ? saved.data : initial;
  const email = member.email ?? "";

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
      setSaved({ from: initial, data: { ...member, ...draft } });
      // O nome e a foto também aparecem no header.
      if (isOwnProfile(user, original.email)) await refreshUser();
      // O endereço da página vem do nome; a página é lida de novo no servidor.
      const newSlug = generateSlug(draft.name);
      if (newSlug !== generateSlug(initial.name)) router.replace(`/team/${newSlug}`);
      else router.refresh();
    },
  });
  const canEdit = canEditMember(user, email);
  const draft = canEdit ? edit.draft : null;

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
          <InactiveMemberWrapper inactive={member.is_active === false}>
            <TeamMemberProfile member={member} />
          </InactiveMemberWrapper>
        )}
      </Container>

      {draft && <EditBar edit={edit} label={`${member.name}'s profile`} />}
    </Box>
  );
}
