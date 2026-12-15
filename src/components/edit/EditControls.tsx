"use client";

import { ReactNode } from "react";
import { Alert, Box, Button, Group, List, Text } from "@mantine/core";
import { IconAlertCircle, IconPencil } from "@tabler/icons-react";
import type { EditMode } from "./useEditMode";
import classes from "./edit.module.css";

/** Botão que abre o modo de edição. Só renderizar para quem pode editar. */
export function EditButton({
  edit,
  children = "Edit",
}: {
  edit: Pick<EditMode<object>, "start" | "isStarting">;
  children?: ReactNode;
}) {
  return (
    <Button
      variant="white"
      color="var(--primary)"
      leftSection={<IconPencil size={18} />}
      onClick={edit.start}
      loading={edit.isStarting}
    >
      {children}
    </Button>
  );
}

/** Envolve o formulário: destaca os campos e trava tudo enquanto salva. */
export function EditableArea({
  isSaving,
  children,
}: {
  isSaving: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset className={classes.area} disabled={isSaving}>
      {children}
    </fieldset>
  );
}

/** Barra fixa no rodapé com Cancelar e Salvar, sempre à vista. */
export function EditBar({
  edit,
  label,
}: {
  edit: Pick<EditMode<object>, "cancel" | "save" | "isSaving" | "errors">;
  /** O que está sendo editado. Ex.: "Ana's profile". */
  label: string;
}) {
  return (
    <Box className={classes.bar} role="region" aria-label="Editing">
      {edit.errors.length > 0 && (
        <Alert
          color="red"
          icon={<IconAlertCircle size={18} />}
          title="Fix before saving"
          mb="sm"
          role="alert"
        >
          <List size="sm" mah={140} style={{ overflowY: "auto" }}>
            {edit.errors.map((error) => (
              <List.Item key={error}>{error.replace(/^✖\s*/, "")}</List.Item>
            ))}
          </List>
        </Alert>
      )}
      <Group justify="space-between" gap="sm">
        <Text size="sm" fw={600} style={{ flex: "1 1 240px" }}>
          Editing {label}. Changes only apply after you save.
        </Text>
        <Group gap="sm" wrap="nowrap">
          <Button variant="default" onClick={edit.cancel} disabled={edit.isSaving}>
            Cancel
          </Button>
          <Button color="var(--primary)" onClick={edit.save} loading={edit.isSaving}>
            Save
          </Button>
        </Group>
      </Group>
    </Box>
  );
}
