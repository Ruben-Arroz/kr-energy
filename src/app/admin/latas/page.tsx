"use client";

import { useState } from "react";
import { usePainel } from "@/components/admin/painel";
import { LigacaoBotao, LinhaLata, PaginaPublica, Subtitulo, Titulo } from "@/components/admin/pecas";
import type { Lata } from "@/lib/catalogo";
import { agrupa } from "@/lib/colecao";

const FILTROS: Record<string, (l: Lata) => boolean> = {
  Todas: () => true,
  "Sem foto": (l) => !l.fotos.length,
  "Sem código": (l) => !l.codigo_barras,
  "Sem tamanho": (l) => !l.volume_ml,
  Repetidas: (l) => l.unidades.length > 1,
  Escondidas: (l) => !l.publicada,
};

export default function Latas() {
  const { latas } = usePainel();
  const [filtro, setFiltro] = useState("Todas");
  const visiveis = latas.filter(FILTROS[filtro]);
  const marcas = agrupa(visiveis, (l) => l.marca);
  const unidades = latas.reduce((n, l) => n + l.unidades.length, 0);

  return (
    <main className="grid gap-5">
      <div className="grid gap-2">
        <Titulo>Latas</Titulo>
        <p className="text-tinta/75">
          {latas.length} diferentes, {unidades} no total
        </p>
        <PaginaPublica>Ver a página pública</PaginaPublica>
      </div>
      {latas.length === 0 ? (
        <LigacaoBotao href="/admin/latas/nova">Adicionar a primeira</LigacaoBotao>
      ) : (
        <div role="group" aria-label="Filtrar" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {Object.entries(FILTROS).map(([nome, passa]) => (
            <button
              key={nome}
              type="button"
              aria-pressed={nome === filtro}
              onClick={() => setFiltro(nome)}
              className="min-h-12 shrink-0 cursor-pointer rounded-lg border-2 border-tinta/20 bg-white px-3.5 font-semibold aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-papel"
            >
              {nome} <span className="font-normal tabular-nums">{latas.filter(passa).length}</span>
            </button>
          ))}
        </div>
      )}
      {latas.length > 0 && !visiveis.length && <p>Nenhuma lata neste filtro.</p>}
      {[...marcas].map(([marca, lista]) => (
        <section key={marca}>
          <Subtitulo>{marca}</Subtitulo>
          <ul>
            {lista.map((l) => (
              <LinhaLata key={l.id} lata={l} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
