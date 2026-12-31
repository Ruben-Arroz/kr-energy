"use client";

import { BookOpen, Plus, ScanBarcode, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Leitor } from "@/components/admin/leitor";
import { usePainel } from "@/components/admin/painel";
import { Botao, CAIXA, LigacaoBotao, LinhaLata, Subtitulo, Titulo } from "@/components/admin/pecas";
import type { Lata } from "@/lib/catalogo";
import { miniReferencia } from "@/lib/procura-fotos";
import { eCodigo, edicaoDe, jaTemos, porCodigo, procura, procuraReferencias, referenciaDe, type Referencia } from "@/lib/procura";

const Lista = ({ latas, codigo }: { latas: Lata[]; codigo?: string }) => (
  <ul>
    {latas.map((l) => (
      <LinhaLata key={l.id} lata={l} resposta codigo={codigo} />
    ))}
  </ul>
);

/** Uma lata à venda cá que ainda não está na coleção: adiciona-se com um toque. */
const NaoRegistada = ({ r }: { r: Referencia }) => (
  <li>
    <Link
      href={`/admin/latas/nova?${new URLSearchParams({ marca: r.marca, nome: r.nome, edicao: edicaoDe(r), codigo: r.codigo })}`}
      className="flex min-h-22 items-center gap-3.5 border-b border-tinta/15 py-2"
    >
      <span className="grid h-18 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura da loja, já reduzida */}
        <img src={miniReferencia(r.foto)} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-tinta/70">{r.marca}</span>
        <span className="block text-[18px] leading-tight font-semibold text-pretty">{r.nome}</span>
        {r.ml && <span className="block text-[15px] text-tinta/70">{r.ml} ml</span>}
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-lg border-2 border-tinta/25 px-3 py-2 font-bold">
        <Plus aria-hidden size={18} /> Juntar
      </span>
    </Link>
  </li>
);

export default function NaLoja() {
  const { latas, pedido, mudaPedido } = usePainel();
  const [aLer, setALer] = useState(false);
  const caixa = useRef<HTMLInputElement>(null);
  const texto = useDeferredValue(pedido.texto.trim());
  const { exatas, parecidas } = useMemo(() => procura(latas, texto), [latas, texto]);

  const escrito = eCodigo(texto) ? texto : "";
  const codigo = pedido.codigo || escrito;
  const comCodigo = codigo ? porCodigo(latas, codigo) : [];
  const nome = escrito ? "" : texto;
  const conhecida = codigo && !comCodigo.length ? referenciaDe(codigo) : undefined;
  const aVenda = nome ? procuraReferencias(nome).filter((r) => !jaTemos(latas, r)) : [];
  // Um código novo por associar segue para a lata que ele abrir a seguir.
  const porAssociar = codigo && !comCodigo.length ? codigo : undefined;
  const nova = `/admin/latas/nova?${new URLSearchParams({ ...(nome && { nome }), ...(codigo && { codigo }) })}`;

  return (
    <main className="grid gap-5">
      <Titulo>Já tenho esta?</Titulo>
      <div className="grid gap-3">
        <div className="relative">
          <input
            ref={caixa}
            type="search"
            aria-label="Procurar por marca, nome ou código de barras"
            placeholder="Marca, nome ou código"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            className={`${CAIXA} min-h-16 pr-14 text-[20px] [&::-webkit-search-cancel-button]:hidden`}
            value={pedido.texto}
            onChange={(e) => mudaPedido({ ...pedido, texto: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
          {pedido.texto && (
            <button
              type="button"
              aria-label="Limpar"
              className="absolute inset-y-0 right-0 grid w-14 cursor-pointer place-items-center"
              onClick={() => {
                mudaPedido({ ...pedido, texto: "" });
                caixa.current?.focus();
              }}
            >
              <X aria-hidden size={24} />
            </button>
          )}
        </div>
        <Botao className="min-h-16" onClick={() => setALer(true)}>
          <ScanBarcode aria-hidden size={26} /> Ler código de barras
        </Botao>
      </div>

      {codigo && (
        <section aria-live="polite" className="grid gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Subtitulo>
                {comCodigo.length ? "Este código está na tua coleção" : "Nenhuma lata tua tem este código"}
              </Subtitulo>
              <p className="text-tinta/75">
                {comCodigo.length
                  ? "Desenhos diferentes podem ter o mesmo código. Compara com a foto."
                  : conhecida
                    ? "Mas sei qual é. Se já a tens, foi registada sem código: procura pelo nome."
                    : "Pode já lá estar sem código. Procura também pelo nome."}
              </p>
            </div>
            {pedido.codigo && (
              <button
                type="button"
                className="min-h-11 shrink-0 cursor-pointer underline underline-offset-4"
                onClick={() => mudaPedido({ ...pedido, codigo: "" })}
              >
                Esquecer
              </button>
            )}
          </div>
          <p className="tabular-nums">{codigo}</p>
          <Lista latas={comCodigo} />
          {conhecida && (
            <ul>
              <NaoRegistada r={conhecida} />
            </ul>
          )}
        </section>
      )}

      {nome && (
        <section aria-live="polite" className="grid gap-3">
          {exatas.length > 0 && <Lista latas={exatas} codigo={porAssociar} />}
          {!exatas.length && (
            <div>
              <Subtitulo>Não encontrei “{nome}”</Subtitulo>
              <p className="text-tinta/75">
                {parecidas.length ? "Vê se é uma destas antes de comprar." : "Nem nada parecido na tua coleção."}
              </p>
            </div>
          )}
          {!exatas.length && parecidas.length > 0 && <Lista latas={parecidas} codigo={porAssociar} />}
        </section>
      )}

      {aVenda.length > 0 && (
        <section className="grid gap-2">
          <Subtitulo>À venda em Portugal e fora da tua coleção</Subtitulo>
          <ul>
            {aVenda.map((r) => (
              <NaoRegistada key={r.codigo} r={r} />
            ))}
          </ul>
        </section>
      )}

      {(nome || codigo) && (
        <LigacaoBotao href={nova} estilo="leve">
          <Plus aria-hidden size={22} /> Adicionar como lata nova
        </LigacaoBotao>
      )}

      {!nome && !codigo && (
        <p className="text-tinta/75">
          <Link href="/admin/guia" className="mb-2 flex min-h-11 items-center gap-2 font-semibold text-tinta underline underline-offset-4">
            <BookOpen aria-hidden size={20} /> Como usar o painel
          </Link>
          {latas.length
            ? `${latas.length} ${latas.length === 1 ? "lata diferente registada" : "latas diferentes registadas"}.`
            : "Ainda não registaste nenhuma lata. Começa em Adicionar."}
        </p>
      )}

      {aLer && (
        <Leitor
          fechar={() => setALer(false)}
          aoLer={(lido) => {
            setALer(false);
            mudaPedido({ texto: "", codigo: lido });
          }}
        />
      )}
    </main>
  );
}
