"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type Ref } from "react";
import type { Lata } from "@/components/latas/latas";

export type Fundo = "claro" | "escuro" | "cenario";
type Cena = {
  muda: (l: Lata) => void;
  vista: (n: string, calmo?: boolean) => void;
  fundo: (n: Fundo, l: Lata) => void;
  roda: (sim: boolean) => void;
  imagem: (l: Lata) => Promise<Blob | null>;
  fecha: () => void;
};
/** O que o palco pode pedir à lata que está a mostrar. */
export type Fotografavel = { imagem: () => Promise<Blob | null> };

type Props = {
  lata: Lata;
  /** n muda a cada toque, para repetir a mesma vista depois de a lata ser rodada à mão. */
  vista: { nome: string; n: number };
  fundo: Fundo;
  roda: boolean;
  ref: Ref<Fotografavel>;
};

const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Lata3D({ lata, vista, fundo, roda, ref }: Props) {
  const tela = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena>(null);
  const agora = useRef({ lata, vista, fundo, roda });
  const [estado, setEstado] = useState<"carrega" | "pronta" | "falhou">("carrega");

  useEffect(() => {
    agora.current = { lata, vista, fundo, roda };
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
        nova.roda(a.roda);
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
  useEffect(() => cena.current?.roda(roda), [roda]);
  useImperativeHandle(ref, () => ({ imagem: async () => cena.current?.imagem(agora.current.lata) ?? null }), []);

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

const desenha = async (lata: Lata, largura: number, volta: boolean) => {
  const [{ rotulo }] = await Promise.all([
    import("@/components/latas/rotulos"),
    import("@/components/latas/letras").then((m) => m.preparaLetras()),
  ]);
  return rotulo(lata, largura, { volta }) as HTMLCanvasElement;
};

const dentro = (v: number) => (v >= 0 && v <= 1 ? v : 0.5);

/** O rótulo planificado, como vai para a gráfica. Um toque aproxima-o desse ponto, outro volta a mostrá-lo todo. */
export function RotuloAberto({ lata, ref }: { lata: Lata; ref: Ref<Fotografavel> }) {
  const area = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLButtonElement>(null);
  const rato = useRef({ x: 0, y: 0, puxou: false });
  const [perto, setPerto] = useState<{ x: number; y: number } | null>(null);
  // De perto lê-se a letra pequena: um ecrã de muita resolução precisa do dobro dos pontos
  const largura = perto && devicePixelRatio > 1.5 ? 4096 : 2048;

  useEffect(() => {
    let ativo = true;
    const espera = setTimeout(async () => {
      const desenho = await desenha(lata, largura, true);
      if (!ativo) return;
      desenho.className = "size-full";
      folha.current?.replaceChildren(desenho);
    }, 90);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [lata, largura]);
  useLayoutEffect(() => {
    const [a, f] = [area.current, folha.current];
    if (!perto || !a || !f) return;
    a.scrollTo(f.offsetLeft + perto.x * f.offsetWidth - a.clientWidth / 2, f.offsetTop + perto.y * f.offsetHeight - a.clientHeight / 2);
  }, [perto]);
  // Sem o símbolo Volta: uma imagem pode sair do estúdio
  useImperativeHandle(ref, () => ({
    imagem: async () => {
      const desenho = await desenha(lata, 4096, false);
      return new Promise((pronta) => desenho.toBlob(pronta, "image/png"));
    },
  }));

  function aproxima(e: MouseEvent<HTMLButtonElement>) {
    const { puxou } = rato.current;
    rato.current.puxou = false;
    if (puxou) return;
    const r = e.currentTarget.getBoundingClientRect();
    // Com o teclado não há ponto nenhum: começa pela frente da lata
    setPerto(perto ? null : { x: dentro((e.clientX - r.left) / r.width), y: dentro((e.clientY - r.top) / r.height) });
  }
  /** Com o rato, puxa-se o rótulo como um mapa. Com o dedo, o browser já o faz. */
  function puxa(e: PointerEvent<HTMLDivElement>) {
    if (!perto || e.pointerType !== "mouse" || !(e.buttons & 1)) return;
    const [dx, dy] = [e.clientX - rato.current.x, e.clientY - rato.current.y];
    if (!rato.current.puxou && Math.hypot(dx, dy) < 5) return;
    rato.current = { x: e.clientX, y: e.clientY, puxou: true };
    e.currentTarget.scrollBy(-dx, -dy);
  }

  return (
    <div className="absolute inset-0">
      <div
        ref={area}
        onPointerDown={(e) => (rato.current = { x: e.clientX, y: e.clientY, puxou: false })}
        onPointerMove={puxa}
        className="grid size-full content-center-safe overflow-auto p-4 pr-24 baixo:pr-28"
      >
        <button
          ref={folha}
          type="button"
          onClick={aproxima}
          aria-pressed={perto !== null}
          aria-label={`Ver de perto o rótulo aberto da ${lata.nome}`}
          className={`aspect-[2048/1456] ${perto ? "w-400 cursor-zoom-out" : "w-full cursor-zoom-in"}`}
        />
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-papel px-3 py-1.5 text-[15px] font-semibold text-tinta baixo:sr-only">
        {perto ? "Toca outra vez para o veres todo" : "Toca no rótulo para o ver de perto"}
      </p>
    </div>
  );
}
