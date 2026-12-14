// Server-side auth: o Google só confirma QUEM é o usuário, uma vez, no login.
// Depois disso a sessão é o nosso próprio token (session-token.ts), e O QUE o
// usuário pode fazer vem do banco (Team_Members.role) a cada requisição.

import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { findUserAccess, syncLoginEmail } from "@shared/db";
import {
  SESSION_COOKIE,
  verifySessionToken,
  type SessionIdentity,
} from "@/lib/session-token";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Entra como admin sem login. Nunca vale em produção, mesmo se a variável
// for configurada lá por engano.
const DEV_MODE =
  process.env.DEV_MODE === "true" && process.env.NODE_ENV !== "production";
const DEV_SESSION: UserSession = {
  email: "debug@localhost",
  role: "admin",
};

export interface UserSession extends SessionIdentity {
  role: "user" | "admin";
  /** Nome do perfil no time, se já preenchido. */
  name?: string;
  /** Foto do perfil no time (banco); a header usa esta antes da do Google. */
  profileImageUrl?: string;
}

async function verifyGoogleToken(
  idToken: string,
): Promise<SessionIdentity | null> {
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) return null;

    return { email: payload.email.toLowerCase(), picture: payload.picture };
  } catch (error) {
    console.error("Falha na verificação do token:", error);
    return null;
  }
}

async function withRole(
  identity: SessionIdentity | null,
): Promise<UserSession | null> {
  if (!identity) return null;
  const access = await findUserAccess(identity.email);
  if (!access) return null;
  return {
    ...identity,
    role: access.role,
    name: access.name ?? undefined,
    profileImageUrl: access.imageUrl ?? undefined,
  };
}

/** Login: valida o ID token do Google e confere se o email está cadastrado. */
export async function authenticateWithGoogle(
  idToken: string,
): Promise<UserSession | null> {
  const identity = await verifyGoogleToken(idToken);
  if (!identity) return null;
  // Cadastro com outra pontuação de Gmail passa a usar o email do Google.
  await syncLoginEmail(identity.email);
  return withRole(identity);
}

/** Resolves the current session from the request, or null if there isn't one. */
export async function getSession(
  request: NextRequest,
): Promise<UserSession | null> {
  if (DEV_MODE) return DEV_SESSION;

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  return token ? withRole(await verifySessionToken(token)) : null;
}

/**
 * Sessão para as rotas de leitura compartilhadas com o site público: só conta
 * quando o editor pede a visão dele (?scope=editor). Sem isso, quem está
 * logado vê o site igual a qualquer visitante.
 */
export async function getEditorSession(
  request: NextRequest,
): Promise<UserSession | null> {
  const isEditor = request.nextUrl.searchParams.get("scope") === "editor";
  return isEditor ? getSession(request) : null;
}

/** Requires an authenticated session - returns it or throws 401. */
export async function requireUser(request: NextRequest): Promise<UserSession> {
  const session = await getSession(request);
  if (!session) {
    throw NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return session;
}

/** Requires an admin session - returns it or throws 401/403. */
export async function requireAdmin(request: NextRequest): Promise<UserSession> {
  const session = await requireUser(request);
  if (session.role !== "admin") {
    throw NextResponse.json(
      { error: "Acesso de administrador necessário" },
      { status: 403 },
    );
  }
  return session;
}
