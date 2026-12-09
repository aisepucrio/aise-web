import { NextRequest, NextResponse } from "next/server";
import { validateGoogleLogin } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";
import { setSessionCookie } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Login: verifica o ID token do Google uma vez e troca por uma sessão JWT
 * própria de 30 dias no cookie HttpOnly (o token do Google expira em ~1h).
 */
export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json({ error: "ID token required" }, { status: 400 });
    }

    const session = await validateGoogleLogin(idToken);
    if (!session) {
      return NextResponse.json({ error: "Invalid or unauthorized user" }, { status: 401 });
    }

    const response = NextResponse.json({ email: session.email, role: session.role });
    await setSessionCookie(response, session.userId);
    return response;
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error("Auth verification error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
