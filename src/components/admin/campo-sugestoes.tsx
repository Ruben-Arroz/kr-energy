"use client";

import { useState } from "react";
import { Campo } from "./pecas";

type Props = {
  rotulo: string;
  valor: string;
  muda: (v: string) => void;
  opcoes: string[];
  required?: boolean;
  ajuda?: string;
};

/** Campo de texto com botões para os nomes já usados: evita a mesma marca escrita de duas formas. */
export function CampoSugestoes({ rotulo, valor, muda, opcoes, required, ajuda }: Props) {
  const [ativo, setAtivo] = useState(false);
  const procurado = valor.trim().toLowerCase();
  const sugestoes = opcoes
    .filter((o) => o.toLowerCase().includes(procurado) && o.toLowerCase() !== procurado)
    .slice(0, 6);
  return (
    <div
      onFocus={() => setAtivo(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAtivo(false)}
    >
      <Campo rotulo={rotulo} value={valor} onChange={(e) => muda(e.target.value)} required={required} ajuda={ajuda} />
      {ativo && sugestoes.length > 0 && (
        <div role="group" aria-label={`${rotulo}: já usados`} className="mt-2 flex flex-wrap gap-2">
          {sugestoes.map((s) => (
            <button
              key={s}
              type="button"
              // Sem isto, o Safari tira o foco ao campo e o botão desaparece antes do toque.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                muda(s);
                setAtivo(false);
              }}
              className="min-h-12 cursor-pointer rounded-lg bg-aluminio/60 px-3.5 font-semibold"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
