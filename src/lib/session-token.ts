// Token de sessão do próprio app (JWT assinado com JWT_SECRET). O token do
// Google só é usado uma vez, no login, pra confirmar quem é a pessoa; depois
// disso a sessão é esta aqui, com a duração que a gente escolhe.
//
// O token diz apenas QUEM é o usuário. O papel (admin/user) fica de fora de
// propósito: é lido do banco a cada requisição (auth-server.ts), então
// excluir ou rebaixar alguém vale na hora, sem esperar o token vencer.

import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "auth-token";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24; // 1 dia

const ALGORITHM = "HS256";
const ISSUER = "aise-web";
const MIN_SECRET_LENGTH = 32;

export interface SessionIdentity {
  email: string;
  /** Foto da conta Google, se houver. */
  picture?: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET ausente ou curto demais (mínimo de ${MIN_SECRET_LENGTH} caracteres)`,
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken({
  email,
  picture,
}: SessionIdentity): Promise<string> {
  return new SignJWT(picture ? { picture } : {})
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(email)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

/** Retorna a identidade do token, ou null se ele for inválido ou estiver vencido. */
export async function verifySessionToken(
  token: string,
): Promise<SessionIdentity | null> {
  // Fora do try: chave mal configurada é erro do servidor, não token inválido.
  const key = getSecretKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      requiredClaims: ["sub", "exp"],
    });
    if (!payload.sub) return null;
    return {
      email: payload.sub,
      picture: typeof payload.picture === "string" ? payload.picture : undefined,
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
  });
}
