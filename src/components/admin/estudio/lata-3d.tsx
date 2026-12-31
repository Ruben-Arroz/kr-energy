"use client";

import { useEffect, useRef, useState } from "react";
import type { Lata } from "@/components/latas/latas";

export type Fundo = "claro" | "escuro" | "cenario";
type Cena = {
  muda: (l: Lata) => void;
  vista: (n: string, calmo?: boolean) => void;
  fundo: (n: Fundo, l: Lata) => void;
  fecha: () => void;
};

type Props = {
  lata: Lata;
  /** n muda a cada toque, para repetir a mesma vista depois de a lata ser rodada à mão. */
  vista: { nome: string; n: number };
  fundo: Fundo;
};

const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Lata3D({ lata, vista, fundo }: Props) {
  const tela = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena>(null);
  const agora = useRef({ lata, vista, fundo });
  const [estado, setEstado] = useState<"carrega" | "pronta" | "falhou">("carrega");

  useEffect(() => {
    agora.current = { lata, vista, fundo };
  });

  useEffect(() => {
    let ativo = true;
    const falha = (e: unknown) => {
      console.warn("estúdio sem 3D:", e);
      if (ativo) setEstado("falhou");
    };
    Promise.all([import("@/components/latas/cena-estudio"), import("@/components/latas/letras").then((m) => m.preparaLetras())])
      .then(([{ cria }]) => {
        if (!ativo || !tela.current) return;
        const nova = cria(tela.current, falha) as Cena;
        const a = agora.current;
        nova.muda(a.lata);
        nova.fundo(a.fundo, a.lata);
        nova.vista(a.vista.nome, true);
        cena.current = nova;
        setEstado("pronta");
      })
      .catch(falha);
    return () => {
      ativo = false;
      cena.current?.fecha();
      cena.current = null;
    };
  }, []);

  useEffect(() => {
    // Desenhar o rótulo demora um pouco: espera que o dedo pare
    const espera = setTimeout(() => cena.current?.muda(lata), 90);
    return () => clearTimeout(espera);
  }, [lata]);
  useEffect(() => cena.current?.vista(vista.nome, calmo()), [vista]);
  useEffect(() => cena.current?.fundo(fundo, agora.current.lata), [fundo]);

  return (
    <div className="absolute inset-0">
      <canvas
        ref={tela}
        hidden={estado === "falhou"}
        role="img"
        aria-label={`Lata ${lata.nome} em 3D. Arrasta para rodar.`}
        className="size-full cursor-grab touch-none active:cursor-grabbing"
      />
      {estado !== "pronta" && (
        <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center font-semibold">
          {estado === "carrega" ? "A montar a lata" : "Este browser não abre 3D. Vê o rótulo aberto, ou usa o computador."}
        </p>
      )}
    </div>
  );
}

/** O rótulo planificado, como vai para a gráfica. */
export function RotuloAberto({ lata }: { lata: Lata }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let ativo = true;
    const espera = setTimeout(async () => {
      const [{ rotulo }] = await Promise.all([
        import("@/components/latas/rotulos"),
        import("@/components/latas/letras").then((m) => m.preparaLetras()),
      ]);
      if (!ativo || !caixa.current) return;
      const desenho: HTMLCanvasElement = rotulo(lata, 2048, { volta: true });
      desenho.className = "h-full max-w-none sm:h-auto sm:w-full";
      desenho.setAttribute("role", "img");
      desenho.setAttribute("aria-label", `Rótulo aberto da ${lata.nome}`);
      caixa.current.replaceChildren(desenho);
    }, 90);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [lata]);
  return <div ref={caixa} className="absolute inset-0 grid overflow-auto sm:content-center sm:p-4" />;
}
