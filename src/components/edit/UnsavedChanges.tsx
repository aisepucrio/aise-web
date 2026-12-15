"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, Group, Modal, Text } from "@mantine/core";

// Avisa antes de a pessoa perder uma edição não salva. O App Router não tem um
// evento de "vai sair da página", então cada saída é tratada do seu jeito:
// - recarregar, fechar a aba ou ir para outro site: beforeunload (aviso do navegador)
// - links do site: o clique é interceptado aqui, sem mexer em cada link
// - botão Voltar do navegador: uma entrada repetida no histórico segura a página
// - ações em código (router.push, sair da conta): usar `guard` do useLeaveGuard

interface UnsavedChangesContextType {
  guard: (action: () => void) => void;
  setDiscard: (discard: (() => void) | null) => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextType | null>(null);

function useUnsavedChangesContext() {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error("Precisa estar dentro de UnsavedChangesProvider");
  }
  return context;
}

/** `guard(acao)`: executa a ação, pedindo confirmação se houver edição não salva. */
export function useLeaveGuard() {
  return useUnsavedChangesContext().guard;
}

/** Liga o aviso enquanto `dirty`; `onDiscard` roda se a pessoa decidir sair. */
export function useUnsavedChanges(dirty: boolean, onDiscard: () => void) {
  const { setDiscard } = useUnsavedChangesContext();
  const onDiscardRef = useRef(onDiscard);

  useEffect(() => {
    onDiscardRef.current = onDiscard;
  });

  useEffect(() => {
    if (!dirty) return;
    setDiscard(() => onDiscardRef.current());
    return () => setDiscard(null);
  }, [dirty, setDiscard]);
}

/** A entrada atual do histórico é a repetida que segura o botão Voltar? */
const isHistoryTrap = () => Boolean(window.history.state?.unsavedChangesTrap);

/** O destino de um clique que sairia da página atual, ou null se não for o caso. */
function getInternalDestination(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  // Abrir em outra aba não perde a edição.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;

  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return null;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return null;

  const url = new URL(link.href);
  const { origin, pathname, search } = window.location;
  if (url.origin !== origin) return null; // beforeunload cuida
  if (url.pathname === pathname && url.search === search) return null;
  return url.pathname + url.search + url.hash;
}

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [discard, setDiscardState] = useState<{ run: () => void } | null>(null);
  const [pending, setPending] = useState<{ run: () => void } | null>(null);
  /** Há uma entrada repetida desta página no topo do histórico. */
  const hasHistoryTrap = useRef(false);
  /** O próximo popstate é de um `history.back()` nosso, não da pessoa. */
  const isSkippingTrap = useRef(false);
  const dirty = discard !== null;

  const setDiscard = useCallback(
    (run: (() => void) | null) => setDiscardState(run && { run }),
    [],
  );

  const guard = useCallback(
    (action: () => void) => {
      if (dirty) setPending({ run: action });
      else action();
    },
    [dirty],
  );

  useEffect(() => {
    hasHistoryTrap.current = isHistoryTrap();
  }, [pathname]);

  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const destination = getInternalDestination(event);
      if (!destination) return;
      event.preventDefault();
      event.stopPropagation();
      setPending({ run: () => router.push(destination) });
    };

    // Na captura da window: roda antes do clique do <Link> do Next.
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty, router]);

  useEffect(() => {
    const addTrap = () => {
      window.history.pushState(
        { ...window.history.state, unsavedChangesTrap: true },
        "",
        window.location.href,
      );
      hasHistoryTrap.current = true;
    };
    if (dirty && !hasHistoryTrap.current) addTrap();

    // Voltar consome só a entrada repetida, e a página continua aberta.
    const onPopState = () => {
      if (isSkippingTrap.current) {
        isSkippingTrap.current = false;
        hasHistoryTrap.current = false;
        return;
      }
      // Voltou de outra página para a repetida: pula para a original, igual a ela.
      if (isHistoryTrap()) {
        isSkippingTrap.current = true;
        window.history.back();
        return;
      }
      if (!hasHistoryTrap.current) return;
      hasHistoryTrap.current = false;
      if (!dirty) {
        window.history.back(); // nada a perder: volta de verdade
        return;
      }
      addTrap();
      setPending({
        run: () => {
          hasHistoryTrap.current = false;
          window.history.go(-2);
        },
      });
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [dirty]);

  const leave = () => {
    setPending(null);
    discard?.run();
    pending?.run();
  };

  return (
    <UnsavedChangesContext.Provider value={{ guard, setDiscard }}>
      {children}
      <Modal
        opened={pending !== null}
        onClose={() => setPending(null)}
        title="Leave without saving?"
        centered
        radius="lg"
        zIndex={1200} // acima da header fixa
      >
        <Text size="sm">
          You have unsaved changes. If you leave now, they will be lost.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={leave}>
            Leave without saving
          </Button>
          <Button color="var(--primary)" onClick={() => setPending(null)} data-autofocus>
            Keep editing
          </Button>
        </Group>
      </Modal>
    </UnsavedChangesContext.Provider>
  );
}
