"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Card, Group, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconEye, IconShieldLock, IconX } from "@tabler/icons-react";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";
import { useAuth } from "@/components/editor/AuthContext";

interface UserRow {
  email: string;
  name: string;
  role: "admin" | "user";
  is_active: boolean;
}

// Controles de admin na página de perfil: papel (admin/user) e visibilidade
// no site. Salvam na hora, fora do "Salvar" do perfil, porque vivem numa rota
// só de admin, separada do formulário que o próprio membro também edita.
export default function UserAccessControls({ email }: { email: string }) {
  const { user: currentUser } = useAuth();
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

  if (user === null) return null;

  const isSelf = currentUser?.email.toLowerCase() === email.toLowerCase();
  // Sem nome = perfil nunca preenchido; ativar mostraria um card vazio no site.
  const profileEmpty = !user.name;

  const saveChange = async (
    body: { role: UserRow["role"] } | { isActive: boolean },
    updated: Partial<UserRow>,
    successMessage: string,
  ) => {
    setSaving(true);
    try {
      await authFetchJson("/api/editor/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...body }),
      });
      setUser({ ...user, ...updated });
      notifications.show({
        title: "Sucesso!",
        message: successMessage,
        color: "green",
        icon: <IconCheck />,
      });
    } catch (err) {
      notifications.show({
        title: "Erro",
        message: err instanceof Error ? err.message : "Erro ao atualizar usuário",
        color: "red",
        icon: <IconX />,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SettingSwitchCard
        icon={<IconShieldLock size={18} color="var(--primary)" />}
        text="Acesso de administrador"
        hint={isSelf ? "você não pode remover o seu próprio" : undefined}
        switchLabel="Administrador"
        checked={user.role === "admin"}
        disabled={saving || isSelf}
        onChange={(checked) =>
          saveChange(
            { role: checked ? "admin" : "user" },
            { role: checked ? "admin" : "user" },
            checked
              ? "Agora este membro é administrador"
              : "Este membro agora é usuário comum",
          )
        }
      />
      <SettingSwitchCard
        icon={<IconEye size={18} color="var(--primary)" />}
        text="Visível no site público"
        hint={profileEmpty ? "o perfil ainda não foi preenchido" : undefined}
        switchLabel="Ativo"
        checked={user.is_active}
        disabled={saving || profileEmpty}
        onChange={(checked) =>
          saveChange(
            { isActive: checked },
            { is_active: checked },
            checked
              ? "Este membro agora aparece no site"
              : "Este membro não aparece mais no site",
          )
        }
      />
    </>
  );
}

interface SettingSwitchCardProps {
  icon: ReactNode;
  text: string;
  /** Motivo de o switch estar travado, mostrado ao lado do texto. */
  hint?: string;
  switchLabel: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

function SettingSwitchCard({
  icon,
  text,
  hint,
  switchLabel,
  checked,
  disabled,
  onChange,
}: SettingSwitchCardProps) {
  return (
    <Card withBorder radius="lg" padding="sm">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          {icon}
          <Text size="sm">
            {text}
            {hint && (
              <Text span size="xs" c="dimmed">
                {` (${hint})`}
              </Text>
            )}
          </Text>
        </Group>
        <Switch
          checked={checked}
          onChange={(e) => onChange(e.currentTarget.checked)}
          disabled={disabled}
          color="var(--primary)"
          label={switchLabel}
          labelPosition="left"
        />
      </Group>
    </Card>
  );
}
