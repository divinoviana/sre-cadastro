"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";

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
  // BOM para o Excel reconhecer acentuação
  return "\uFEFF" + [head.join(";"), ...linhas].join("\r\n");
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
  return (s || "sem-escola").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
}

function abaSegura(s, usados) {
  let base = (s || "Sem escola").replace(/[:\\/?*\[\]]/g, " ").slice(0, 28).trim() || "Escola";
  let nome = base, n = 2;
  while (usados.has(nome)) { nome = base.slice(0, 25) + " (" + n++ + ")"; }
  usados.add(nome);
  return nome;
}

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

  function baixarTudoCSV() {
    baixar("cadastros-todos.csv", csvDe(registros), "text/csv;charset=utf-8");
  }

  function baixarEscolaCSV(escola, lista) {
    baixar("cadastros-" + nomeArquivo(escola) + ".csv", csvDe(lista), "text/csv;charset=utf-8");
  }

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

  return (
    <main className="wrap">
      <div className="intro">
        <h2 className="display">Painel do administrador</h2>
        <p>Consulte os cadastros e exporte as listas — agrupadas automaticamente por escola.</p>
      </div>

      {erro && <div className="banner err">{erro}</div>}

      <div className="stat-row">
        <div className="stat"><div className="n">{registros.length}</div><div className="l">Participantes</div></div>
        <div className="stat"><div className="n">{totalEscolas}</div><div className="l">Escolas</div></div>
        <div className="stat"><div className="n">{totalFormacoes}</div><div className="l">Formações</div></div>
        <div className="stat"><div className="n">{totalInformes}</div><div className="l">Informes</div></div>
      </div>

      <div className="actions" style={{ borderRadius: 12, border: "1px solid var(--border)", marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={baixarExcelPorEscola} disabled={!registros.length}>
          Baixar Excel (uma aba por escola)
        </button>
        <button className="btn btn-ghost" onClick={baixarTudoCSV} disabled={!registros.length}>
          Baixar CSV (todos)
        </button>
        <button className="btn btn-ghost" onClick={() => carregar(senha)}>
          {carregando ? "Atualizando…" : "Atualizar"}
        </button>
      </div>

      {registros.length === 0 && (
        <div className="card"><div className="section">Ainda não há cadastros registrados.</div></div>
      )}

      {porEscola.map(([escola, lista]) => (
        <div className="school-block" key={escola}>
          <div className="school-head">
            <span className="name">{escola}</span>
            <span className="count">{lista.length} {lista.length === 1 ? "participante" : "participantes"}</span>
            <span className="grow" />
            <button className="btn btn-ghost btn-sm" onClick={() => baixarEscolaCSV(escola, lista)}>
              Baixar CSV desta escola
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nome</th><th>Função</th><th>Componente/Área</th>
                  <th>Séries</th><th>Turmas</th><th>Habilidades BNCC</th>
                  <th>Computação</th><th>Tema</th><th>Data</th><th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((r) => {
                  const l = paraLinha(r);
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
                      <td>{r.componente_area || "—"}</td>
                      <td>{r.series_anos || "—"}</td>
                      <td>{r.turmas || "—"}</td>
                      <td className="codes">{codBncc || "—"}</td>
                      <td className="codes">{codComp || "—"}</td>
                      <td>{r.tema || "—"}</td>
                      <td>{l.data_evento || "—"}</td>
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

      <p className="foot"><a href="/">← Voltar ao formulário de cadastro</a></p>
    </main>
  );
}
