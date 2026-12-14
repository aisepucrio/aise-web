import { NextRequest, NextResponse } from "next/server";
import { listTools, upsertTool, Prisma } from "@shared/db";
import { validateToolBeforeUpdate } from "@/lib/validations";
import { getEditorSession, requireUser } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";
import { signContentImages } from "@/lib/sign-content-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getEditorSession(request);
    // WAIS17: no editor (?scope=editor) qualquer usuário logado (admin ou
    // não) vê tudo; o site público é filtrado pra só os ativos.
    const tools = await listTools(session ? {} : { onlyActive: true });
    return NextResponse.json(
      { tools: await signContentImages(tools) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error: unknown) {
    console.error("Error reading tools:", error);
    return NextResponse.json({ error: "Tools data not found" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    await requireUser(request);

    const data = await request.json();
    const validation = validateToolBeforeUpdate(data);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors.join(", ") }, { status: 400 });
    }

    const { isNew, originalItemId } = data;
    if (typeof isNew !== "boolean" || (!isNew && originalItemId !== data.id)) {
      return NextResponse.json({ error: "Informe a operação e mantenha o ID original na edição." }, { status: 400 });
    }
    await upsertTool(data, isNew);

    return NextResponse.json({
      success: true,
      message: isNew ? "Tool criado com sucesso" : "Tool atualizado com sucesso",
    });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return NextResponse.json({ error: "Este ID já está cadastrado." }, { status: 409 });
      if (error.code === "P2025") return NextResponse.json({ error: "Cadastro não encontrado." }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : "Erro ao salvar tool";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
