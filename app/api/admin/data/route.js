import { NextResponse } from "next/server";
import { getServiceClient, TABELA } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function autorizado(request) {
  const senhaConfigurada = process.env.ADMIN_PASSWORD;
  if (!senhaConfigurada) return false;
  const header = request.headers.get("x-admin-password") || "";
  return header === senhaConfigurada;
}

export async function GET(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(TABELA)
      .select("*")
      .order("escola", { ascending: true })
      .order("criado_em", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, registros: data || [] });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Exclusão de um registro (opcional, usado pelo painel do administrador)
export async function DELETE(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID não informado." }, { status: 400 });
  }
  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(TABELA).delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
