// Sessão do editor: JWT assinado (HS256) no cookie HttpOnly, no esquema de
// "stateless session" do guia de autenticação do Next.js. O token carrega
// o id do membro e a foto do Google; email e papel são lidos do banco a cada request, então
// trocar o papel ou excluir o usuário vale na hora.

import "server-only";
import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "auth-token";

const MIN_SECRET_LENGTH = 32;
const SESSION_DAYS = 30;
const SESSION_MAX_AGE_SECONDS = SESSION_DAYS * 24 * 60 * 60;

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `A chave de sessão (SESSION_SECRET ou JWT_SECRET) precisa ter pelo menos ${MIN_SECRET_LENGTH} caracteres`,
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: number, picture?: string): Promise<string> {
  return new SignJWT(picture ? { picture } : {})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecretKey());
}

/** Id do membro dono do token, ou null se o token é inválido ou expirou. */
export async function readSessionIdentity(token: string) {
  // Fora do try: sem SESSION_SECRET tem que dar erro, não "deslogado".
  const key = getSecretKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      requiredClaims: ["sub", "exp"],
    });
    const userId = Number(payload.sub);
    return Number.isSafeInteger(userId) && userId > 0
      ? { userId, picture: typeof payload.picture === "string" ? payload.picture : undefined }
      : null;
  } catch {
    return null;
  }
}

/** Grava um token novo, que vale 30 dias a partir de agora. */
export async function setSessionCookie(
  response: NextResponse,
  userId: number,
  picture?: string,
): Promise<void> {
  response.cookies.set(SESSION_COOKIE, await createSessionToken(userId, picture), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
}

/** Cookies de 24h emitidos antes da unificação são renovados no formato novo. */
export async function readPreviousSession(token: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
      issuer: "aise-web",
      requiredClaims: ["sub", "exp"],
    });
    if (!payload.sub?.includes("@")) return null;
    return { email: payload.sub, picture: typeof payload.picture === "string" ? payload.picture : undefined };
  } catch {
    return null;
  }
}
