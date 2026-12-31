"use client";

import { ArrowDown, ArrowUp, Eye, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Retrato } from "@/components/admin/estudio/retrato";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro, Subtitulo, Titulo } from "@/components/admin/pecas";
import { LATAS } from "@/components/latas/latas";
import { mensagemErro, type Desenho } from "@/lib/catalogo";
import { atualizaSite, cria, criaVarias, guardaPrevia, OPINIOES, ordena, rascunhoDe, situacao, SITUACOES } from "@/lib/estudio";

function Linha({ d, move }: { d: Desenho; move?: { cima?: () => void; baixo?: () => void } }) {
  const lata = rascunhoDe(d);
  const detalhes = [situacao(d) !== "igual" && SITUACOES[situacao(d)], d.opiniao && OPINIOES[d.opiniao]].filter(Boolean);
  return (
    <li className="flex items-center border-b border-tinta/15">
      <Link href={`/admin/estudio/ver?id=${d.id}`} className="flex min-w-0 flex-1 items-center gap-4 py-3">
        <Retrato lata={lata} className="h-28 w-20" />
        <span className="min-w-0">
          <span className="block font-titulo text-[20px] leading-tight font-bold [font-stretch:110%] wrap-anywhere">{lata.nome}</span>
          <span className="block">{lata.sabor}</span>
          {detalhes.length > 0 && <span className="block text-[15px] text-tinta/70">{detalhes.join(", ")}</span>}
        </span>
      </Link>
      {move && (
        <span className="grid">
          <button type="button" aria-label={`Subir ${lata.nome}`} disabled={!move.cima} onClick={move.cima} className="grid size-12 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-25">
            <ArrowUp aria-hidden size={22} />
          </button>
          <button type="button" aria-label={`Descer ${lata.nome}`} disabled={!move.baixo} onClick={move.baixo} className="grid size-12 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-25">
            <ArrowDown aria-hidden size={22} />
          </button>
        </span>
      )}
    </li>
  );
}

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

  const novo = () =>
    faz(async () => {
      const id = await cria({ ...LATAS[0], nome: "Sem nome", sabor: "", texto: "" }, desenhos.length);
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
        <p className="max-w-[60ch] text-tinta/75">
          As latas da KR. Mexe à vontade: o site só muda quando carregas em publicar.
        </p>
      </div>
      {desenhos.length > 0 ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Botao onClick={novo} disabled={ocupado}>
              <Plus aria-hidden size={22} /> Novo desenho
            </Botao>
            <Botao estilo="leve" onClick={preve}>
              <Eye aria-hidden size={22} /> Ver o site com os rascunhos
            </Botao>
          </div>
          <Erro>{erro}</Erro>
          <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
            <section className="grid gap-2">
              <Subtitulo>No site, por esta ordem</Subtitulo>
              {noSite.length ? (
                <ul className="border-t border-tinta/15">
                  {noSite.map((d, i) => (
                    <Linha
                      key={d.id}
                      d={d}
                      move={{
                        cima: i > 0 && !ocupado ? () => troca(i, i - 1) : undefined,
                        baixo: i < noSite.length - 1 && !ocupado ? () => troca(i, i + 1) : undefined,
                      }}
                    />
                  ))}
                </ul>
              ) : (
                <p>Ainda nenhuma. Enquanto não publicares, o site mostra as seis latas de origem.</p>
              )}
            </section>
            <section className="grid gap-2">
              <Subtitulo>Só no estúdio</Subtitulo>
              {emEstudo.length ? (
                <ul className="border-t border-tinta/15">
                  {emEstudo.map((d) => (
                    <Linha key={d.id} d={d} />
                  ))}
                </ul>
              ) : (
                <p>Os desenhos que tirares do site, e os novos, ficam aqui.</p>
              )}
            </section>
          </div>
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
