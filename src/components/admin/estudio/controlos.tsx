"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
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

/** O primeiro de cada separador dispensa título: já o diz o próprio separador. */
export const Grupo = ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
  <section className="grid gap-5 border-t border-tinta/15 pt-5 first:border-0 first:pt-0">
    {titulo && <h2 className="font-titulo text-[20px] leading-tight font-bold [font-stretch:110%]">{titulo}</h2>}
    {children}
  </section>
);

type AzulejosProps = {
  rotulo: string;
  /** Largura mínima de cada um, em pixéis. */
  largura: number;
  opcoes: { id: string; nome: string; mostra: ReactNode }[];
  valor: string | null;
  muda: (id: string) => void;
};

/** Escolher por imagem, com o nome por baixo. */
export function Mostruario({ rotulo, largura, opcoes, valor, muda }: AzulejosProps) {
  const nome = useId();
  return (
    <fieldset>
      <legend className="sr-only">{rotulo}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${largura}px, 1fr))` }}>
        {opcoes.map((o) => (
          <label
            key={o.id}
            className="grid cursor-pointer content-start justify-items-center gap-1.5 rounded-xl p-1.5 text-center text-[15px] leading-tight font-semibold transition-transform active:scale-[0.97] has-checked:bg-tinta has-checked:text-papel has-focus-visible:outline-3 has-focus-visible:outline-tinta motion-reduce:transition-none"
          >
            <input type="radio" name={nome} className="sr-only" checked={valor === o.id} onChange={() => muda(o.id)} />
            {o.mostra}
            {o.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

let fila: Promise<unknown> = Promise.resolve();

type AmostraProps = {
  /** Muda quando é preciso voltar a desenhar. */
  chave: string;
  faz: () => Promise<HTMLCanvasElement>;
  /** Parte do desenho a mostrar: [x, y, largura, altura], de 0 a 1. */
  corte?: [number, number, number, number];
  w: number;
  h: number;
  className?: string;
};

/** Miniatura desenhada aqui mesmo. Uma de cada vez, para o ecrã não prender. */
export function Amostra({ chave, faz, corte = [0, 0, 1, 1], w, h, className = "" }: AmostraProps) {
  const tela = useRef<HTMLCanvasElement>(null);
  const como = useRef({ faz, corte });
  useEffect(() => {
    como.current = { faz, corte };
  });
  useEffect(() => {
    let ativa = true;
    fila = fila
      .then(async () => {
        if (!ativa) return;
        const {
          faz,
          corte: [x, y, l, a],
        } = como.current;
        const c = await faz();
        tela.current?.getContext("2d")?.drawImage(c, x * c.width, y * c.height, l * c.width, a * c.height, 0, 0, w, h);
        await new Promise((pausa) => setTimeout(pausa));
      })
      .catch((e) => console.warn("sem amostra:", e));
    return () => {
      ativa = false;
    };
  }, [chave, w, h]);
  return <canvas ref={tela} width={w} height={h} aria-hidden className={className} />;
}
