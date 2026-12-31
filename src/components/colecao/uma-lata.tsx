import { ArrowLeft, ArrowRight, LayoutGrid } from "lucide-react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, ViewTransition, type CSSProperties, type TouchEvent } from "react";
import { alturaReal, ambiente, caminhoMini, numeroArquivo, quando, TIPOS, urlFoto, type LataPublica } from "@/lib/colecao";
import e from "./colecao.module.css";
import { FotoLata } from "./foto-lata";
import { CASA, Liga, type Vai } from "./liga";

const AVALIACAO = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1 });
const nomeDe = (l: LataPublica) => (l.edicao ? `${l.nome}, ${l.edicao}` : l.nome);

function siteDe(origem: string | undefined) {
  try {
    const u = new URL(origem ?? "");
    return u.protocol === "https:" ? u.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

type Props = {
  lata: LataPublica;
  anterior?: LataPublica;
  seguinte?: LataPublica;
  vai: Vai;
  aoAbrir: () => void;
};

export function UmaLata({ lata, anterior, seguinte, vai, aoAbrir }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const [escolha, setEscolha] = useState({ slug: "", i: 0 });
  // Ao passar para outra lata volta à primeira foto
  const qual = escolha.slug === lata.slug ? escolha.i : 0;
  const fotos = lata.fotos ?? [];
  const foto = fotos[qual];
  const { fundo, texto } = ambiente(fotos[0]?.cor);
  const aberta = useEffectEvent(aoAbrir);

  // O ecrã inteiro passa a ter a cor da lata, incluindo a barra do browser no telemóvel
  useLayoutEffect(() => {
    aberta();
    scrollTo(0, 0);
    const raiz = document.documentElement;
    raiz.style.setProperty("--fundo", fundo);
    raiz.style.setProperty("--texto", texto);
    const barra = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const antes = barra?.content ?? "";
    if (barra) barra.content = fundo;
    titulo.current?.focus({ preventScroll: true });
    return () => {
      raiz.style.removeProperty("--fundo");
      raiz.style.removeProperty("--texto");
      if (barra) barra.content = antes;
    };
  }, [lata.slug, fundo, texto]);
  useEffect(() => {
    document.title = `${nomeDe(lata)} | KR Energy`;
  }, [lata]);

  const passa = (para: "anterior" | "seguinte") => {
    const l = para === "anterior" ? anterior : seguinte;
    if (l) vai(`${CASA}/${l.slug}`, para);
  };
  const tecla = useEffectEvent((ev: KeyboardEvent) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === "ArrowLeft") passa("anterior");
    if (ev.key === "ArrowRight") passa("seguinte");
    if (ev.key === "Escape") vai(CASA, "fechar");
  });
  useEffect(() => {
    const aoCarregar = (ev: KeyboardEvent) => tecla(ev);
    addEventListener("keydown", aoCarregar);
    return () => removeEventListener("keydown", aoCarregar);
  }, []);
  const largou = (ev: TouchEvent) => {
    const { x, y } = toque.current ?? { x: 0, y: 0 };
    const [dx, dy] = [ev.changedTouches[0].clientX - x, ev.changedTouches[0].clientY - y];
    if (toque.current && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) passa(dx > 0 ? "anterior" : "seguinte");
    toque.current = null;
  };

  const site = siteDe(foto?.origem);
  const factos = [
    ["Marca", lata.marca],
    ["Número", numeroArquivo(lata.numero)],
    ["Edição", lata.edicao],
    ["Tipo", lata.tipo && TIPOS[lata.tipo]],
    ["Sabor", lata.sabor],
    ["Tamanho", lata.ml && `${lata.ml} ml`],
    ["Lançamento", quando(lata)],
    ["Avaliação", lata.avaliacao !== undefined && `${AVALIACAO.format(lata.avaliacao)} em 5`],
  ].filter((f): f is [string, string] => Boolean(f[1]));
  // A palavra mais comprida é que manda no tamanho das letras
  const letras = Math.max(4, ...lata.nome.split(/\s+/).map((p) => p.length));

  return (
    <main className={e.aberta}>
      <div
        className={e.palco}
        onTouchStart={(ev) => {
          toque.current = ev.touches.length === 1 ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null;
        }}
        onTouchEnd={largou}
      >
        <div className={e.titulo}>
          <h1 ref={titulo} tabIndex={-1} style={{ "--letras": letras } as CSSProperties}>
            {lata.nome}
          </h1>
        </div>
        <div className={e.vao} style={{ "--alta": alturaReal(lata) } as CSSProperties}>
          <span className={e.peca}>
            <ViewTransition
              key={lata.slug}
              name={`lata-${lata.slug}`}
              default="none"
              share="voa-lata"
              enter={{ seguinte: "entra-direita", anterior: "entra-esquerda", default: "none" }}
              exit={{ seguinte: "sai-esquerda", anterior: "sai-direita", default: "none" }}
            >
              <span className={e.pega} role="img" aria-label={`Lata de ${lata.marca}, ${nomeDe(lata)}`}>
                <FotoLata foto={foto} grande />
              </span>
            </ViewTransition>
          </span>
        </div>
        <div className={e.ficha}>
          <dl>
            {factos.map(([nome, valor]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
          {fotos.length > 1 && (
            <ul className={e.outras}>
              {fotos.map((f, i) => (
                <li key={f.caminho}>
                  <button type="button" aria-pressed={i === qual} aria-label={`Foto ${i + 1} de ${fotos.length}`} onClick={() => setEscolha({ slug: lata.slug, i })}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- já vem reduzida */}
                    <img src={urlFoto(caminhoMini(f.caminho))} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {site && (
            <p className={e.origem}>
              Foto de{" "}
              <a href={foto.origem} rel="noreferrer nofollow">
                {site}
              </a>
            </p>
          )}
        </div>
        <nav className={e.vizinhas} aria-label="Outras latas">
          {anterior ? (
            <Liga vai={vai} movimento="anterior" href={`${CASA}/${anterior.slug}`} aria-label={`Anterior: ${nomeDe(anterior)}`}>
              <ArrowLeft aria-hidden size={20} />
              <span>{nomeDe(anterior)}</span>
            </Liga>
          ) : (
            <span />
          )}
          <Liga vai={vai} movimento="fechar" href={CASA}>
            <LayoutGrid aria-hidden size={18} />
            <strong>Voltar à coleção</strong>
          </Liga>
          {seguinte ? (
            <Liga vai={vai} movimento="seguinte" href={`${CASA}/${seguinte.slug}`} aria-label={`Seguinte: ${nomeDe(seguinte)}`}>
              <span>{nomeDe(seguinte)}</span>
              <ArrowRight aria-hidden size={20} />
            </Liga>
          ) : (
            <span />
          )}
        </nav>
      </div>

      {(lata.descricao || lata.curiosidades) && (
        <div className={e.historia}>
          {lata.descricao && <p>{lata.descricao}</p>}
          {lata.curiosidades && (
            <section>
              <h2>Curiosidades</h2>
              <p>{lata.curiosidades}</p>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
