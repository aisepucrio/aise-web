import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth-server";
import { SESSION_COOKIE, setSessionCookie } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Retorna a sessão atual a partir do cookie HttpOnly (ou do bypass de DEV_MODE).
 * O editor chama essa rota ao abrir, então é aqui que a sessão é renovada:
 * cada visita gera um token novo que vale mais 30 dias.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);

    if (!session) {
      const response = NextResponse.json({ error: "Not authenticated" }, { status: 401 });
      response.cookies.delete(SESSION_COOKIE);
      return response;
    }

    const response = NextResponse.json({ email: session.email, role: session.role });
    // DEV_MODE não tem membro de verdade (userId 0), então não há o que renovar.
    if (session.userId > 0) {
      await setSessionCookie(response, session.userId);
    }
    return response;
  } catch (error: unknown) {
    console.error("Session check error:", error);
    return NextResponse.json({ error: "Session validation failed" }, { status: 500 });
  }
}
