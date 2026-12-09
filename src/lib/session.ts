// Sessão do editor: JWT assinado (HS256) no cookie HttpOnly, no esquema de
// "stateless session" do guia de autenticação do Next.js. O token só carrega
// o id do membro; email e papel são lidos do banco a cada request, então
// trocar o papel ou excluir o usuário vale na hora.

import "server-only";
import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "auth-token";

const SESSION_DAYS = 30;
const SESSION_MAX_AGE_SECONDS = SESSION_DAYS * 24 * 60 * 60;

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET não configurado");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecretKey());
}

/** Id do membro dono do token, ou null se o token é inválido ou expirou. */
export async function readSessionToken(token: string): Promise<number | null> {
  // Fora do try: sem SESSION_SECRET tem que dar erro, não "deslogado".
  const key = getSecretKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    const userId = Number(payload.sub);
    return Number.isInteger(userId) ? userId : null;
  } catch {
    return null;
  }
}

/** Grava um token novo, que vale 30 dias a partir de agora. */
export async function setSessionCookie(
  response: NextResponse,
  userId: number,
): Promise<void> {
  response.cookies.set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
}
