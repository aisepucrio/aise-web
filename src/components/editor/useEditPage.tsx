"use client";

/**
 * Hook genérico das páginas de edição (Team, Tools e Researches): carrega o
 * item, mantém o JSON editado, valida e salva (no botão ou automaticamente).
 */

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconX } from "@tabler/icons-react";
import { authFetchJson } from "@/components/editor/lib/auth-fetch";

const SESSION_EXPIRED_ID = "session-expired";

/** Avisa (uma vez só) que a sessão venceu; retorna false se o erro for outro. */
function notifySessionExpired(error: unknown): boolean {
  if ((error as { status?: number })?.status !== 401) return false;
  notifications.show({
    id: SESSION_EXPIRED_ID,
    title: "Sua sessão venceu",
    message:
      "As alterações não estão sendo salvas. Não feche esta página: entre de novo pelo site em outra aba, volte aqui e clique em salvar.",
    color: "red",
    icon: <IconX />,
    autoClose: false,
  });
  return true;
}

// Salva sozinho depois que o usuário passa esse tempo sem editar.
const AUTOSAVE_DELAY_MS = 8000;

type ValidationResult = { valid: boolean; errors: string[] };

export interface UseEditPageOptions<T> {
  /** ID do item sendo editado (email, tool id, research id) */
  itemId: string;

  /** Nome do tipo de item para mensagens ("membro", "tool", "research") */
  itemType: string;

  /** Endpoint da API usado para salvar ("/api/team", "/api/tools", etc) */
  apiEndpoint: string;

  /** Dados de exemplo para novos items */
  exampleData: T;

  /** Busca o item existente; null se não existir */
  fetchItem: (itemId: string) => Promise<T | null>;

  /** Validação do formulário */
  validate: (data: T) => ValidationResult;

  /** Validação adicional para items já existentes */
  validateExisting?: (data: T, itemId: string) => ValidationResult;

  /** Indica se é um novo item baseado no ID */
  isNewItemId?: (itemId: string) => boolean;

  /** URL do item a partir dos dados (usada para redirecionar depois de salvar) */
  getItemUrl?: (data: T) => string;
}

export interface UseEditPageReturn<T> {
  jsonText: string;
  setJsonText: (text: string) => void;
  itemData: T | null;
  isLoading: boolean;
  isSaving: boolean;
  isNewItem: boolean;
  jsonError: string | null;
  editMode: "json" | "form";
  setEditMode: (mode: "json" | "form") => void;

  parsedData: T | null;
  validation: ValidationResult;

  lastSaved: Date | null;
  hasUnsavedChanges: boolean;

  updateField: (field: keyof T, value: unknown) => void;
  handleSave: () => Promise<void>;
  handleReset: () => void;
}

export function useEditPage<T>({
  itemId,
  itemType,
  apiEndpoint,
  exampleData,
  fetchItem,
  validate,
  validateExisting,
  isNewItemId = (id) => id === "new" || id.startsWith("new-"),
  getItemUrl,
}: UseEditPageOptions<T>): UseEditPageReturn<T> {
  const router = useRouter();

  const [jsonText, setJsonText] = useState("");
  // JSON que o servidor já tem (o carregado ou o último salvo): o que for
  // diferente disso é alteração pendente.
  const [savedText, setSavedText] = useState("");
  const [itemData, setItemData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isNewItem, setIsNewItem] = useState(false);
  const [editMode, setEditMode] = useState<"json" | "form">("form");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  // Evita dois saves ao mesmo tempo (o botão e o automático).
  const savingRef = useRef(false);

  // Carrega os dados do item
  useEffect(() => {
    const loadItemData = async () => {
      setIsLoading(true);
      try {
        const isNew = isNewItemId(itemId);
        const item = isNew ? exampleData : await fetchItem(itemId);
        if (!item) {
          throw new Error(`${itemType} não encontrado`);
        }

        const text = JSON.stringify(item, null, 2);
        setItemData(item);
        setJsonText(text);
        setSavedText(text);
        setIsNewItem(isNew);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        notifications.show({
          title: "Erro",
          message: `Erro ao carregar dados. Redirecionando...`,
          color: "red",
        });
        setTimeout(() => router.push("/editor"), 2000);
      } finally {
        setIsLoading(false);
      }
    };

    if (itemId) {
      loadItemData();
    }
  }, [itemId, itemType, exampleData, fetchItem, isNewItemId, router]);

  const parsedData = useMemo<T | null>(() => {
    try {
      return JSON.parse(jsonText) as T;
    } catch {
      return null;
    }
  }, [jsonText]);

  const jsonError =
    parsedData === null && jsonText.trim() !== "" ? "JSON inválido" : null;

  const validation = useMemo<ValidationResult>(() => {
    if (!parsedData) return { valid: false, errors: ["JSON inválido"] };

    const baseValidation = validate(parsedData);
    if (isNewItem || !validateExisting) return baseValidation;

    const existingValidation = validateExisting(parsedData, itemId);
    return {
      valid: baseValidation.valid && existingValidation.valid,
      errors: [...baseValidation.errors, ...existingValidation.errors],
    };
  }, [parsedData, validate, validateExisting, isNewItem, itemId]);

  const hasUnsavedChanges = !isLoading && jsonText !== savedText;

  // Email/id trocado muda a URL do item: aí só o botão salva, porque ele
  // redireciona para a URL nova.
  const identityChanged = Boolean(
    getItemUrl &&
      itemData &&
      parsedData &&
      getItemUrl(parsedData) !== getItemUrl(itemData),
  );

  const save = async ({ isAutosave }: { isAutosave: boolean }) => {
    if (savingRef.current) return;

    if (!parsedData || !validation.valid) {
      // No automático o badge "Inválido" já avisa; só o botão mostra o erro.
      if (!isAutosave) {
        notifications.show({
          title: "Erro de Validação",
          message: validation.errors.join(", "),
          color: "red",
          icon: <IconX />,
        });
      }
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    const sentText = jsonText;

    try {
      const result = await authFetchJson(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsedData,
          isNew: isNewItem,
          originalItemId: itemId,
        }),
      });

      // O que foi digitado durante o envio continua pendente.
      notifications.hide(SESSION_EXPIRED_ID);
      setSavedText(sentText);
      setLastSaved(new Date());

      if (!isAutosave) {
        notifications.show({
          title: "Sucesso!",
          message: result.message || `${itemType} salvo com sucesso`,
          color: "green",
          icon: <IconCheck />,
        });

        if (getItemUrl) {
          router.push(getItemUrl(parsedData));
        } else if (isNewItem) {
          setIsNewItem(false);
        }
      }
    } catch (error) {
      if (notifySessionExpired(error)) return;
      notifications.show({
        title: isAutosave ? "Erro no salvamento automático" : "Erro",
        message:
          error instanceof Error
            ? error.message
            : "Erro ao salvar dados. Tente novamente.",
        color: "red",
        icon: <IconX />,
      });
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  // Salvamento automático: cada edição reinicia a contagem, então só salva
  // quando o usuário para de editar. Item novo só é criado pelo botão.
  useEffect(() => {
    if (!hasUnsavedChanges || isNewItem || identityChanged) return;

    const timer = setTimeout(
      () => save({ isAutosave: true }),
      AUTOSAVE_DELAY_MS,
    );
    return () => clearTimeout(timer);
    // `save` é recriada a cada render; o timer só deve reiniciar quando o
    // texto (ou o que já foi salvo) muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jsonText, savedText, hasUnsavedChanges, isNewItem, identityChanged]);

  // Fechar a aba ou recarregar com alterações pendentes pede confirmação.
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [hasUnsavedChanges]);

  // Atualiza um campo específico (modo formulário)
  const updateField = (field: keyof T, value: unknown) => {
    if (!parsedData) return;
    setJsonText(JSON.stringify({ ...parsedData, [field]: value }, null, 2));
  };

  const handleSave = () => save({ isAutosave: false });

  // Volta para os dados de exemplo, mantendo o id/email do item
  const handleReset = () => {
    const current = itemData as { id?: string; email?: string } | null;
    const resetData = {
      ...exampleData,
      ...(current && { id: current.id, email: current.email }),
    };
    setJsonText(JSON.stringify(resetData, null, 2));
    notifications.show({
      title: "Resetado",
      message: "Dados resetados para exemplo (ID mantido)",
      color: "blue",
    });
  };

  return {
    jsonText,
    setJsonText,
    itemData,
    isLoading,
    isSaving,
    isNewItem,
    jsonError,
    editMode,
    setEditMode,
    parsedData,
    validation,
    lastSaved,
    hasUnsavedChanges,
    updateField,
    handleSave,
    handleReset,
  };
}
