"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ActionIcon, Avatar, Box, Menu, Text, UnstyledButton } from "@mantine/core";
import {
  IconLogout,
  IconSettings,
  IconUser,
  IconUserCircle,
} from "@tabler/icons-react";
import { useAuth } from "@/components/auth/AuthContext";

const SIZE = 36;

// Enquanto a edição não chega nas páginas do site (WAIS-24), o perfil e as
// ações de admin ainda ficam no editor antigo.
const profileHref = (email: string) =>
  `/editor/edit-content/team/${encodeURIComponent(email)}`;
const ADMIN_HREF = "/editor";

/** Ícone da header: leva ao login ou, com sessão, mostra a foto e o menu da conta. */
export default function UserMenu({ iconColor }: { iconColor: string }) {
  const { user, isAdmin, loading, logout } = useAuth();
  const pathname = usePathname();

  // Reserva o espaço pra header não "pular" enquanto a sessão carrega.
  if (loading) return <Box w={SIZE} h={SIZE} />;

  if (!user) {
    // Já está no login: clicar de novo só perderia a página de onde a pessoa veio.
    if (pathname === "/login") return <Box w={SIZE} h={SIZE} />;

    return (
      <ActionIcon
        component={Link}
        // A página atual vai junto, pra pessoa voltar a ela depois de entrar.
        href={`/login?next=${encodeURIComponent(pathname)}`}
        variant="transparent"
        // Discreto de propósito: só os membros do lab usam.
        className="opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100"
        size={SIZE}
        color={iconColor}
        aria-label="Entrar (membros do AISE)"
        title="Entrar (membros do AISE)"
      >
        <IconUserCircle size={26} stroke={1.5} />
      </ActionIcon>
    );
  }

  return (
    // zIndex acima da header fixa (1000)
    <Menu position="bottom-end" shadow="md" zIndex={1100}>
      <Menu.Target>
        <UnstyledButton aria-label="Menu do usuário" style={{ borderRadius: "50%" }}>
          <Avatar
            src={user.picture}
            // Sem foto, mostra as iniciais.
            name={user.name || user.email}
            alt={user.name || user.email}
            size={SIZE}
            radius="xl"
            color="var(--primary)"
            variant="filled"
            // O servidor de fotos do Google recusa requisições com Referer.
            imageProps={{ referrerPolicy: "no-referrer" }}
          />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label maw={260}>
          <Text size="sm" truncate>
            {user.name || user.email}
          </Text>
          <Text size="xs">{isAdmin ? "Admin" : "Membro"}</Text>
        </Menu.Label>
        <Menu.Divider />
        <Menu.Item
          component={Link}
          href={profileHref(user.email)}
          leftSection={<IconUser size={16} />}
        >
          Meu perfil
        </Menu.Item>
        {isAdmin && (
          <Menu.Item
            component={Link}
            href={ADMIN_HREF}
            leftSection={<IconSettings size={16} />}
          >
            Painel admin
          </Menu.Item>
        )}
        <Menu.Item leftSection={<IconLogout size={16} />} onClick={logout}>
          Sair
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
