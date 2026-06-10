"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ---------------------------------------------------------------------------
// Constantes e helpers
// ---------------------------------------------------------------------------
const COLUNAS = [
  ["data_evento", "Data do encontro"],
  ["tipo_registro", "Tipo"],
  ["tema", "Tema"],
  ["escola", "Escola"],
  ["funcao", "Função"],
  ["nome", "Nome"],
  ["email", "E-mail"],
  ["componente_area", "Componente/Área"],
  ["series_anos", "Séries/Anos"],
  ["turmas", "Turmas"],
  ["habilidades_bncc_fmt", "Habilidades BNCC"],
  ["habilidades_computacao_fmt", "Habilidades Computação"],
  ["observacoes", "Observações"],
  ["criado_em_fmt", "Cadastrado em"],
];

function fmtHabilidades(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return "";
  return arr.map((h) => `${h.codigo} — ${h.descricao}`).join(" | ");
}

function codHabilidades(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return "";
  return arr.map((h) => h.codigo).join(", ");
}

function paraLinha(r) {
  const bncc = fmtHabilidades(r.habilidades_bncc);
  return {
    data_evento: r.data_evento || "",
    tipo_registro: r.tipo_registro || "",
    tema: r.tema || "",
    escola: r.escola || "",
    funcao: r.funcao || "",
    nome: r.nome || "",
    email: r.email || "",
    componente_area: r.componente_area || "",
    series_anos: r.series_anos || "",
    turmas: r.turmas || "",
    habilidades_bncc_fmt: bncc || r.habilidades_bncc_texto || "",
    habilidades_computacao_fmt: fmtHabilidades(r.habilidades_computacao),
    observacoes: r.observacoes || "",
    criado_em_fmt: r.criado_em ? new Date(r.criado_em).toLocaleString("pt-BR") : "",
  };
}

function csvDe(registros) {
  const head = COLUNAS.map(([, t]) => t);
  const linhas = registros.map((r) => {
    const l = paraLinha(r);
    return COLUNAS.map(([k]) => {
      const v = String(l[k] ?? "");
      return '"' + v.replace(/"/g, '""') + '"';
    }).join(";");
  });
  return "﻿" + [head.join(";"), ...linhas].join("\r\n");
}

function baixar(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

function nomeArquivo(s) {
  return (s || "sem-escola")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function abaSegura(s, usados) {
  let base = (s || "Sem escola").replace(/[:\\/?*\[\]]/g, " ").slice(0, 28).trim() || "Escola";
  let nome = base, n = 2;
  while (usados.has(nome)) { nome = base.slice(0, 25) + " (" + n++ + ")"; }
  usados.add(nome);
  return nome;
}

// ---------------------------------------------------------------------------
// Agrupamento por área
// ---------------------------------------------------------------------------
function agruparPorArea(lista) {
  const m = new Map();
  for (const r of lista) {
    const area = (r.componente_area || "").trim() || "Sem área definida";
    if (!m.has(area)) m.set(area, []);
    m.get(area).push(r);
  }
  return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
}

// ---------------------------------------------------------------------------
// Geração de PDF
// ---------------------------------------------------------------------------
const COR_HEADER = [30, 80, 160];   // azul SRE
const COR_AREA   = [240, 245, 255]; // fundo leve por seção de área

function construirPDF(porEscola) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const dataGeracao = new Date().toLocaleString("pt-BR");

  let primeiraEscola = true;

  for (const [escola, lista] of porEscola) {
    if (!primeiraEscola) doc.addPage();
    primeiraEscola = false;

    // --- Cabeçalho da escola ---
    doc.setFillColor(...COR_HEADER);
    doc.rect(0, 0, largura, 18, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(escola, 10, 12);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(`Gerado em ${dataGeracao}`, largura - 10, 12, { align: "right" });
    doc.setTextColor(0, 0, 0);

    let cursorY = 24;

    const porArea = agruparPorArea(lista);

    for (const [area, regs] of porArea) {
      // --- Título da área ---
      if (cursorY > 170) {
        doc.addPage();
        cursorY = 15;
      }

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 80, 160);
      doc.text(`▸ ${area}`, 10, cursorY);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      cursorY += 4;

      const linhas = regs.map((r) => [
        r.nome || "",
        r.funcao || "",
        r.series_anos || "",
        r.turmas || "",
        codHabilidades(r.habilidades_bncc) || (r.habilidades_bncc_texto || ""),
        codHabilidades(r.habilidades_computacao),
        r.tipo_registro || "",
        r.data_evento || "",
        r.tema || "",
        r.observacoes || "",
      ]);

      autoTable(doc, {
        startY: cursorY,
        head: [[
          "Nome", "Função", "Séries/Anos", "Turmas",
          "Habilidades BNCC", "Comp.",
          "Tipo", "Data", "Tema", "Observações",
        ]],
        body: linhas,
        styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
        headStyles: { fillColor: COR_HEADER, textColor: 255, fontStyle: "bold", fontSize: 7 },
        alternateRowStyles: { fillColor: [248, 250, 255] },
        columnStyles: {
          0: { cellWidth: 38 },  // Nome
          1: { cellWidth: 26 },  // Função
          2: { cellWidth: 20 },  // Séries
          3: { cellWidth: 16 },  // Turmas
          4: { cellWidth: 48 },  // Hab BNCC
          5: { cellWidth: 20 },  // Comp
          6: { cellWidth: 18 },  // Tipo
          7: { cellWidth: 20 },  // Data
          8: { cellWidth: 40 },  // Tema
          9: { cellWidth: "auto" }, // Obs
        },
        margin: { left: 10, right: 10 },
        didDrawPage: () => {},
      });

      cursorY = doc.lastAutoTable.finalY + 8;
    }
  }

  return doc;
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export default function Admin() {
  const [senha, setSenha] = useState("");
  const [autenticado, setAutenticado] = useState(false);
  const [registros, setRegistros] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  async function entrar(e) {
    e.preventDefault();
    setErro(null);
    await carregar(senha, true);
  }

  async function carregar(senhaUsar, primeiraVez) {
    setCarregando(true);
    setErro(null);
    try {
      const r = await fetch("/api/admin/data", {
        headers: { "x-admin-password": senhaUsar },
        cache: "no-store",
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Falha ao carregar.");
      setRegistros(data.registros);
      setAutenticado(true);
    } catch (err) {
      setErro(err.message);
      if (primeiraVez) setAutenticado(false);
    } finally {
      setCarregando(false);
    }
  }

  async function excluir(id) {
    if (!confirm("Excluir este registro definitivamente?")) return;
    try {
      const r = await fetch("/api/admin/data?id=" + encodeURIComponent(id), {
        method: "DELETE",
        headers: { "x-admin-password": senha },
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Falha ao excluir.");
      setRegistros((rs) => rs.filter((x) => x.id !== id));
    } catch (err) {
      alert(err.message);
    }
  }

  const porEscola = useMemo(() => {
    const m = new Map();
    for (const r of registros) {
      const k = r.escola || "Sem escola";
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [registros]);

  // --- CSV ---
  function baixarTudoCSV() {
    baixar("cadastros-todos.csv", csvDe(registros), "text/csv;charset=utf-8");
  }
  function baixarEscolaCSV(escola, lista) {
    baixar("cadastros-" + nomeArquivo(escola) + ".csv", csvDe(lista), "text/csv;charset=utf-8");
  }

  // --- Excel ---
  function baixarExcelPorEscola() {
    const wb = XLSX.utils.book_new();
    const usados = new Set();
    for (const [escola, lista] of porEscola) {
      const linhas = lista.map((r) => {
        const l = paraLinha(r);
        const obj = {};
        for (const [k, t] of COLUNAS) obj[t] = l[k];
        return obj;
      });
      const ws = XLSX.utils.json_to_sheet(linhas, { header: COLUNAS.map(([, t]) => t) });
      XLSX.utils.book_append_sheet(wb, ws, abaSegura(escola, usados));
    }
    XLSX.writeFile(wb, "cadastros-por-escola.xlsx");
  }

  // --- PDF ---
  function baixarTudoPDF() {
    const doc = construirPDF(porEscola);
    doc.save("cadastros-todos.pdf");
  }
  function baixarEscolaPDF(escola, lista) {
    const doc = construirPDF([[escola, lista]]);
    doc.save(`cadastros-${nomeArquivo(escola)}.pdf`);
  }

  // ---------------------------------------------------------------------------
  // Tela de login
  // ---------------------------------------------------------------------------
  if (!autenticado) {
    return (
      <main className="wrap">
        <div className="card login-card">
          <div className="section">
            <div className="section-head">
              <span className="section-num">●</span>
              <h3>Acesso do administrador</h3>
            </div>
            <form onSubmit={entrar}>
              <div className="field">
                <label>Senha</label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite a senha de administrador"
                  autoFocus
                />
              </div>
              {erro && <div className="banner err" style={{ marginTop: 12 }}>{erro}</div>}
              <div style={{ marginTop: 14 }}>
                <button className="btn btn-primary" type="submit" disabled={carregando}>
                  {carregando ? "Verificando…" : "Entrar"}
                </button>
              </div>
            </form>
          </div>
        </div>
        <p className="foot"><a href="/">← Voltar ao formulário de cadastro</a></p>
      </main>
    );
  }

  const totalEscolas = porEscola.length;
  const totalFormacoes = registros.filter((r) => r.tipo_registro === "Formação").length;
  const totalInformes = registros.filter((r) => r.tipo_registro === "Informe").length;

  // ---------------------------------------------------------------------------
  // Painel principal
  // ---------------------------------------------------------------------------
  return (
    <main className="wrap">
      <div className="intro">
        <h2 className="display">Painel do administrador</h2>
        <p>Consulte os cadastros e exporte as listas — agrupadas por escola e área.</p>
      </div>

      {erro && <div className="banner err">{erro}</div>}

      <div className="stat-row">
        <div className="stat"><div className="n">{registros.length}</div><div className="l">Participantes</div></div>
        <div className="stat"><div className="n">{totalEscolas}</div><div className="l">Escolas</div></div>
        <div className="stat"><div className="n">{totalFormacoes}</div><div className="l">Formações</div></div>
        <div className="stat"><div className="n">{totalInformes}</div><div className="l">Informes</div></div>
      </div>

      {/* Exportações gerais */}
      <div className="actions" style={{ borderRadius: 12, border: "1px solid var(--border)", marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={baixarExcelPorEscola} disabled={!registros.length}>
          Excel por escola
        </button>
        <button className="btn btn-primary" onClick={baixarTudoPDF} disabled={!registros.length}>
          PDF geral (todas as escolas)
        </button>
        <button className="btn btn-ghost" onClick={baixarTudoCSV} disabled={!registros.length}>
          CSV (todos)
        </button>
        <button className="btn btn-ghost" onClick={() => carregar(senha)}>
          {carregando ? "Atualizando…" : "Atualizar"}
        </button>
      </div>

      {registros.length === 0 && (
        <div className="card"><div className="section">Ainda não há cadastros registrados.</div></div>
      )}

      {/* Blocos por escola */}
      {porEscola.map(([escola, lista]) => {
        const porArea = agruparPorArea(lista);
        return (
          <div className="school-block" key={escola}>
            <div className="school-head">
              <span className="name">{escola}</span>
              <span className="count">{lista.length} {lista.length === 1 ? "participante" : "participantes"}</span>
              <span className="grow" />
              <button className="btn btn-primary btn-sm" onClick={() => baixarEscolaPDF(escola, lista)}>
                PDF por área
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => baixarEscolaCSV(escola, lista)}>
                CSV
              </button>
            </div>

            {/* Participantes agrupados por área */}
            {porArea.map(([area, regs]) => (
              <div key={area} style={{ marginBottom: 12 }}>
                <div style={{
                  padding: "6px 14px",
                  background: "var(--surface-2, #f0f5ff)",
                  borderLeft: "3px solid var(--accent, #1e50a0)",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--accent, #1e50a0)",
                }}>
                  {area} <span style={{ fontWeight: 400, color: "var(--text-2, #666)" }}>— {regs.length} {regs.length === 1 ? "participante" : "participantes"}</span>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Nome</th><th>Função</th><th>Séries</th><th>Turmas</th>
                        <th>Habilidades BNCC</th><th>Computação</th><th>Tema</th><th>Data</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {regs.map((r) => {
                        const codBncc = Array.isArray(r.habilidades_bncc) && r.habilidades_bncc.length
                          ? r.habilidades_bncc.map((h) => h.codigo).join(", ")
                          : (r.habilidades_bncc_texto || "");
                        const codComp = Array.isArray(r.habilidades_computacao)
                          ? r.habilidades_computacao.map((h) => h.codigo).join(", ")
                          : "";
                        return (
                          <tr key={r.id}>
                            <td>{r.nome}</td>
                            <td>{r.funcao || "—"}</td>
                            <td>{r.series_anos || "—"}</td>
                            <td>{r.turmas || "—"}</td>
                            <td className="codes">{codBncc || "—"}</td>
                            <td className="codes">{codComp || "—"}</td>
                            <td>{r.tema || "—"}</td>
                            <td>{r.data_evento || "—"}</td>
                            <td>
                              <button className="btn btn-ghost btn-sm" onClick={() => excluir(r.id)} title="Excluir">✕</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        );
      })}

      <p className="foot"><a href="/">← Voltar ao formulário de cadastro</a></p>
    </main>
  );
}
