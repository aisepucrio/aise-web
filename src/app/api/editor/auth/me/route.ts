import { NextRequest, NextResponse } from "next/server";
import { getSignedImageUrl } from "@shared/s3-images";
import { getSession, type UserSession } from "@/lib/auth-server";
import { SESSION_COOKIE, setSessionCookie } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Foto do perfil do time; se não tiver, a da conta Google. A do perfil fica no
 * S3 com link que expira em minutos, então é assinada de novo a cada chamada
 * (como em /api/team). Falha na foto não pode derrubar a sessão.
 */
async function getPicture(session: UserSession): Promise<string | undefined> {
  if (!session.profileImageUrl) return session.picture;
  try {
    return await getSignedImageUrl(session.profileImageUrl);
  } catch (error) {
    console.error("Erro ao assinar a foto do perfil:", error);
    return session.picture;
  }
}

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
          name: session.name,
          picture: await getPicture(session),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    if (session && session.userId > 0) {
      await setSessionCookie(response, session.userId, session.picture);
    }
    if (!session && request.cookies.has(SESSION_COOKIE)) {
      response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  } catch (error: unknown) {
    console.error("Session check error:", error);
    return NextResponse.json({ error: "Session validation failed" }, { status: 500 });
  }
}
