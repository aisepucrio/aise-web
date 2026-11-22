"use client";

import { useEffect, useState } from "react";
import { Card, Group, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconShieldLock, IconX } from "@tabler/icons-react";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { useAuth } from "@/components/editor/AuthContext";

interface UserRow {
  email: string;
  role: "admin" | "user";
}

// Salva na hora (não faz parte do "Salvar" do perfil): o papel vive numa rota
// só de admin, separada do formulário que o próprio membro também edita.
export default function AdminRoleToggle({ email }: { email: string }) {
  const { user } = useAuth();
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [saving, setSaving] = useState(false);

  const isSelf = user?.email.toLowerCase() === email.toLowerCase();

  useEffect(() => {
    authFetchJson<{ users: UserRow[] }>("/api/editor/users")
      .then((data) => {
        const found = data.users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
        setRole(found?.role ?? null);
      })
      .catch(() => setRole(null));
  }, [email]);

  const handleChange = async (checked: boolean) => {
    const nextRole = checked ? "admin" : "user";
    setSaving(true);
    try {
      await authFetchJson("/api/editor/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: nextRole }),
      });
      setRole(nextRole);
      notifications.show({
        title: "Sucesso!",
        message: checked
          ? "Agora este membro é administrador"
          : "Este membro agora é usuário comum",
        color: "green",
        icon: <IconCheck />,
      });
    } catch (err) {
      notifications.show({
        title: "Erro",
        message: err instanceof Error ? err.message : "Erro ao atualizar papel",
        color: "red",
        icon: <IconX />,
      });
    } finally {
      setSaving(false);
    }
  };

  if (role === null) return null;

  return (
    <Card withBorder radius="lg" padding="sm">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          <IconShieldLock size={18} color="var(--primary)" />
          <Text size="sm">
            Acesso de administrador
            {isSelf && (
              <Text span size="xs" c="dimmed">
                {" "}
                (você não pode remover o seu próprio)
              </Text>
            )}
          </Text>
        </Group>
        <Switch
          checked={role === "admin"}
          onChange={(e) => handleChange(e.currentTarget.checked)}
          disabled={saving || isSelf}
          color="var(--primary)"
          label="Administrador"
          labelPosition="left"
        />
      </Group>
    </Card>
  );
}
