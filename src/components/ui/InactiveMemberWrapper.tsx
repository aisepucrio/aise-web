"use client";

import type { ReactNode } from "react";
import { Badge, Box, Tooltip } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";

// A API só devolve membros inativos para admin, então "inativo" aqui já
// significa que quem está vendo é admin: o card fica apagado e o selo explica.
export function InactiveMemberWrapper({
  inactive,
  children,
}: {
  inactive?: boolean;
  children: ReactNode;
}) {
  if (!inactive) return <>{children}</>;

  return (
    <Box pos="relative">
      <Box style={{ opacity: 0.5, filter: "grayscale(1)" }}>{children}</Box>
      <Tooltip
        label="This member is inactive. You can see them because you are an admin."
        multiline
        w={260}
        withArrow
        events={{ hover: true, focus: true, touch: true }}
      >
        <Badge
          pos="absolute"
          top={8}
          right={8}
          color="gray"
          variant="filled"
          leftSection={<IconInfoCircle size={14} />}
          style={{ zIndex: 1, cursor: "help" }}
        >
          Inactive
        </Badge>
      </Tooltip>
    </Box>
  );
}
