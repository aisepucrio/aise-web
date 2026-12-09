"use client";

import { useEffect, useState } from "react";
import { Card, Group, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconEye, IconX } from "@tabler/icons-react";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";

interface UserRow {
  email: string;
  name: string;
  is_active: boolean;
}

// Mesmo esquema do AdminRoleToggle: salva na hora, fora do "Salvar" do
// perfil. Inativo some do site público, mas continua podendo logar no editor.
export default function ActiveMemberToggle({ email }: { email: string }) {
  const [user, setUser] = useState<UserRow | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetchJson<{ users: UserRow[] }>("/api/editor/users")
      .then((data) => {
        const found = data.users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
        setUser(found ?? null);
      })
      .catch(() => setUser(null));
  }, [email]);

  const handleChange = async (checked: boolean) => {
    setSaving(true);
    try {
      await authFetchJson("/api/editor/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, isActive: checked }),
      });
      setUser((current) => (current ? { ...current, is_active: checked } : current));
      notifications.show({
        title: "Sucesso!",
        message: checked
          ? "Este membro agora aparece no site"
          : "Este membro não aparece mais no site",
        color: "green",
        icon: <IconCheck />,
      });
    } catch (err) {
      notifications.show({
        title: "Erro",
        message: err instanceof Error ? err.message : "Erro ao atualizar visibilidade",
        color: "red",
        icon: <IconX />,
      });
    } finally {
      setSaving(false);
    }
  };

  if (user === null) return null;

  // Sem nome = perfil nunca preenchido; ativar mostraria um card vazio no site.
  const profileEmpty = !user.name;

  return (
    <Card withBorder radius="lg" padding="sm">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          <IconEye size={18} color="var(--primary)" />
          <Text size="sm">
            Visível no site público
            {profileEmpty && (
              <Text span size="xs" c="dimmed">
                {" "}
                (o perfil ainda não foi preenchido)
              </Text>
            )}
          </Text>
        </Group>
        <Switch
          checked={user.is_active}
          onChange={(e) => handleChange(e.currentTarget.checked)}
          disabled={saving || profileEmpty}
          color="var(--primary)"
          label="Ativo"
          labelPosition="left"
        />
      </Group>
    </Card>
  );
}
