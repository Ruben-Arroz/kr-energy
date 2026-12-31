"use client";

import { Ban, Dices, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Botao, Campo, CampoTexto } from "@/components/admin/pecas";
import type { Lata } from "@/components/latas/latas";
import { FORMATOS } from "@/components/latas/medidas";
import { Amostra, Cor, Escolhas, Grupo, Metais, Mostruario, Regra } from "./controlos";
import {
  aCalhar,
  avisos,
  BASES,
  cenarioCondiz,
  cenarioDe,
  comCores,
  coresACalhar,
  deOrigem,
  frutaDe,
  FRUTAS,
  PALETAS,
  paletaDe,
  pintaCom,
  trocaArte,
  trocaFruta,
  type NomePaleta,
} from "./ideias";

/** grupo: mudanças seguidas com o mesmo nome anulam-se de uma vez. */
export type Troca = (mudanca: Partial<Lata>, grupo?: string) => void;
type Props = { lata: Lata; troca: Troca };

const rotulos = () => import("@/components/latas/rotulos");

const RODELA = "size-14 rounded-full bg-[#e4e6e3]";
const MARCA = "flex min-h-12 cursor-pointer items-center gap-3 font-semibold";

export function AbaDesenho({ lata, troca }: Props) {
  const [manter, setManter] = useState(false);
  const { semFruta, varia } = BASES[lata.arte];
  const cores = (arte: string) => (manter ? pintaCom(arte, paletaDe(lata)).cores : arte === lata.arte ? lata.cores : deOrigem(arte).cores);
  return (
    <>
      <Grupo>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          <Botao estilo="leve" className="px-2!" onClick={() => troca(aCalhar(lata))}>
            <Dices aria-hidden size={22} /> Baralhar tudo
          </Botao>
          {varia && (
            <Botao estilo="leve" className="px-2!" onClick={() => troca({ variacao: ((lata.variacao ?? 0) % 999) + 1 })}>
              <RefreshCw aria-hidden size={20} /> Outra variação
            </Botao>
          )}
        </div>
        <label className={MARCA}>
          <input type="checkbox" className="size-6 shrink-0 accent-tinta" checked={manter} onChange={(e) => setManter(e.target.checked)} />
          Manter as cores ao trocar de desenho
        </label>
        <Mostruario
          rotulo="Desenho de base"
          largura={92}
          valor={lata.arte}
          muda={(arte) => troca(trocaArte(lata, arte, manter))}
          opcoes={Object.entries(BASES).map(([arte, { nome }]) => {
            const c = cores(arte);
            return {
              id: arte,
              nome,
              mostra: (
                <Amostra
                  chave={arte + c.join()}
                  faz={async () => (await rotulos()).desenho({ arte, fruta: "nenhuma" }, 900, c)}
                  corte={[0.6, 0.08, 0.26, 0.42]}
                  w={200}
                  h={230}
                  className="aspect-[200/230] w-full rounded-lg"
                />
              ),
            };
          })}
        />
      </Grupo>
      <Grupo titulo="Fruta">
        {semFruta ? (
          <p className="text-tinta/75">
            {lata.arte === "original" ? "A Original não leva fruta." : `No desenho ${BASES[lata.arte].nome} a fruta faz parte da arte.`} Escolhe outro
            desenho para a poderes trocar.
          </p>
        ) : (
          <Mostruario
            rotulo="Fruta"
            largura={76}
            valor={frutaDe(lata)}
            muda={(fruta) => troca(trocaFruta(lata, fruta))}
            opcoes={[
              {
                id: "nenhuma",
                nome: "Nenhuma",
                mostra: (
                  <span className={`${RODELA} grid place-items-center text-tinta/60`}>
                    <Ban aria-hidden size={24} />
                  </span>
                ),
              },
              ...Object.entries(FRUTAS).map(([id, [nome, cor, segunda]]) => ({
                id,
                nome,
                mostra: (
                  <Amostra
                    chave={id}
                    faz={async () => (await rotulos()).retratoFruta(id, cor, segunda, 128)}
                    w={128}
                    h={128}
                    className={RODELA}
                  />
                ),
              })),
            ]}
          />
        )}
      </Grupo>
    </>
  );
}

export function AbaCores({ lata, troca }: Props) {
  const base = BASES[lata.arte];
  const fruta = FRUTAS[frutaDe(lata)];
  const nomes = [...base.cores.map(([nome]) => nome), ...(fruta ? [fruta[0], fruta[3]] : [])];
  const muda = (i: number, cor: string) => troca(comCores(lata, lata.cores.map((c, k) => (k === i ? cor : c))), `cor ${i}`);
  const queixas = avisos(lata);
  return (
    <>
      <Grupo titulo="Paletas">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
          {(Object.keys(PALETAS) as NomePaleta[]).map((id) => {
            const { nome, cores } = PALETAS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => troca(pintaCom(lata.arte, cores, lata.fruta, base.semFruta ? undefined : lata.cores.slice(-2)))}
                className="grid cursor-pointer gap-1.5 rounded-xl border-2 border-tinta/15 bg-white p-2 text-left text-[15px] leading-tight font-semibold transition-transform active:scale-[0.97] motion-reduce:transition-none"
              >
                <span aria-hidden className="flex h-9 overflow-hidden rounded-md ring-1 ring-tinta/15">
                  {[cores.escura, cores.forte, cores.viva, cores.acento, cores.clara].map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </span>
                {nome}
              </button>
            );
          })}
        </div>
        <Botao estilo="leve" onClick={() => troca(coresACalhar(lata))}>
          <Dices aria-hidden size={22} /> Baralhar cores
        </Botao>
      </Grupo>
      <Grupo titulo="Na lata">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          <Cor rotulo="Logo" valor={lata.logo} muda={(logo) => troca({ logo }, "logo")} />
          {lata.contorno && (
            <Cor rotulo="Contorno e etiquetas" valor={lata.contorno} muda={(contorno) => troca({ contorno }, "contorno")} />
          )}
          {nomes.map((nome, i) => (
            <Cor key={nome + i} rotulo={nome} valor={lata.cores[i]} muda={(cor) => muda(i, cor)} />
          ))}
        </div>
        {queixas.length > 0 && (
          <ul role="status" className="grid gap-1 border-l-4 border-tinta py-1 pl-3 font-semibold">
            {queixas.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        )}
      </Grupo>
      <Grupo titulo="Atrás da lata, na página inicial">
        {cenarioCondiz(lata) ? (
          <p className="text-tinta/75">Acompanha as cores da lata.</p>
        ) : (
          <Botao estilo="leve" onClick={() => troca(cenarioDe(lata))}>
            Acertar com as cores da lata
          </Botao>
        )}
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Escolher uma a uma</summary>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2">
            <Cor rotulo="Letras" valor={lata.tinta} muda={(tinta) => troca({ tinta }, "tinta")} />
            <Cor rotulo="Fundo do texto" valor={lata.base} muda={(cor) => troca({ base: cor }, "base")} />
            {nomes.map((nome, i) => (
              <Cor
                key={nome + i}
                rotulo={nome}
                valor={lata.fundo[i]}
                muda={(cor) => troca({ fundo: lata.fundo.map((c, k) => (k === i ? cor : c)) }, `fundo ${i}`)}
              />
            ))}
          </div>
        </details>
      </Grupo>
    </>
  );
}

const TAMANHOS = Object.fromEntries(Object.entries(FORMATOS).map(([id, f]) => [id, f.nome]));

export const AbaLata = ({ lata, troca }: Props) => (
  <>
    <Grupo titulo="Lata e tampa">
      <Escolhas rotulo="Formato" opcoes={TAMANHOS} valor={lata.formato} muda={(formato) => troca({ formato })} />
      <Metais rotulo="Tampa" valor={lata.tampa} muda={(tampa) => troca({ tampa })} />
      <Metais rotulo="Anilha" valor={lata.anilha} muda={(anilha) => troca({ anilha })} />
    </Grupo>
    <Grupo titulo="Acabamento">
      <Regra rotulo="Verniz" de="Mate" ate="Brilhante" valor={lata.brilho} muda={(brilho) => troca({ brilho }, "brilho")} />
      <Regra rotulo="Tinta" de="Opaca" ate="Deixa ver o alumínio" valor={lata.metal} muda={(metal) => troca({ metal }, "metal")} />
      <label className={MARCA}>
        <input type="checkbox" className="size-6 shrink-0 accent-tinta" checked={lata.gotas} onChange={(e) => troca({ gotas: e.target.checked })} />
        Gotas de água
      </label>
    </Grupo>
  </>
);

export const AbaTexto = ({ lata, troca }: Props) => (
  <Grupo>
    <Campo rotulo="Nome" maxLength={24} value={lata.nome} onChange={(e) => troca({ nome: e.target.value }, "nome")} />
    <Campo rotulo="Sabor" maxLength={40} value={lata.sabor} onChange={(e) => troca({ sabor: e.target.value }, "sabor")} />
    <CampoTexto
      rotulo="Frase"
      rows={3}
      maxLength={180}
      value={lata.texto}
      onChange={(e) => troca({ texto: e.target.value }, "texto")}
    />
    <p className="text-tinta/75">O nome e a frase aparecem também na página inicial. A frase vai nas costas da lata.</p>
  </Grupo>
);
