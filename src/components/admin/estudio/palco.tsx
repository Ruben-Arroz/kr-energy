"use client";

import { ArrowLeft, Columns2, ImageDown, Redo2, Rotate3d, SunMoon, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Lata } from "@/components/latas/latas";
import { palavras } from "@/lib/colecao";
import { Lata3D, RotuloAberto, type Fotografavel, type Fundo } from "./lata-3d";

const VISTAS = {
  tres: "Lata",
  frente: "Frente",
  lado: "Lado",
  costas: "Costas",
  tampa: "Tampa",
  cima: "De cima",
  gola: "Gola",
  fundo: "Base",
  aberto: "Rótulo",
};
type Vista = keyof typeof VISTAS;
const FUNDOS: Record<Fundo, { nome: string; estilo: string; segue: Fundo }> = {
  claro: { nome: "claro", estilo: "bg-[#e4e6e3] text-tinta", segue: "escuro" },
  escuro: { nome: "escuro", estilo: "bg-tinta text-papel", segue: "cenario" },
  cenario: { nome: "como na página inicial", estilo: "bg-tinta text-papel", segue: "claro" },
};

type FerramentaProps = { nome: string; ajuda?: string; Icone: LucideIcon; ativa?: boolean; faz?: () => void };

const Ferramenta = ({ nome, ajuda = nome, Icone, ativa, faz }: FerramentaProps) => (
  <button
    type="button"
    onClick={faz}
    disabled={!faz}
    aria-pressed={ativa}
    aria-label={ajuda}
    title={ajuda}
    className="grid min-h-10 w-18 baixo:min-h-11 baixo:w-11 cursor-pointer place-items-center content-center gap-0.5 rounded-xl py-1.5 text-[13px] leading-none font-semibold text-tinta transition-transform active:scale-95 disabled:cursor-default disabled:text-tinta/35 disabled:active:scale-100 aria-pressed:bg-tinta aria-pressed:text-papel motion-reduce:transition-none"
  >
    <Icone aria-hidden size={21} />
    <span aria-hidden className="[@media(max-height:760px)]:max-lg:sr-only">
      {nome}
    </span>
  </button>
);

/** No telemóvel abre a partilha, no computador descarrega. */
async function entrega(foto: Blob, nome: string) {
  const ficheiro = new File([foto], `${palavras(nome).join("-") || "lata"}.png`, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [ficheiro] })) {
    // Fechar a janela de partilha sem escolher nada também dá erro, e não é um problema
    return navigator.share({ files: [ficheiro] }).catch(() => {});
  }
  const ligacao = Object.assign(document.createElement("a"), { href: URL.createObjectURL(foto), download: ficheiro.name });
  ligacao.click();
  setTimeout(() => URL.revokeObjectURL(ligacao.href), 10_000);
}

type Props = {
  lata: Lata;
  /** Com que se compara: a do site ou a de quando se abriu a página. */
  antes: { lata: Lata; nome: string } | null;
  anula?: () => void;
  refaz?: () => void;
  aoFalhar: (mensagem: string) => void;
};

/** Onde se vê a lata. O que a muda está todo no painel ao lado. */
export function Palco({ lata, antes, anula, refaz, aoFalhar }: Props) {
  const alvo = useRef<Fotografavel>(null);
  const [vista, setVista] = useState<{ nome: Vista; n: number }>({ nome: "tres", n: 0 });
  const [fundo, setFundo] = useState<Fundo>("claro");
  const [roda, setRoda] = useState(false);
  const [aFotografar, setAFotografar] = useState(false);
  // Guarda a lata que estava a ser comparada: mal se mexa nela, volta a mostrar-se a nova
  const [comparada, setComparada] = useState<Lata | null>(null);
  const aComparar = antes !== null && comparada === lata;
  const mostrada = aComparar ? antes.lata : lata;
  const { segue, estilo } = FUNDOS[fundo];

  async function fotografa() {
    setAFotografar(true);
    try {
      const foto = await alvo.current?.imagem();
      if (!foto) throw new Error("sem imagem");
      await entrega(foto, `${mostrada.nome} ${VISTAS[vista.nome]}`);
    } catch (e) {
      console.warn(e);
      aoFalhar("Não deu para criar a imagem neste aparelho.");
    }
    setAFotografar(false);
  }

  return (
    <div className="sticky top-0 z-5 -mx-4 -mt-5 self-start bg-papel deitado:mr-0 lg:top-5 lg:mx-0 lg:mt-0">
      <div className={`relative h-[44svh] overflow-hidden deitado:h-[calc(100svh-8.5rem)] lg:h-[calc(100dvh-13.5rem)] lg:min-h-105 lg:rounded-2xl ${estilo}`}>
        {vista.nome === "aberto" ? (
          <RotuloAberto lata={mostrada} ref={alvo} />
        ) : (
          <Lata3D lata={mostrada} vista={vista} fundo={fundo} roda={roda} ref={alvo} />
        )}
        <Link
          href="/admin/estudio"
          aria-label="Voltar ao estúdio"
          className="absolute top-3 left-3 grid size-12 place-items-center rounded-full bg-papel text-tinta"
        >
          <ArrowLeft aria-hidden size={24} />
        </Link>
        {aComparar && (
          <p className="absolute top-3 left-1/2 max-w-[calc(100%-13rem)] -translate-x-1/2 rounded-lg bg-papel px-3 py-1.5 text-center text-[15px] font-semibold text-tinta">
            {antes.nome}
          </p>
        )}
        <div role="group" aria-label="Ferramentas do palco" className="absolute top-3 right-3 grid rounded-2xl bg-papel p-1 baixo:grid-cols-2">
          <Ferramenta nome="Anular" ajuda="Anular a última mudança" Icone={Undo2} faz={anula} />
          <Ferramenta nome="Refazer" ajuda="Refazer o que anulaste" Icone={Redo2} faz={refaz} />
          <Ferramenta
            nome="Comparar"
            ajuda={antes ? `Comparar: ${antes.nome.toLowerCase()}` : "Comparar com a versão anterior"}
            Icone={Columns2}
            ativa={aComparar}
            faz={antes ? () => setComparada(aComparar ? null : lata) : undefined}
          />
          <Ferramenta nome="Rodar" ajuda="Rodar sozinha" Icone={Rotate3d} ativa={roda} faz={vista.nome === "aberto" ? undefined : () => setRoda(!roda)} />
          <Ferramenta
            nome="Fundo"
            ajuda={`Mudar para o fundo ${FUNDOS[segue].nome}`}
            Icone={SunMoon}
            faz={vista.nome === "aberto" ? undefined : () => setFundo(segue)}
          />
          <Ferramenta nome="Imagem" ajuda="Guardar uma imagem do que se vê" Icone={ImageDown} faz={aFotografar ? undefined : fotografa} />
        </div>
      </div>
      <div
        role="group"
        aria-label="Ponto de vista"
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-3 py-2 lg:justify-between lg:gap-0 lg:px-0 lg:py-3"
      >
        {(Object.entries(VISTAS) as [Vista, string][]).map(([id, nome]) => (
          <button
            key={id}
            type="button"
            aria-pressed={vista.nome === id}
            onClick={() => setVista((v) => ({ nome: id, n: v.n + 1 }))}
            className="min-h-11 shrink-0 cursor-pointer rounded-lg px-3 text-[16px] font-semibold text-tinta/75 aria-pressed:bg-tinta aria-pressed:text-papel lg:px-2.5 lg:max-xl:text-[15px] xl:px-3"
          >
            {nome}
          </button>
        ))}
      </div>
    </div>
  );
}
