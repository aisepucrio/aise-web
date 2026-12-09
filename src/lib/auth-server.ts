// Server-side auth: o Google só confirma QUEM é o usuário no login (ID token
// verificado uma vez); a partir daí vale a sessão JWT própria (src/lib/session.ts).
// O QUE ele pode fazer vem sempre do banco (Team_Members.role). Usado tanto
// pelas rotas exclusivas do editor quanto pelas rotas de conteúdo
// compartilhadas (que usam getSession pra decidir entre a visão de admin e a
// visão pública).

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OAuth2Client } from "google-auth-library";
import { findUserByEmail, findUserById } from "@shared/db";
import { SESSION_COOKIE, readSessionToken } from "@/lib/session";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const DEV_MODE = process.env.DEV_MODE === "true";
const DEV_SESSION: UserSession = {
  userId: 0,
  email: "debug@localhost",
  role: "admin",
};

export interface UserSession {
  userId: number;
  email: string;
  role: "user" | "admin";
}

async function verifyGoogleToken(
  idToken: string,
): Promise<{ email: string; emailVerified: boolean } | null> {
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email) return null;

    return {
      email: payload.email,
      emailVerified: Boolean(payload.email_verified),
    };
  } catch (error) {
    console.error("Falha na verificação do token:", error);
    return null;
  }
}

/** Login: valida o ID token do Google e acha o membro cadastrado com esse email. */
export async function validateGoogleLogin(
  idToken: string,
): Promise<UserSession | null> {
  if (!idToken) return null;

  const googleData = await verifyGoogleToken(idToken);
  if (!googleData || !googleData.emailVerified) return null;

  const user = await findUserByEmail(googleData.email);
  if (!user) return null;

  return { userId: user.id, email: user.email, role: user.role };
}

async function sessionFromToken(
  token: string | undefined,
): Promise<UserSession | null> {
  if (DEV_MODE) return DEV_SESSION;

  const userId = token ? await readSessionToken(token) : null;
  if (userId === null) return null;

  // Excluído depois do login = sem sessão, mesmo com o token ainda válido.
  const user = await findUserById(userId);
  return user ? { userId: user.id, email: user.email, role: user.role } : null;
}

/** Resolves the current session from the request, or null if there isn't one. Only throws if SESSION_SECRET is missing. */
export function getSession(request: NextRequest): Promise<UserSession | null> {
  return sessionFromToken(request.cookies.get(SESSION_COOKIE)?.value);
}

/** Same as getSession, for Server Components (which have cookies(), not a request). */
export async function getSessionFromCookies(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  return sessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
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
