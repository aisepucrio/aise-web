//editContentPage              -> Pagina teste com mudança de edição / alteração dos itens do JSON
//Pagina de Edicao do Conteudo

"use client";

import { useParams } from "next/navigation";
import { TeamMemberData } from "@/lib/types";
import { Center, Text, Stack, Box, Divider } from "@mantine/core";
import { EXAMPLE_TEAM_MEMBER } from "@/lib/examples";
import {
  validateMemberData,
  validateMemberEmailUnchanged,
} from "@/lib/validations";
import { useEditPage } from "@/components/editor/useEditPage";
import { EditPageLayout } from "@/components/editor/EditPageLayout";
import { PersonCard } from "@/components/ui";
import { TeamMemberListItem } from "@/components/ui";
import { TeamMemberGridItem } from "@/components/ui";
import { TeamMemberProfile } from "@/components/ui";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { RequireAuth, useAuth } from "@/components/auth/AuthContext";
import TeamFormEditor from "@/components/editor/edit-content/TeamFormEditor";
import AdminRoleToggle from "@/components/editor/AdminRoleToggle";
import DeleteUserButton from "@/components/editor/DeleteUserButton";

export default function EditContentPage() {
  const params = useParams();
  const personId = decodeURIComponent(params?.personid as string);
  const { isAdmin, user } = useAuth();
  // O email do perfil é o mesmo do login: ninguém troca o próprio, só um admin
  // corrige o de outra pessoa (o servidor aplica a mesma regra).
  const isOwnProfile = user?.email.toLowerCase() === personId.toLowerCase();

  const {
    jsonText,
    setJsonText,
    isLoading,
    isSaving,
    isNewItem,
    jsonError,
    //editMode="json"    -> antes
    editMode, // agora desestruturado do hook
    //setEditMode={() => {}} // função vazia no JSX    -> antes
    setEditMode, // agora desestruturado do hook
    parsedData,
    validation,
    lastSaved,
    isAutoSaving,
    updateField, // foi criado, e como os outros, foi desestruturado do hook
    handleSave,
    handleReset,
  } = useEditPage<TeamMemberData>({
    itemId: personId,
    itemType: "membro",
    apiEndpoint: "/api/team",
    exampleData: EXAMPLE_TEAM_MEMBER,
    fetchItem: async (id) => {
      const data = await authFetchJson("/api/team?scope=editor");
      const members = data.team || [];
      const member = members.find(
        (m: any) => m.email.toLowerCase() === id.toLowerCase(),
      );
      return member || null;
    },
    validate: validateMemberData,
    validateExisting: (data, id) =>
      isOwnProfile
        ? validateMemberEmailUnchanged(data, id)
        : { valid: true, errors: [] },
    requiresManualSave: (data, id) =>
      data.email.trim().toLowerCase() !== id.toLowerCase(),
    isNewItemId: (id) => id === "new" || !id || id === "undefined",
    getItemUrl: (data) =>
      `/editor/edit-content/team/${encodeURIComponent(data.email.trim().toLowerCase())}`,
  });

  return (
    <RequireAuth>
      <EditPageLayout
        title="Editor de Perfil"
        subtitle={`${
          isNewItem ? "Novo perfil" : "Editando perfil existente"
        }: ${personId}`}
        isLoading={isLoading}
        isNewItem={isNewItem}
        newItemMessage="Novo Perfil"
        newItemWarning="IMPORTANTE: Certifique-se de usar um email válido e único! Após salvar, não será possível alterar o email."
        jsonText={jsonText}
        setJsonText={setJsonText}
        jsonError={jsonError}
        editMode={editMode} // incluido, agora esta dinâmico agora
        setEditMode={setEditMode} // incluido, agora esta dinâmico agora
        validation={validation}
        onSave={handleSave}
        onReset={handleReset}
        isSaving={isSaving}
        lastSaved={lastSaved}
        isAutoSaving={isAutoSaving}
        formEditor={
          // novo bloco incluido (formEditor), para o formulário
          parsedData ? (
            <Stack gap="md">
              {isAdmin && !isNewItem && <AdminRoleToggle email={personId} />}
              {isAdmin && !isNewItem && <DeleteUserButton email={personId} />}
              <TeamFormEditor
                data={parsedData}
                onChange={updateField}
                emailLocked={!isNewItem && isOwnProfile}
              />
            </Stack>
          ) : null
        }
        // display ja existente. Não foi alterado.
        preview={
          parsedData ? (
            <Stack gap="lg">
              <Box>
                <Text size="sm" fw={600} c="dimmed" mb="xs">
                  Página de Perfil Completo
                </Text>
                <TeamMemberProfile member={parsedData} />
              </Box>
              <Divider />

              <Box>
                <Text size="sm" fw={600} c="dimmed" mb="xs">
                  PersonCard (carrossel / página de time)
                </Text>
                <Center>
                  <PersonCard
                    key={`person-card-1-${parsedData.imageUrl}`}
                    name={parsedData.name}
                    position={parsedData.position}
                    imageUrl={parsedData.imageUrl}
                    description={parsedData.description}
                    cardWidth={240}
                  />
                  <PersonCard
                    key={`person-card-2-${parsedData.imageUrl}`}
                    name={parsedData.name}
                    position={parsedData.position}
                    imageUrl={parsedData.imageUrl}
                    description={parsedData.description}
                    cardWidth={240}
                    roles={parsedData.knowledge?.slice(0, 2)}
                  />
                </Center>
              </Box>

              <Divider />

              <Box>
                <Text size="sm" fw={600} c="dimmed" mb="xs">
                  Lista de Membros - Vizualização desktop
                </Text>
                <Center>
                  <Box style={{ width: "35%" }}>
                    <TeamMemberListItem
                      key={`member-horizontal-${parsedData.imageUrl}`}
                      member={parsedData}
                    />
                  </Box>
                </Center>
              </Box>

              <Divider />

              <Box>
                <Text size="sm" fw={600} c="dimmed" mb="xs">
                  Lista de Membros - Vizualização mobile
                </Text>
                <Center>
                  <Box style={{ width: "35%" }}>
                    <TeamMemberGridItem
                      key={`member-vertical-${parsedData.imageUrl}`}
                      member={parsedData}
                    />
                  </Box>
                </Center>
              </Box>
            </Stack>
          ) : (
            <Center h={400}>
              <Text c="dimmed">
                JSON inválido - corrija os erros para ver o preview
              </Text>
            </Center>
          )
        }
      />
    </RequireAuth>
  );
}
