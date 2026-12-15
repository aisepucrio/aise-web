"use client";

import { useState } from "react";
import { notifications } from "@mantine/notifications";
import type { ValidationResult } from "@/lib/validations";
import { useUnsavedChanges } from "./UnsavedChanges";

interface UseEditModeOptions<T> {
  /** Busca os dados completos para editar (o site público recebe menos campos). */
  load: () => Promise<T>;
  validate: (draft: T) => ValidationResult;
  /** Grava na API. Se lançar erro, a edição continua aberta com o que foi digitado. */
  save: (draft: T, original: T) => Promise<void>;
}

export interface EditMode<T> {
  /** Cópia em edição; null fora do modo de edição. */
  draft: T | null;
  isStarting: boolean;
  isSaving: boolean;
  /** Problemas que impediram o último salvamento. */
  errors: string[];
  start: () => Promise<void>;
  setField: <K extends keyof T>(field: K, value: T[K]) => void;
  cancel: () => void;
  save: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if ((error as { status?: number })?.status === 401) {
    return "Your session has expired. Sign in again in another tab, then come back here and click Save.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

/**
 * Modo de edição de uma página: começa com uma cópia dos dados, e só `save`
 * chama a API. `cancel` descarta a cópia, então a página volta ao original.
 */
export function useEditMode<T extends object>({
  load,
  validate,
  save,
}: UseEditModeOptions<T>): EditMode<T> {
  const [original, setOriginal] = useState<T | null>(null);
  const [draft, setDraft] = useState<T | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isDirty =
    draft !== null && JSON.stringify(draft) !== JSON.stringify(original);

  const close = () => {
    setDraft(null);
    setOriginal(null);
    setShowValidation(false);
    setSaveError(null);
  };
  useUnsavedChanges(isDirty, close);

  const start = async () => {
    setIsStarting(true);
    try {
      const data = await load();
      setOriginal(data);
      setDraft(data);
    } catch (error) {
      notifications.show({
        title: "Could not start editing",
        message: getErrorMessage(error),
        color: "red",
      });
    } finally {
      setIsStarting(false);
    }
  };

  const handleSave = async () => {
    if (!draft || !original) return;
    if (!isDirty) return close();

    setSaveError(null);
    setShowValidation(true);
    if (!validate(draft).valid) return;

    setIsSaving(true);
    try {
      await save(draft, original);
      close();
      notifications.show({ message: "Changes saved", color: "green" });
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  // Depois da primeira tentativa, a lista some conforme a pessoa corrige.
  const validationErrors =
    draft && showValidation ? validate(draft).errors : [];

  return {
    draft,
    isStarting,
    isSaving,
    errors: saveError ? [...validationErrors, saveError] : validationErrors,
    start,
    setField: (field, value) =>
      setDraft((current) => current && { ...current, [field]: value }),
    cancel: close,
    save: handleSave,
  };
}
