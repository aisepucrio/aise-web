import { NextRequest, NextResponse } from "next/server";
import { listTeamMembers, normalizeEmail, upsertTeamMember } from "@shared/db";
import { validateMemberBeforeUpdate } from "@/lib/validations";
import { getSession, requireUser } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";
import { signContentImages } from "@/lib/sign-content-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Rota compartilhada entre o site público e o editor:
// - editor (?scope=editor): admin vê todos; usuário comum só o próprio (WAIS17)
// - site público com admin: também os inativos, que o site marca como tal;
//   perfis nunca preenchidos ficam de fora (sairiam como card vazio)
// - site público sem admin (logado ou não): só os ativos
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    const isEditorScope = request.nextUrl.searchParams.get("scope") === "editor";
    const isAdmin = session?.role === "admin";

    let filter: Parameters<typeof listTeamMembers>[0] = { onlyActive: true };
    if (isEditorScope && isAdmin) {
      filter = {};
    } else if (isEditorScope && session) {
      filter = { email: session.email };
    } else if (isAdmin) {
      filter = { onlyCompleted: true };
    }

    const team = await listTeamMembers(filter);
    return NextResponse.json(
      { team: await signContentImages(team) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error: unknown) {
    console.error("Error reading team:", error);
    return NextResponse.json({ error: "Team data not found" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    const session = await requireUser(request);

    const data = await request.json();
    const member = data.member || data;
    // Normaliza antes de validar e comparar com a sessão, que já vem normalizada.
    if (typeof member.email === "string") member.email = normalizeEmail(member.email);
    const isNew = data.isNew === true;
    const originalEmail = normalizeEmail(data.originalItemId || member.email);

    // WAIS17: backend valida a identidade real da sessão (nunca confia em
    // email vindo do corpo da requisição) antes de aceitar a escrita.
    if (session.role !== "admin") {
      if (isNew) {
        return NextResponse.json(
          { error: "Apenas administradores podem cadastrar novos membros" },
          { status: 403 },
        );
      }
      if (originalEmail !== session.email) {
        return NextResponse.json(
          { error: "Você só pode editar o seu próprio perfil" },
          { status: 403 },
        );
      }
      // O email é a identidade de login: trocar aqui mudaria quem consegue
      // entrar no editor com esse perfil, por isso só admin pode.
      if (member.email !== session.email) {
        return NextResponse.json(
          { error: "Você não pode alterar o seu email. Peça para um administrador" },
          { status: 403 },
        );
      }
    }

    const validation = validateMemberBeforeUpdate(member);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors.join(", ") }, { status: 400 });
    }

    await upsertTeamMember(member, isNew, originalEmail);

    return NextResponse.json({
      success: true,
      message: isNew ? "Membro adicionado" : "Membro atualizado",
    });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    const message = error instanceof Error ? error.message : "Erro ao salvar membro";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
