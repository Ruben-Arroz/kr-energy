"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { caminhoMini, nomeLata, numeroArquivo, urlFoto, type Lata } from "@/lib/catalogo";

const BOTAO =
  "inline-flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-5 text-[17px] font-semibold transition-transform active:scale-[0.98] disabled:cursor-default disabled:opacity-50 disabled:active:scale-100 motion-reduce:transition-none";
const ESTILOS = {
  forte: `${BOTAO} bg-tinta text-papel`,
  leve: `${BOTAO} border-2 border-tinta/20 bg-white`,
  perigo: `${BOTAO} bg-erro text-white`,
};
type Estilo = { estilo?: keyof typeof ESTILOS };

export function Botao({ estilo = "forte", className = "", type = "button", ...resto }: ComponentProps<"button"> & Estilo) {
  return <button type={type} className={`${ESTILOS[estilo]} ${className}`} {...resto} />;
}

export function LigacaoBotao({ estilo = "forte", className = "", ...resto }: ComponentProps<typeof Link> & Estilo) {
  return <Link className={`${ESTILOS[estilo]} ${className}`} {...resto} />;
}

export const CAIXA =
  "min-h-14 w-full rounded-xl border-2 border-tinta/20 bg-white px-4 text-[17px] placeholder:text-tinta/45 focus:border-tinta focus:outline-none";

type CampoProps = ComponentProps<"input"> & { rotulo: string; ajuda?: ReactNode };

export function Campo({ rotulo, ajuda, className = "", ...resto }: CampoProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block font-semibold">{rotulo}</span>
      <input className={CAIXA} autoComplete="off" {...resto} />
      {ajuda && <span className="mt-1.5 block text-[15px] text-tinta/70">{ajuda}</span>}
    </label>
  );
}

export function CampoTexto({ rotulo, ...resto }: ComponentProps<"textarea"> & { rotulo: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{rotulo}</span>
      <textarea rows={4} className={`${CAIXA} py-3 leading-snug`} {...resto} />
    </label>
  );
}

type EscolhaProps = ComponentProps<"select"> & { rotulo: string; opcoes: Record<string, string> };

export function Escolha({ rotulo, opcoes, ...resto }: EscolhaProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{rotulo}</span>
      <select className={CAIXA} {...resto}>
        {Object.entries(opcoes).map(([valor, nome]) => (
          <option key={valor} value={valor}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Erro({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="border-l-4 border-erro py-1 pl-3 font-semibold text-erro">
      {children}
    </p>
  ) : null;
}

/** Abre a coleção noutro separador. Com ?agora vê-se logo o que se acabou de mudar no painel. */
export const PaginaPublica = ({ slug, children }: { slug?: string; children: ReactNode }) => (
  <a
    href={`/colecao${slug ? `/${slug}` : ""}?agora`}
    target="_blank"
    rel="noopener"
    className="flex min-h-11 items-center gap-2 justify-self-start font-semibold underline underline-offset-4"
  >
    {children} <ExternalLink aria-hidden size={18} />
  </a>
);

export const Titulo = ({ children }: { children: ReactNode }) => (
  <h1 className="font-titulo text-[32px] leading-none font-extrabold tracking-tight [font-stretch:115%]">{children}</h1>
);

export const Subtitulo = ({ children }: { children: ReactNode }) => (
  <h2 className="font-titulo text-[21px] leading-tight font-bold [font-stretch:110%]">{children}</h2>
);

export function Miniatura({ lata, className = "h-18 w-14" }: { lata: Lata; className?: string }) {
  const foto = lata.fotos[0];
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white ${className}`}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida; o otimizador do Next não corre aqui
        <img src={urlFoto(caminhoMini(foto.caminho))} alt="" loading="lazy" className="size-full object-contain" />
      ) : (
        <span className="text-center text-[13px] leading-tight text-tinta/60">Sem foto</span>
      )}
    </span>
  );
}

export function LinhaLata({ lata, resposta = false, codigo }: { lata: Lata; resposta?: boolean; codigo?: string }) {
  const n = lata.unidades.length;
  const lugares = [...new Set(lata.unidades.map((u) => u.localizacao).filter(Boolean))].join(", ");
  return (
    <li>
      <Link
        href={`/admin/latas/ver?id=${lata.id}${codigo ? `&codigo=${codigo}` : ""}`}
        className="flex min-h-22 items-center gap-3.5 border-b border-tinta/15 py-2"
      >
        <Miniatura lata={lata} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] text-tinta/70">
            {lata.marca} <span className="tabular-nums">{numeroArquivo(lata.numero)}</span>
          </span>
          <span className="block text-[18px] leading-tight font-semibold text-pretty">{nomeLata(lata)}</span>
          {resposta && lugares && <span className="block text-[15px] text-tinta/70">{lugares}</span>}
        </span>
        {resposta ? (
          <span
            className={`shrink-0 rounded-lg px-3 py-2 font-bold ${n ? "bg-tinta text-papel" : "border-2 border-tinta/25"}`}
          >
            {n ? `Tens ${n}` : "Não tens"}
          </span>
        ) : (
          n !== 1 && <span className="shrink-0 font-semibold text-tinta/75">{n ? `${n} unidades` : "Nenhuma"}</span>
        )}
      </Link>
    </li>
  );
}
