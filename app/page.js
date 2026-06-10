"use client";

import { useState } from "react";
import HabilidadePicker from "@/components/HabilidadePicker";
import { HABILIDADES_CHS, HABILIDADES_COMPUTACAO, AREAS } from "@/lib/bncc";

const AREA_CHS = "Ciências Humanas e Sociais Aplicadas";

const VAZIO = {
  tipo_registro: "Formação",
  tema: "",
  data_evento: "",
  escola: "",
  funcao: "",
  nome: "",
  email: "",
  componente_area: "",
  series_anos: "",
  turmas: "",
  habilidades_bncc_texto: "",
  observacoes: "",
};

export default function Page() {
  const [form, setForm] = useState(VAZIO);
  const [chsSel, setChsSel] = useState([]);
  const [compSel, setCompSel] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState(null);

  const ehCHS = form.componente_area === AREA_CHS;

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  function resolver(codigos, fonte) {
    return codigos
      .map((c) => fonte.find((i) => i.codigo === c))
      .filter(Boolean)
      .map((i) => ({ codigo: i.codigo, descricao: i.descricao }));
  }

  async function enviar(e) {
    e.preventDefault();
    setMsg(null);

    if (!form.nome.trim() || !form.escola.trim()) {
      setMsg({ tipo: "err", texto: "Preencha pelo menos o Nome e a Escola/Instituição." });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setEnviando(true);
    const payload = {
      ...form,
      habilidades_bncc: ehCHS ? resolver(chsSel, HABILIDADES_CHS) : [],
      habilidades_computacao: resolver(compSel, HABILIDADES_COMPUTACAO),
      // quando não for CHS, o campo de habilidades é preenchido manualmente em habilidades_bncc_texto
    };

    try {
      const r = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Erro ao salvar.");

      setMsg({ tipo: "ok", texto: "Cadastro salvo com sucesso. Você pode registrar outro participante." });
      // mantém dados do evento (tipo/tema/data/escola) para agilizar vários cadastros seguidos
      setForm((f) => ({
        ...VAZIO,
        tipo_registro: f.tipo_registro,
        tema: f.tema,
        data_evento: f.data_evento,
        escola: f.escola,
      }));
      setChsSel([]);
      setCompSel([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setMsg({ tipo: "err", texto: err.message });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="wrap">
      <div className="intro">
        <h2 className="display">Cadastro de participantes</h2>
        <p>
          Registre os professores e demais participantes das formações e informes
          conduzidos pela equipe técnica de currículo. Os dados ficam armazenados com
          segurança e podem ser consultados e exportados pelo administrador.
        </p>
      </div>

      {msg && <div className={"banner " + (msg.tipo === "ok" ? "ok" : "err")}>{msg.texto}</div>}

      <form className="card" onSubmit={enviar}>
        {/* Evento */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">01</span>
            <h3>Sobre o encontro</h3>
          </div>
          <div className="grid">
            <div className="field full">
              <label>Tipo de registro</label>
              <div className="segmented">
                {["Formação", "Informe"].map((t) => (
                  <label key={t} className={form.tipo_registro === t ? "active" : ""}>
                    <input
                      type="radio"
                      name="tipo"
                      checked={form.tipo_registro === t}
                      onChange={() => set("tipo_registro", t)}
                    />
                    {t}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <label>Tema / assunto</label>
              <input type="text" value={form.tema} onChange={(e) => set("tema", e.target.value)} placeholder="Ex.: BNCC e itinerários formativos" />
            </div>
            <div className="field">
              <label>Data do encontro</label>
              <input type="date" value={form.data_evento} onChange={(e) => set("data_evento", e.target.value)} />
            </div>
          </div>
        </div>

        {/* Participante */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">02</span>
            <h3>Identificação do participante</h3>
          </div>
          <div className="grid">
            <div className="field">
              <label>Escola / Instituição <span className="req">*</span></label>
              <input type="text" value={form.escola} onChange={(e) => set("escola", e.target.value)} placeholder="Nome da escola" required />
              <span className="hint">As listas para download são separadas por este campo.</span>
            </div>
            <div className="field">
              <label>Função</label>
              <input type="text" value={form.funcao} onChange={(e) => set("funcao", e.target.value)} placeholder="Ex.: Professor(a), Coordenador(a)" />
            </div>
            <div className="field">
              <label>Nome completo <span className="req">*</span></label>
              <input type="text" value={form.nome} onChange={(e) => set("nome", e.target.value)} required />
            </div>
            <div className="field">
              <label>E-mail</label>
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="opcional" />
            </div>
          </div>
        </div>

        {/* Atuação */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">03</span>
            <h3>Componente e turmas</h3>
          </div>
          <div className="grid">
            <div className="field">
              <label>Componente / Área</label>
              <select value={form.componente_area} onChange={(e) => set("componente_area", e.target.value)}>
                <option value="">Selecione…</option>
                {AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Séries / Anos</label>
              <input type="text" value={form.series_anos} onChange={(e) => set("series_anos", e.target.value)} placeholder="Ex.: 1ª e 2ª série" />
            </div>
            <div className="field full">
              <label>Turmas</label>
              <input type="text" value={form.turmas} onChange={(e) => set("turmas", e.target.value)} placeholder="Ex.: 1A, 1B, 2C" />
            </div>
          </div>
        </div>

        {/* Habilidades BNCC */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">04</span>
            <h3>Habilidades da BNCC (códigos/descritores)</h3>
          </div>
          {ehCHS ? (
            <>
              <p className="hint" style={{ marginTop: 0, marginBottom: 10 }}>
                Selecione as habilidades de Ciências Humanas e Sociais Aplicadas trabalhadas no encontro.
              </p>
              <HabilidadePicker
                items={HABILIDADES_CHS}
                selected={chsSel}
                onChange={setChsSel}
                searchPlaceholder="Buscar por código (EM13CHS…) ou palavra…"
              />
            </>
          ) : (
            <div className="field">
              <label>Habilidades trabalhadas</label>
              <span className="hint">
                Para Ciências Humanas e Sociais Aplicadas, selecione o componente acima para abrir o menu de seleção.
                Para as demais áreas, informe aqui as habilidades (códigos e descritores) manualmente.
              </span>
              <textarea
                value={form.habilidades_bncc_texto}
                onChange={(e) => set("habilidades_bncc_texto", e.target.value)}
                placeholder="Digite os códigos e descritores das habilidades trabalhadas…"
              />
            </div>
          )}
        </div>

        {/* Computação */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">05</span>
            <h3>Habilidades da BNCC da Computação</h3>
          </div>
          <p className="hint" style={{ marginTop: 0, marginBottom: 10 }}>
            Eixo transversal — disponível para qualquer área. Selecione as habilidades de Computação contempladas (opcional).
          </p>
          <HabilidadePicker
            items={HABILIDADES_COMPUTACAO}
            selected={compSel}
            onChange={setCompSel}
            searchPlaceholder="Buscar por código (EI/EF/EM…CO) ou palavra…"
          />
        </div>

        {/* Observações */}
        <div className="section">
          <div className="section-head">
            <span className="section-num">06</span>
            <h3>Observações</h3>
          </div>
          <div className="field">
            <textarea value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} placeholder="Anotações adicionais (opcional)" />
          </div>
        </div>

        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={enviando}>
            {enviando ? "Salvando…" : "Salvar cadastro"}
          </button>
          <span className="hint">Os campos do encontro são mantidos para registrar vários participantes em sequência.</span>
        </div>
      </form>

      <p className="foot">
        Dados armazenados de forma persistente. Acesso e exportação restritos ao administrador.
      </p>
    </main>
  );
}
