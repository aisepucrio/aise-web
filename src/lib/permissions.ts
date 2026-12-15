// Quem vê o botão Editar. É só conforto visual: quem decide de verdade é a
// API, que confere a sessão e o papel no banco a cada gravação.

interface CurrentUser {
  email: string;
  role: "user" | "admin";
}

export function isOwnProfile(user: CurrentUser | null, email: string): boolean {
  return user?.email.toLowerCase() === email.toLowerCase();
}

/** O membro edita só o próprio perfil; o admin, o de qualquer pessoa. */
export function canEditMember(user: CurrentUser | null, email: string): boolean {
  return user?.role === "admin" || isOwnProfile(user, email);
}
