"use client";

import { useState } from "react";
import { IconUserCircle, IconCheck, IconX } from "@tabler/icons-react";
import { Button, Modal, Stack, TextInput, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import GenericHomePage from "./GenericHomePage";
import { useAuth } from "@/components/editor/AuthContext";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";

interface MemberListItem {
  email: string;
  name: string;
}

export default function TeamHomePage() {
  const { isAdmin } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [creating, setCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const closeCreate = () => {
    setCreateOpen(false);
    setNewEmail("");
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      await authFetchJson("/api/editor/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail.trim() }),
      });
      notifications.show({
        title: "Sucesso!",
        message: "Usuário criado — ele já pode logar e completar o próprio perfil",
        color: "green",
        icon: <IconCheck />,
      });
      closeCreate();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifications.show({
        title: "Erro",
        message: err instanceof Error ? err.message : "Erro ao criar usuário",
        color: "red",
        icon: <IconX />,
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack gap="md">
      <GenericHomePage<MemberListItem>
        key={refreshKey}
        title="Membros"
        icon={<IconUserCircle size={24} />}
        selectLabel="Selecione seu perfil"
        instructionText={
          isAdmin
            ? 'Selecione um membro na lista para editar o perfil, ou use "Criar usuário" ao lado da lista para cadastrar alguém novo só pelo email — a própria pessoa completa o perfil ao logar.'
            : "Edite seu próprio perfil abaixo."
        }
        selectAction={
          isAdmin && (
            <Button
              size="md"
              radius="md"
              variant="outline"
              color="var(--primary)"
              onClick={() => setCreateOpen(true)}
            >
              Criar usuário
            </Button>
          )
        }
        additionalInstructions="Não é possível mudar o email pelo editor. Se o seu email estiver incorreto, contate um administrador."
        apiEndpoint="/api/team?scope=editor"
        newItemValue="__NEW_MEMBER__"
        newItemLabel="+ Cadastrar novo membro"
        newItemRoute="/editor/edit-content/team/new"
        // Membro novo entra só pelo botão "Criar usuário" (WAIS19).
        allowNew={false}
        mapResponseToItems={(data) => {
          const team: MemberListItem[] = data.team || [];
          return team
            .filter((member) => member.email)
            .map((member) => ({
              name: member.name,
              email: member.email,
            }));
        }}
        getItemValue={(item) => item.email}
        getItemLabel={(item) =>
          item.name ? `${item.name} (${item.email})` : `${item.email} (perfil ainda não preenchido)`
        }
        getItemRoute={(value) =>
          `/editor/edit-content/team/${encodeURIComponent(value)}`
        }
      />

      <Modal
        opened={createOpen}
        onClose={closeCreate}
        title="Criar usuário"
        radius="lg"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            Use o email da conta Google que a pessoa vai usar para logar. Ela
            entra como usuário comum; para torná-la administradora, use a
            opção &quot;Administrador&quot; na página do perfil dela.
          </Text>
          <TextInput
            label="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="nome@gmail.com"
          />
          <Group justify="flex-end">
            <Button variant="outline" color="var(--primary)" onClick={closeCreate}>
              Cancelar
            </Button>
            <Button color="var(--primary)" onClick={handleCreate} loading={creating}>
              Criar
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
