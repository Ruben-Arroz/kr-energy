"use client";

import { BookmarkPlus, Copy, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Botao, CampoTexto } from "@/components/admin/pecas";
import { confere, type Lata } from "@/components/latas/latas";
import type { Desenho, Versao } from "@/lib/catalogo";
import { MAXIMO_DE_VERSOES, OPINIOES } from "@/lib/estudio";
import { Escolhas, Grupo } from "./controlos";
import { BASES, semMudancas } from "./ideias";
import { Retrato } from "./retrato";

const DIA = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long" });
const HORA = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" });
function quando(em: string) {
  const d = new Date(em);
  const dia = d.toDateString() === new Date().toDateString() ? "Hoje" : DIA.format(d);
  return `${dia}, ${HORA.format(d)}`;
}

const SOZINHA = { site: "esteve no site", abrir: "antes de mexeres" };

type LinhaProps = { titulo: string; detalhe: string; lata: Lata; atual: boolean; usa: () => void; extra?: ReactNode };

const Linha = ({ titulo, detalhe, lata, atual, usa, extra }: LinhaProps) => (
  <li className="flex items-center gap-3 border-b border-tinta/15 py-2">
    <Retrato lata={lata} className="h-24 w-16" />
    <span className="min-w-0 flex-1">
      <span className="block leading-tight font-semibold">{titulo}</span>
      <span className="block text-[15px] text-tinta/75 wrap-anywhere">{detalhe}</span>
    </span>
    {extra}
    {atual ? (
      <span className="px-2 text-[15px] font-semibold text-tinta/75">É esta</span>
    ) : (
      <button
        type="button"
        onClick={usa}
        aria-label={`Voltar a esta: ${titulo}`}
        className="min-h-11 cursor-pointer rounded-lg border-2 border-tinta/20 bg-white px-3 font-semibold transition-transform active:scale-[0.97] motion-reduce:transition-none"
      >
        Usar
      </button>
    )}
  </li>
);

type Props = {
  lata: Lata;
  publicada: Lata | null;
  versoes: Versao[];
  opiniao: Desenho["opiniao"];
  notas: string;
  ocupado: boolean;
  usa: (l: Lata) => void;
  mudaVersoes: (v: Versao[]) => void;
  mudaOpiniao: (o: Desenho["opiniao"]) => void;
  mudaNotas: (n: string) => void;
  copia: () => void;
  tira: () => void;
  elimina: () => void;
};

export function AbaVersoes(p: Props) {
  const { lata, publicada, versoes, ocupado, usa } = p;
  const [aApagar, setAApagar] = useState(false);
  const mesma = (l: Lata) => JSON.stringify({ ...l, id: "" }) === JSON.stringify({ ...confere(lata), id: "" });
  const guardadas = versoes.flatMap((v) => {
    const l = confere(v.lata);
    return l ? [{ ...v, l: { ...l, id: lata.id } }] : [];
  });
  const deBase = semMudancas(lata);
  const cheio = versoes.length >= MAXIMO_DE_VERSOES;
  return (
    <>
      <Grupo titulo="A tua opinião">
        <Escolhas rotulo="Este desenho" opcoes={OPINIOES} valor={p.opiniao} muda={p.mudaOpiniao} />
        <CampoTexto rotulo="O que mudavas" maxLength={2000} value={p.notas} onChange={(e) => p.mudaNotas(e.target.value)} />
      </Grupo>
      <Grupo titulo="Versões">
        <Botao
          estilo="leve"
          disabled={cheio || guardadas.some((v) => mesma(v.l))}
          onClick={() => p.mudaVersoes([{ em: new Date().toISOString(), lata }, ...versoes])}
        >
          <BookmarkPlus aria-hidden size={21} /> Guardar esta versão
        </Botao>
        {cheio && <p>Já tens {MAXIMO_DE_VERSOES} guardadas, que é o máximo. Apaga uma para guardar outra.</p>}
        <ul className="border-t border-tinta/15">
          {publicada && <Linha titulo="No site agora" detalhe={publicada.nome} lata={publicada} atual={mesma(publicada)} usa={() => usa(publicada)} />}
          {guardadas.map(({ em, sozinha, l }) => (
            <Linha
              key={em}
              titulo={quando(em)}
              detalhe={[l.nome, sozinha && SOZINHA[sozinha]].filter(Boolean).join(", ")}
              lata={l}
              atual={mesma(l)}
              usa={() => usa(l)}
              extra={
                <button
                  type="button"
                  aria-label={`Apagar a versão de ${quando(em)}`}
                  onClick={() => p.mudaVersoes(versoes.filter((v) => v.em !== em))}
                  className="grid size-11 cursor-pointer place-items-center rounded-lg text-tinta/75"
                >
                  <Trash2 aria-hidden size={19} />
                </button>
              }
            />
          ))}
          <Linha
            titulo={`${BASES[lata.arte].nome} de origem`}
            detalhe="O desenho de base, sem mudanças"
            lata={deBase}
            atual={mesma(deBase)}
            usa={() => usa(deBase)}
          />
        </ul>
      </Grupo>
      <Grupo titulo="Este desenho">
        <Botao estilo="leve" onClick={p.copia} disabled={ocupado}>
          <Copy aria-hidden size={20} /> Fazer uma cópia
        </Botao>
        {publicada ? (
          <>
            <Botao estilo="leve" onClick={p.tira} disabled={ocupado}>
              Tirar do site
            </Botao>
            <p className="text-tinta/75">Para o apagar, tira-o primeiro do site.</p>
          </>
        ) : aApagar ? (
          <div className="grid gap-3">
            <p>Apagar “{lata.nome}” e as versões guardadas? Não dá para voltar atrás aqui.</p>
            <div className="grid grid-cols-2 gap-3">
              <Botao estilo="perigo" onClick={p.elimina} disabled={ocupado}>
                Apagar
              </Botao>
              <Botao estilo="leve" onClick={() => setAApagar(false)}>
                Não
              </Botao>
            </div>
          </div>
        ) : (
          <Botao estilo="leve" onClick={() => setAApagar(true)}>
            <Trash2 aria-hidden size={20} /> Apagar desenho
          </Botao>
        )}
      </Grupo>
    </>
  );
}
