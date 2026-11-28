"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Group, Modal, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconTrash, IconX } from "@tabler/icons-react";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { useAuth } from "@/components/editor/AuthContext";

// Só para admin, na página de perfil. Exclui o usuário de vez (acesso ao
// editor + perfil no site); não aparece no perfil do próprio admin.
export default function DeleteUserButton({ email }: { email: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (user?.email.toLowerCase() === email.toLowerCase()) return null;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await authFetchJson("/api/editor/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      notifications.show({
        title: "Usuário excluído",
        message: `${email} foi removido do editor e do site`,
        color: "green",
        icon: <IconCheck />,
      });
      setConfirmOpen(false);
      router.push("/editor");
    } catch (err) {
      notifications.show({
        title: "Erro",
        message: err instanceof Error ? err.message : "Erro ao excluir usuário",
        color: "red",
        icon: <IconX />,
      });
      setDeleting(false);
    }
  };

  return (
    <>
      <Card withBorder radius="lg" padding="sm">
        <Group justify="space-between" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            <IconTrash size={18} color="var(--mantine-color-red-6)" />
            <Text size="sm">Excluir usuário</Text>
          </Group>
          <Button
            size="xs"
            variant="outline"
            color="red"
            onClick={() => setConfirmOpen(true)}
          >
            Excluir
          </Button>
        </Group>
      </Card>

      <Modal
        opened={confirmOpen}
        onClose={() => !deleting && setConfirmOpen(false)}
        title="Excluir usuário"
        radius="lg"
      >
        <Stack gap="md">
          <Text size="sm">
            Tem certeza que deseja excluir <b>{email}</b>?
          </Text>
          <Text size="sm" c="dimmed">
            A pessoa perde o acesso ao editor e o perfil dela some do site,
            junto com os vínculos com researches e tools. Essa ação não pode
            ser desfeita.
          </Text>
          <Group justify="flex-end">
            <Button
              variant="outline"
              color="var(--primary)"
              onClick={() => setConfirmOpen(false)}
              disabled={deleting}
            >
              Cancelar
            </Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>
              Excluir
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
