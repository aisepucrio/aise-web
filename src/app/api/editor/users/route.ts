import { NextRequest, NextResponse } from "next/server";
import {
  listUsers,
  createUser,
  setUserRole,
  setUserActive,
  deleteUser,
  normalizeEmail,
} from "@shared/db";
import { validateNewUser } from "@/lib/validations";
import { requireAdmin } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Gestão de acesso ao editor (WAIS19) — tudo aqui é só pra admin. O papel
// (admin/user) fica fora do formulário de perfil (/api/team) de propósito:
// assim um usuário comum não consegue se promover editando o próprio perfil.

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof NextResponse) return error;
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const users = await listUsers();
    return NextResponse.json({ users }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    return errorResponse(error, "Erro ao listar usuários");
  }
}

/** Cria um usuário só com o email; o papel nasce `user`. */
export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    await requireAdmin(request);

    const data = await request.json();
    // Espaço sobrando e maiúsculas são comuns ao colar o email de uma mensagem.
    const email = typeof data?.email === "string" ? normalizeEmail(data.email) : "";
    const validation = validateNewUser({ email });
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors.join(", ") }, { status: 400 });
    }

    if (!(await createUser(email))) {
      return NextResponse.json(
        { error: "Já existe um usuário cadastrado com este email" },
        { status: 409 },
      );
    }
    return NextResponse.json({ success: true, message: "Usuário criado com sucesso" });
  } catch (error: unknown) {
    return errorResponse(error, "Erro ao criar usuário");
  }
}

/** Muda o papel (admin/user) ou a visibilidade no site (isActive) de um usuário. */
export async function PATCH(request: NextRequest) {
  try {
    requireCSRF(request);
    const session = await requireAdmin(request);

    const { email, role, isActive } = await request.json();
    if (typeof email !== "string" || !email.trim()) {
      return NextResponse.json({ error: "Email obrigatório" }, { status: 400 });
    }

    if (typeof isActive === "boolean") {
      const result = await setUserActive(email, isActive);
      if (result === "not_found") {
        return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
      }
      if (result === "empty_profile") {
        return NextResponse.json(
          { error: "O perfil ainda não foi preenchido, então não pode aparecer no site" },
          { status: 400 },
        );
      }
      return NextResponse.json({ success: true, message: "Visibilidade atualizada" });
    }

    if (role !== "admin" && role !== "user") {
      return NextResponse.json({ error: 'Papel deve ser "admin" ou "user"' }, { status: 400 });
    }
    // Garante que sempre sobra pelo menos um admin (quem está agindo).
    if (role !== "admin" && normalizeEmail(email) === session.email) {
      return NextResponse.json(
        { error: "Você não pode remover o seu próprio acesso de administrador" },
        { status: 400 },
      );
    }

    if (!(await setUserRole(email, role))) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Papel atualizado" });
  } catch (error: unknown) {
    return errorResponse(error, "Erro ao atualizar papel");
  }
}

/** Exclui o usuário (acesso + perfil). Não dá para excluir a si mesmo. */
export async function DELETE(request: NextRequest) {
  try {
    requireCSRF(request);
    const session = await requireAdmin(request);

    const data = await request.json().catch(() => ({}));
    const email = typeof data?.email === "string" ? normalizeEmail(data.email) : "";
    if (!email) {
      return NextResponse.json({ error: "Email obrigatório" }, { status: 400 });
    }
    // Mesmo motivo do PATCH: garante que sempre sobra pelo menos um admin.
    if (email === session.email) {
      return NextResponse.json(
        { error: "Você não pode excluir o seu próprio usuário" },
        { status: 400 },
      );
    }

    if (!(await deleteUser(email))) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Usuário excluído" });
  } catch (error: unknown) {
    return errorResponse(error, "Erro ao excluir usuário");
  }
}
