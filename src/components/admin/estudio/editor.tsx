"use client";

import { CupSoda, ExternalLink, History, Palette, Shapes, Type } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from "react";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro } from "@/components/admin/pecas";
import { MAXIMO_NO_SITE, type Lata } from "@/components/latas/latas";
import { mensagemErro, type Desenho, type Versao } from "@/lib/catalogo";
import { apaga, cria, guardaPrevia, guardaSozinha, igual, publica, publicadaDe, rascunhoDe, situacao, type Situacao } from "@/lib/estudio";
import { AbaCores, AbaDesenho, AbaLata, AbaTexto, type Troca } from "./abas";
import { AbaVersoes } from "./aba-versoes";
import { useGravacao } from "./gravacao";
import { useHistorico } from "./historico";
import { Palco } from "./palco";

const ABAS = [
  { id: "desenho", nome: "Desenho", Icone: Shapes },
  { id: "cores", nome: "Cores", Icone: Palette },
  { id: "lata", nome: "Lata", Icone: CupSoda },
  { id: "texto", nome: "Texto", Icone: Type },
  { id: "versoes", nome: "Versões", Icone: History },
] as const;
type Aba = (typeof ABAS)[number]["id"];

const ESTADO: Record<Situacao, string> = {
  fora: "Só no estúdio. Mais ninguém a vê.",
  igual: "No site, tal como a vês aqui.",
  mudou: "Tem mudanças que só tu vês. O site continua com a anterior.",
};
const GUARDA = { guardado: "Tudo guardado.", "por guardar": "A guardar.", falhou: "As últimas mudanças não ficaram guardadas." };

export function Editor({ d }: { d: Desenho }) {
  const router = useRouter();
  const { tabelas, recarrega, mudaDesenho } = usePainel();
  const [aba, setAba] = useState<Aba>("desenho");
  const [opiniao, setOpiniao] = useState(d.opiniao);
  const [notas, setNotas] = useState(d.notas ?? "");
  const [versoes, setVersoes] = useState(d.versoes);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [inicial, setInicial] = useState(() => rascunhoDe(d));
  const painel = useRef<HTMLDivElement>(null);

  const { estado: guarda, falha, agenda, grava, mudouFora, aceita } = useGravacao(d, recarrega);
  const mudaVersoes = (v: Versao[]) => {
    if (v === versoes) return;
    setVersoes(v);
    agenda({ versoes: v });
  };
  // Um nome vazio não serve de rótulo: até haver outro, guarda-se com o que tinha
  const comNome = (l: Lata) => (l.nome.trim() ? l : { ...l, nome: inicial.nome });
  const guardaRascunho = (l: Lata) => {
    agenda({ rascunho: comNome(l) });
    // Anular só chega até ao fim da visita. Nas versões, volta-se atrás noutro dia.
    if (lata === inicial && situacao(d, inicial) !== "igual") mudaVersoes(guardaSozinha(versoes, inicial, "abrir"));
  };
  const { agora: lata, muda, recebe, anula, refaz } = useHistorico(() => inicial, guardaRascunho);
  const troca: Troca = (mudanca, grupo) => muda({ ...lata, ...mudanca }, grupo);

  // Mudada noutro aparelho com esta página aberta: vale a mais recente, e dá para anular
  if (mudouFora) {
    aceita();
    setOpiniao(d.opiniao);
    setNotas(d.notas ?? "");
    setVersoes(d.versoes);
    const nova = rascunhoDe(d);
    if (!igual(nova, lata)) {
      setInicial(nova);
      recebe(nova);
    }
  }

  // Ao voltar ao estúdio vê-se logo o que mudou, sem esperar que acabe de gravar
  const deixa = useEffectEvent(() => mudaDesenho(d.id, { rascunho: comNome(lata), opiniao, notas: notas.trim() || null, versoes }));
  useEffect(() => () => deixa(), []);

  const publicada = publicadaDe(d);
  const estado = situacao(d, lata);
  const noSite = tabelas.desenhos.filter((x) => x.publicado);
  const antes =
    estado === "mudou"
      ? { lata: publicada!, nome: "A que está no site" }
      : estado === "fora" && lata !== inicial
        ? { lata: inicial, nome: "Como estava quando abriste" }
        : null;

  const teclas = useEffectEvent((e: globalThis.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    // Num campo de texto, o próprio browser já sabe anular o que se escreveu
    if (e.target instanceof HTMLElement && e.target.matches("textarea, input:not([type]), input[type=text]")) return;
    const tecla = e.key.toLowerCase();
    const faz = tecla === "y" || (tecla === "z" && e.shiftKey) ? refaz : tecla === "z" ? anula : null;
    if (faz === null) return;
    e.preventDefault();
    faz?.();
  });
  useEffect(() => {
    addEventListener("keydown", teclas);
    return () => removeEventListener("keydown", teclas);
  }, []);

  async function faz(tarefa: () => Promise<unknown>) {
    setErro("");
    setOcupado(true);
    try {
      await grava();
      await tarefa();
      await recarrega();
    } catch (e) {
      const { status } = (e ?? {}) as { status?: number };
      setErro(status ? "O site não atualizou e continua como estava. O rascunho está guardado. Tenta outra vez daqui a pouco." : mensagemErro(e));
      await recarrega();
    }
    setOcupado(false);
  }

  /** Põe ou tira do site. A que lá estava fica guardada nas versões. */
  const publicaEsta = (nova: Lata | null) =>
    faz(async () => {
      await publica(d, nova);
      mudaVersoes(guardaSozinha(versoes, publicada, "site"));
    });
  const poe = () => {
    if (!lata.nome.trim()) return setErro("Falta o nome. Escreve-o em Texto.");
    if (estado === "fora" && noSite.length >= MAXIMO_NO_SITE) {
      return setErro(`O site leva até ${MAXIMO_NO_SITE} latas. Tira uma antes de juntar esta.`);
    }
    void publicaEsta(lata);
  };
  const tira = () => {
    if (noSite.length < 2) return setErro("O site precisa de pelo menos uma lata. Publica outra antes de tirar esta.");
    void publicaEsta(null);
  };
  const copia = () =>
    faz(async () => {
      const id = await cria({ ...lata, nome: `${lata.nome} 2`.slice(0, 24) }, tabelas.desenhos.length);
      await recarrega();
      router.push(`/admin/estudio/ver?id=${id}`);
    });
  const elimina = () =>
    faz(async () => {
      await apaga(d.id);
      router.replace("/admin/estudio");
    });

  function abre(id: Aba) {
    setAba(id);
    // No telemóvel, os separadores estão em baixo: o que se abriu tem de ficar à vista
    if (painel.current && !matchMedia("(min-width: 64rem)").matches) painel.current.scrollIntoView();
  }
  function setas(e: KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    const i = (ABAS.findIndex((a) => a.id === aba) + passo + ABAS.length) % ABAS.length;
    setAba(ABAS[i].id);
    document.getElementById(`aba-${ABAS[i].id}`)?.focus();
  }

  return (
    <main className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 deitado:grid-cols-2 deitado:gap-x-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Palco lata={lata} antes={antes} anula={anula} refaz={refaz} aoFalhar={setErro} />

      <div className="grid content-start gap-5">
        <header className="grid gap-3">
          <div>
            <h1 className="font-titulo text-[30px] leading-none font-extrabold [font-stretch:115%] wrap-anywhere">{lata.nome || "Sem nome"}</h1>
            <p className="mt-2 text-tinta/75" role="status">
              {ESTADO[estado]} {GUARDA[guarda]}
            </p>
          </div>
          {estado !== "igual" && (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
              <Botao onClick={poe} disabled={ocupado}>
                {ocupado ? "A tratar disso" : estado === "fora" ? "Pôr no site" : "Publicar mudanças"}
              </Botao>
              {estado === "mudou" && (
                <Botao estilo="leve" onClick={() => muda(publicada!)} disabled={ocupado}>
                  Voltar à do site
                </Botao>
              )}
            </div>
          )}
          <Erro>{erro || falha}</Erro>
          <a
            href="/?previa"
            target="_blank"
            rel="noopener"
            onClick={() => guardaPrevia([lata, ...noSite.filter((x) => x.id !== d.id).map(rascunhoDe)].slice(0, MAXIMO_NO_SITE))}
            className="inline-flex min-h-11 items-center gap-2 justify-self-start font-semibold underline underline-offset-4"
          >
            Ver como fica na página inicial <ExternalLink aria-hidden size={18} />
          </a>
        </header>

        {/* No telemóvel fica em baixo, no lugar do menu do painel */}
        <div
          role="tablist"
          aria-label="O que mudar"
          onKeyDown={setas}
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-tinta/20 bg-papel pb-[env(safe-area-inset-bottom)] lg:sticky lg:top-0 lg:z-4 lg:border-t-0 lg:border-b lg:pb-0"
        >
          {ABAS.map(({ id, nome, Icone }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`aba-${id}`}
              aria-controls="painel-aba"
              aria-selected={aba === id}
              tabIndex={aba === id ? 0 : -1}
              onClick={() => abre(id)}
              className="flex min-h-17 cursor-pointer flex-col items-center justify-center gap-1 border-t-4 border-transparent text-[14px] font-semibold text-tinta/70 aria-selected:border-tinta aria-selected:text-tinta lg:min-h-13 lg:border-t-0 lg:border-b-4 lg:text-[16px]"
            >
              <Icone aria-hidden size={24} className="lg:hidden" />
              {nome}
            </button>
          ))}
        </div>

        <div
          ref={painel}
          role="tabpanel"
          id="painel-aba"
          aria-labelledby={`aba-${aba}`}
          className="grid scroll-mt-[calc(44svh+5rem)] content-start gap-6 max-lg:min-h-[calc(56svh-9rem)] deitado:min-h-[calc(100svh-6rem)] deitado:scroll-mt-4"
        >
          {aba === "desenho" && <AbaDesenho lata={lata} troca={troca} />}
          {aba === "cores" && <AbaCores lata={lata} troca={troca} />}
          {aba === "lata" && <AbaLata lata={lata} troca={troca} />}
          {aba === "texto" && <AbaTexto lata={lata} troca={troca} />}
          {aba === "versoes" && (
            <AbaVersoes
              lata={lata}
              publicada={publicada}
              versoes={versoes}
              opiniao={opiniao}
              notas={notas}
              ocupado={ocupado}
              usa={(l) => muda(l)}
              mudaVersoes={mudaVersoes}
              mudaOpiniao={(o) => {
                setOpiniao(o);
                agenda({ opiniao: o });
              }}
              mudaNotas={(n) => {
                setNotas(n);
                agenda({ notas: n.trim() || null });
              }}
              copia={copia}
              tira={tira}
              elimina={elimina}
            />
          )}
        </div>
      </div>
    </main>
  );
}
