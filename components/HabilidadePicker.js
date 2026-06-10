"use client";

import { useMemo, useState } from "react";

export default function HabilidadePicker({ items, selected, onChange, searchPlaceholder }) {
  const [busca, setBusca] = useState("");
  const [grupoFiltro, setGrupoFiltro] = useState("");

  const grupos = useMemo(
    () => Array.from(new Set(items.map((i) => i.grupo))),
    [items]
  );

  const selecionadosObj = useMemo(
    () => selected.map((cod) => items.find((i) => i.codigo === cod)).filter(Boolean),
    [selected, items]
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((i) => {
      if (grupoFiltro && i.grupo !== grupoFiltro) return false;
      if (!q) return true;
      return (
        i.codigo.toLowerCase().includes(q) || i.descricao.toLowerCase().includes(q)
      );
    });
  }, [items, busca, grupoFiltro]);

  const porGrupo = useMemo(() => {
    const m = new Map();
    for (const i of filtrados) {
      if (!m.has(i.grupo)) m.set(i.grupo, []);
      m.get(i.grupo).push(i);
    }
    return m;
  }, [filtrados]);

  function toggle(cod) {
    if (selected.includes(cod)) onChange(selected.filter((c) => c !== cod));
    else onChange([...selected, cod]);
  }

  return (
    <div className="picker">
      <div className="picker-bar">
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder={searchPlaceholder || "Buscar por código ou palavra…"}
          aria-label="Buscar habilidade"
        />
        <select
          value={grupoFiltro}
          onChange={(e) => setGrupoFiltro(e.target.value)}
          aria-label="Filtrar por grupo"
        >
          <option value="">Todos os grupos</option>
          {grupos.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      <div className="picker-list">
        {filtrados.length === 0 && (
          <div className="chips-empty">Nenhuma habilidade encontrada para esta busca.</div>
        )}
        {Array.from(porGrupo.entries()).map(([grupo, lista]) => (
          <div key={grupo}>
            <div className="picker-group-title">{grupo}</div>
            {lista.map((i) => (
              <label className="opt" key={i.codigo}>
                <input
                  type="checkbox"
                  checked={selected.includes(i.codigo)}
                  onChange={() => toggle(i.codigo)}
                />
                <span>
                  <span className="code">{i.codigo}</span>
                  <span className="desc">{i.descricao}</span>
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>

      {selecionadosObj.length > 0 ? (
        <div className="chips">
          {selecionadosObj.map((i) => (
            <span className="chip" key={i.codigo}>
              {i.codigo}
              <button
                type="button"
                aria-label={"Remover " + i.codigo}
                onClick={() => toggle(i.codigo)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : (
        <div className="chips-empty">Nenhuma habilidade selecionada ainda.</div>
      )}
    </div>
  );
}
