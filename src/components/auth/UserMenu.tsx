"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ActionIcon, Avatar, Box, Menu, UnstyledButton } from "@mantine/core";
import { IconLogout, IconUserCircle } from "@tabler/icons-react";
import { useAuth } from "@/components/auth/AuthContext";

const SIZE = 36;

/** Ícone da header: leva ao login ou, com sessão, mostra a foto e o menu de sair. */
export default function UserMenu({ iconColor }: { iconColor: string }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();

  // Reserva o espaço pra header não "pular" enquanto a sessão carrega.
  if (loading) return <Box w={SIZE} h={SIZE} />;

  if (!user) {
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
            alt={user.email}
            size={SIZE}
            radius="xl"
            color="var(--primary)"
            variant="filled"
            // O servidor de fotos do Google recusa requisições com Referer.
            imageProps={{ referrerPolicy: "no-referrer" }}
          >
            {user.email[0].toUpperCase()}
          </Avatar>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{user.email}</Menu.Label>
        <Menu.Item leftSection={<IconLogout size={16} />} onClick={logout}>
          Logout
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
