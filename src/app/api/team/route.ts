import { NextRequest, NextResponse } from "next/server";
import { listTeamMembers, upsertTeamMember } from "@shared/db";
import { validateMemberBeforeUpdate } from "@/lib/validations";
import { getEditorSession, requireUser } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";
import { signContentImages } from "@/lib/sign-content-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Rota compartilhada entre o site público e o editor:
// - site público (logado ou não): só os ativos
// - editor (?scope=editor), admin: todos os membros (inclusive inativos)
// - editor (?scope=editor), usuário comum: só o próprio registro (edição
//   restrita ao próprio perfil, conforme WAIS17)
export async function GET(request: NextRequest) {
  try {
    const session = await getEditorSession(request);
    const team = await listTeamMembers(
      session?.role === "admin"
        ? {}
        : session
          ? { email: session.email }
          : { onlyActive: true },
    );
    // A data de nascimento é dado pessoal e o site não usa: só vai no editor.
    const visible = session
      ? team
      : team.map((member) => ({ ...member, birthday: undefined }));
    return NextResponse.json(
      { team: await signContentImages(visible) },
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
    const body = data?.member || data;
    if (typeof body?.email !== "string" || !body.email.trim()) {
      return NextResponse.json({ error: "Email obrigatório" }, { status: 400 });
    }
    const member = { ...body, email: body.email.trim().toLowerCase() };
    const isNew = data.isNew === true;
    const originalEmail = String(data.originalItemId || member.email).trim();
    const isOwnProfile = originalEmail.toLowerCase() === session.email.toLowerCase();

    // WAIS17: backend valida a identidade real da sessão (nunca confia em
    // email vindo do corpo da requisição) antes de aceitar a escrita.
    if (session.role !== "admin") {
      if (isNew) {
        return NextResponse.json(
          { error: "Apenas administradores podem cadastrar novos membros" },
          { status: 403 },
        );
      }
      if (!isOwnProfile) {
        return NextResponse.json(
          { error: "Você só pode editar o seu próprio perfil" },
          { status: 403 },
        );
      }
    }

    // O email do perfil é o mesmo do login: trocar o próprio tiraria o acesso
    // da pessoa. Um admin pode corrigir o email de outra pessoa.
    if (!isNew && isOwnProfile && member.email !== originalEmail.toLowerCase()) {
      return NextResponse.json(
        {
          error:
            "Você não pode mudar o próprio email, porque é com ele que você entra no editor. Peça a outro administrador.",
        },
        { status: 403 },
      );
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
