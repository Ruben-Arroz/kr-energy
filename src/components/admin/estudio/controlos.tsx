"use client";

import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { CORES_METAL } from "@/components/latas/medidas";

const OPCAO =
  "grid min-h-12 cursor-pointer place-items-center rounded-lg border-2 border-tinta/20 bg-white px-3 text-center font-semibold has-checked:border-tinta has-checked:bg-tinta has-checked:text-papel has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta";

type EscolhasProps<T extends string> = {
  rotulo: string;
  opcoes: Record<T, string>;
  valor: T | null;
  muda: (v: T) => void;
};

/** Poucas opções, todas à vista. */
export function Escolhas<T extends string>({ rotulo, opcoes, valor, muda }: EscolhasProps<T>) {
  const nome = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{rotulo}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {(Object.entries(opcoes) as [T, string][]).map(([v, texto]) => (
          <label key={v} className={OPCAO}>
            <input type="radio" name={nome} className="sr-only" checked={valor === v} onChange={() => muda(v)} />
            {texto}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Cores de metal, mostradas como tampas vistas de cima. */
export function Metais({ rotulo, valor, muda }: { rotulo: string; valor: string; muda: (v: string) => void }) {
  const nome = useId();
  return (
    <fieldset>
      <legend className="mb-1.5">
        <span className="font-semibold">{rotulo}</span>, {CORES_METAL[valor as keyof typeof CORES_METAL].nome.toLowerCase()}
      </legend>
      <div className="flex flex-wrap gap-1">
        {Object.entries(CORES_METAL).map(([id, { nome: n, cor }]) => (
          <label key={id} title={n} className="grid size-12 cursor-pointer place-items-center rounded-full has-checked:ring-3 has-checked:ring-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-tinta">
            <input type="radio" name={nome} className="sr-only" checked={valor === id} onChange={() => muda(id)} />
            <span className="sr-only">{n}</span>
            <svg aria-hidden viewBox="0 0 40 40" className="size-9">
              <circle cx="20" cy="20" r="19" fill={cor} stroke="#161717" strokeOpacity=".45" />
              <circle cx="20" cy="20" r="14" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" />
              <circle cx="20" cy="20" r="12.5" fill="none" stroke="#000" strokeOpacity=".3" />
            </svg>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type RegraProps = { rotulo: string; de: string; ate: string; valor: number; muda: (v: number) => void };

export const Regra = ({ rotulo, de, ate, valor, muda }: RegraProps) => (
  <label className="block">
    <span className="font-semibold">{rotulo}</span>
    <input
      type="range"
      min={0}
      max={1}
      step={0.05}
      value={valor}
      onChange={(e) => muda(e.target.valueAsNumber)}
      className="block h-11 w-full cursor-pointer accent-tinta"
    />
    <span aria-hidden className="flex justify-between text-[15px] text-tinta/75">
      <span>{de}</span>
      <span>{ate}</span>
    </span>
  </label>
);

type CorProps = { rotulo: string; valor: string; muda: (v: string) => void };

export const Cor = ({ rotulo, valor, muda }: CorProps) => (
  <label className="flex min-h-12 cursor-pointer items-center gap-3">
    <input
      type="color"
      value={valor}
      onChange={(e) => muda(e.target.value)}
      className="size-11 shrink-0 cursor-pointer rounded-lg border-2 border-tinta/20 bg-white p-0.5"
    />
    <span className="leading-tight">{rotulo}</span>
  </label>
);

export const Grupo = ({ titulo, aberto = false, children }: { titulo: string; aberto?: boolean; children: ReactNode }) => (
  <details open={aberto} className="group border-b border-tinta/15">
    <summary className="flex min-h-16 cursor-pointer items-center justify-between font-titulo text-[20px] font-bold [font-stretch:110%]">
      {titulo}
      <ChevronDown aria-hidden size={24} className="group-open:rotate-180" />
    </summary>
    <div className="grid gap-6 pt-1 pb-7">{children}</div>
  </details>
);
