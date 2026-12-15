// Server-side auth: o Google só confirma QUEM é o usuário, uma vez, no login.
// Depois disso a sessão é o nosso próprio token (session.ts), e O QUE o
// usuário pode fazer vem do banco (Team_Members.role) a cada requisição.

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OAuth2Client } from "google-auth-library";
import { findUserById, findUserByEmail, syncLoginEmail } from "@shared/db";
import {
  SESSION_COOKIE,
  readSessionIdentity,
  readPreviousSession,
} from "@/lib/session";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const client = new OAuth2Client(googleClientId);

// Entra como admin sem login. Nunca vale em produção, mesmo se a variável
// for configurada lá por engano.
const DEV_MODE =
  process.env.DEV_MODE === "true" && process.env.NODE_ENV !== "production";
const DEV_SESSION: UserSession = {
  userId: 0,
  email: "debug@localhost",
  role: "admin",
};

interface SessionIdentity {
  email: string;
  picture?: string;
}

export interface UserSession extends SessionIdentity {
  userId: number;
  role: "user" | "admin";
  /** Nome do perfil no time, se já preenchido. */
  name?: string;
  /** Foto do perfil no time (banco); a header usa esta antes da do Google. */
  profileImageUrl?: string;
}

async function verifyGoogleToken(
  idToken: string,
): Promise<SessionIdentity | null> {
  if (!googleClientId) throw new Error("GOOGLE_CLIENT_ID não configurado");

  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: googleClientId,
    });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) return null;

    return { email: payload.email.toLowerCase(), picture: payload.picture };
  } catch (error) {
    console.error("Falha na verificação do token:", error);
    return null;
  }
}

/** Login: valida o ID token do Google e confere se o email está cadastrado. */
export async function authenticateWithGoogle(
  idToken: string,
): Promise<UserSession | null> {
  const identity = await verifyGoogleToken(idToken);
  if (!identity) return null;
  // Cadastro com outra pontuação de Gmail passa a usar o email do Google.
  await syncLoginEmail(identity.email);
  const member = await findUserByEmail(identity.email);
  return member && { ...member, picture: identity.picture };
}

/** Resolves the current session from the request, or null if there isn't one. */
export async function getSession(
  request: NextRequest,
): Promise<UserSession | null> {
  return sessionFromToken(request.cookies.get(SESSION_COOKIE)?.value);
}

async function sessionFromToken(token?: string): Promise<UserSession | null> {
  if (DEV_MODE) return DEV_SESSION;
  if (!token) return null;
  const identity = await readSessionIdentity(token);
  if (!identity) {
    const previous = await readPreviousSession(token);
    if (!previous) return null;
    const member = await findUserByEmail(previous.email);
    return member && { ...member, picture: previous.picture };
  }
  const member = await findUserById(identity.userId);
  return member && { ...member, picture: identity.picture };
}

export async function getSessionFromCookies(): Promise<UserSession | null> {
  return sessionFromToken((await cookies()).get(SESSION_COOKIE)?.value);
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
