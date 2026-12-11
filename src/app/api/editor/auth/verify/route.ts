import { NextRequest, NextResponse } from "next/server";
import { authenticateWithGoogle } from "@/lib/auth-server";
import { createSessionToken, setSessionCookie } from "@/lib/session-token";
import { requireCSRF } from "@/lib/csrf-protection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Login: verifica o ID token do Google (usado só aqui) e abre a sessão do
 * app, guardando o nosso próprio token no cookie HttpOnly.
 */
export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    const { idToken } = await request.json();

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json({ error: "ID token required" }, { status: 400 });
    }

    const session = await authenticateWithGoogle(idToken);
    if (!session) {
      return NextResponse.json({ error: "Invalid or unauthorized user" }, { status: 401 });
    }

    const response = NextResponse.json({ email: session.email, role: session.role });
    setSessionCookie(response, await createSessionToken(session));
    return response;
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error("Auth verification error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
