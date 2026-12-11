import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth-server";
import { SESSION_COOKIE } from "@/lib/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Retorna o usuário da sessão atual, ou `user: null` se não houver. Não ter
 * sessão é o normal aqui (todo visitante do site passa por esta rota), por
 * isso não é 401.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    const response = NextResponse.json(
      {
        user: session && {
          email: session.email,
          role: session.role,
          // Foto do perfil do time; se ainda não tiver, a da conta Google.
          picture: session.profileImageUrl ?? session.picture,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    if (!session && request.cookies.has(SESSION_COOKIE)) {
      response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  } catch (error: unknown) {
    console.error("Session check error:", error);
    return NextResponse.json({ error: "Session validation failed" }, { status: 500 });
  }
}
