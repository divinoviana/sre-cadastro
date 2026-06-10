import { NextResponse } from "next/server";
import { getServiceClient, TABELA } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const nome = (body.nome || "").trim();
  const escola = (body.escola || "").trim();

  if (!nome || !escola) {
    return NextResponse.json(
      { error: "Informe ao menos o nome e a escola/instituição." },
      { status: 400 }
    );
  }

  const registro = {
    tipo_registro: (body.tipo_registro || "Formação").trim(),
    tema: (body.tema || "").trim() || null,
    data_evento: body.data_evento || null,
    escola,
    funcao: (body.funcao || "").trim() || null,
    nome,
    email: (body.email || "").trim() || null,
    componente_area: (body.componente_area || "").trim() || null,
    series_anos: (body.series_anos || "").trim() || null,
    turmas: (body.turmas || "").trim() || null,
    habilidades_bncc: Array.isArray(body.habilidades_bncc) ? body.habilidades_bncc : [],
    habilidades_computacao: Array.isArray(body.habilidades_computacao)
      ? body.habilidades_computacao
      : [],
    habilidades_bncc_texto: (body.habilidades_bncc_texto || "").trim() || null,
    observacoes: (body.observacoes || "").trim() || null,
  };

  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(TABELA).insert(registro);
    if (error) {
      return NextResponse.json({ error: "Não foi possível salvar: " + error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
