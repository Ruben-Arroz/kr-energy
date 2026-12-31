"use client";

import { ArrowLeft, ArrowRight, Dices, Eye, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { aCalhar, FRUTAS, frutaDe } from "@/components/admin/estudio/ideias";
import { Retrato } from "@/components/admin/estudio/retrato";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro, Subtitulo, Titulo } from "@/components/admin/pecas";
import { LATAS, type Lata } from "@/components/latas/latas";
import { mensagemErro, type Desenho } from "@/lib/catalogo";
import { atualizaSite, cria, criaVarias, EM_BRANCO, guardaPrevia, OPINIOES, ordena, rascunhoDe, situacao, SITUACOES } from "@/lib/estudio";

type NaPrateleiraProps = {
  d: Desenho;
  /** Só as do site têm ordem. Sem função, está numa ponta. */
  move?: { antes?: () => void; depois?: () => void };
};

function NaPrateleira({ d, move }: NaPrateleiraProps) {
  const lata = rascunhoDe(d);
  const estado = situacao(d);
  const detalhes = [estado === "mudou" && SITUACOES.mudou, d.opiniao && OPINIOES[d.opiniao]].filter(Boolean);
  return (
    <li className="flex flex-col">
      <Link href={`/admin/estudio/ver?id=${d.id}`} className="grid flex-1 content-start text-center">
        <Retrato lata={lata} prateleira className="mx-auto aspect-[160/366] w-[86%] max-w-36" />
        {/* A calha: as latas ficam assentes nela */}
        <span aria-hidden className="h-2.5 bg-linear-to-b from-[#e9ebea] via-aluminio to-[#8f9492]" />
        <span className="px-1.5 pt-2.5">
          <span className="block font-titulo text-[17px] leading-tight font-bold [font-stretch:108%] wrap-anywhere">{lata.nome}</span>
          <span className="block text-[15px] leading-tight wrap-anywhere">{lata.sabor}</span>
          {detalhes.map((t) => (
            <span key={String(t)} className="mt-1 block text-[14px] leading-tight text-tinta/70">
              {t}
            </span>
          ))}
        </span>
      </Link>
      {move && (
        <span className="flex justify-center">
          {(
            [
              [ArrowLeft, "para a esquerda", move.antes],
              [ArrowRight, "para a direita", move.depois],
            ] as const
          ).map(([Seta, para, faz]) => (
            <button
              key={para}
              type="button"
              aria-label={`Mover ${lata.nome} ${para}`}
              disabled={!faz}
              onClick={faz}
              className="grid size-12 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-25"
            >
              <Seta aria-hidden size={20} />
            </button>
          ))}
        </span>
      )}
    </li>
  );
}

const PRATELEIRA = "grid grid-cols-[repeat(auto-fill,minmax(clamp(104px,12vw,138px),1fr))] gap-y-7";

export default function Estudio() {
  const { tabelas, recarrega } = usePainel();
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const desenhos = tabelas.desenhos.toSorted((a, b) => a.ordem - b.ordem || a.id - b.id);
  const noSite = desenhos.filter((d) => d.publicado);
  const emEstudo = desenhos.filter((d) => !d.publicado);

  async function faz(tarefa: () => Promise<unknown>) {
    setErro("");
    setOcupado(true);
    try {
      await tarefa();
    } catch (e) {
      const { status } = (e ?? {}) as { status?: number };
      setErro(status ? "O site não atualizou e continua como estava. Tenta outra vez daqui a pouco." : mensagemErro(e));
    }
    await recarrega();
    setOcupado(false);
  }

  const traz = () =>
    faz(async () => {
      await criaVarias(LATAS);
      await atualizaSite();
    });

  const nova = (parte: Partial<Lata>) =>
    faz(async () => {
      const lata = { ...EM_BRANCO, ...parte };
      const id = await cria({ ...lata, sabor: FRUTAS[frutaDe(lata)]?.[0] ?? "" }, desenhos.length);
      await recarrega();
      router.push(`/admin/estudio/ver?id=${id}`);
    });

  const troca = (a: number, b: number) =>
    faz(async () => {
      const ordem = [...noSite];
      [ordem[a], ordem[b]] = [ordem[b], ordem[a]];
      await ordena([...ordem, ...emEstudo]);
    });

  function preve() {
    guardaPrevia((noSite.length ? noSite : desenhos).map(rascunhoDe));
    window.open("/?previa", "_blank");
  }

  return (
    <main className="grid gap-8">
      <div className="grid gap-2">
        <Titulo>Estúdio</Titulo>
        <p className="max-w-[60ch] text-tinta/75">As latas da KR. Mexe à vontade: o site só muda quando carregas em publicar.</p>
      </div>
      {desenhos.length > 0 ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Botao onClick={() => nova({})} disabled={ocupado}>
              <Plus aria-hidden size={22} /> Novo desenho
            </Botao>
            <Botao estilo="leve" onClick={() => nova(aCalhar())} disabled={ocupado}>
              <Dices aria-hidden size={22} /> Uma lata à sorte
            </Botao>
            <Botao estilo="leve" onClick={preve}>
              <Eye aria-hidden size={22} /> Ver o site com os rascunhos
            </Botao>
          </div>
          <Erro>{erro}</Erro>
          <section className="grid gap-4">
            <Subtitulo>No site, por esta ordem</Subtitulo>
            {noSite.length ? (
              <ul className={PRATELEIRA}>
                {noSite.map((d, i) => (
                  <NaPrateleira
                    key={d.id}
                    d={d}
                    move={{
                      antes: i > 0 && !ocupado ? () => troca(i, i - 1) : undefined,
                      depois: i < noSite.length - 1 && !ocupado ? () => troca(i, i + 1) : undefined,
                    }}
                  />
                ))}
              </ul>
            ) : (
              <p>Ainda nenhuma. Enquanto não publicares, o site mostra as seis latas de origem.</p>
            )}
          </section>
          <section className="grid gap-4">
            <Subtitulo>Só no estúdio</Subtitulo>
            {emEstudo.length ? (
              <ul className={PRATELEIRA}>
                {emEstudo.map((d) => (
                  <NaPrateleira key={d.id} d={d} />
                ))}
              </ul>
            ) : (
              <p>Os desenhos que tirares do site, e os novos, ficam aqui.</p>
            )}
          </section>
        </>
      ) : (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-[60ch]">Está vazio. Começa pelas seis latas que o site mostra agora, para as mudares ou tirares.</p>
          <Botao onClick={traz} disabled={ocupado}>
            {ocupado ? "A trazer" : "Trazer as seis latas"}
          </Botao>
          <Erro>{erro}</Erro>
        </div>
      )}
    </main>
  );
}
