/**
 * Lê um caminho vindo da URL (?next=, ?from=) e só o devolve se for do próprio
 * site. Um link com endereço de fora não pode usar o nosso site para levar a
 * pessoa a outro lugar. Sem caminho válido, devolve a home.
 *
 * `blocked`: prefixos que não fazem sentido como destino (ex.: a própria página).
 */
export function safeSitePath(value: string | null, blocked: string[] = []): string {
  if (!value) return "/";
  try {
    const url = new URL(value, window.location.origin);
    const isOurs =
      url.origin === window.location.origin &&
      !url.pathname.startsWith("//") && // "//site.com" também é endereço de fora
      !blocked.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
    return isOurs ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}
