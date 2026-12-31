import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, ViewTransition, type CSSProperties, type ReactNode, type RefObject } from "react";
import { LOGO } from "@/components/ui/logo-paths";
import { alturaReal, ARRUMACOES, numeroArquivo, type Arrumacao, type Grupo, type LataPublica } from "@/lib/colecao";
import e from "./colecao.module.css";
import { FotoLata, Silhueta } from "./foto-lata";
import { CASA, Liga, type Vai } from "./liga";

const latasDe = (n: number) => (n === 1 ? "1 lata" : `${n} latas`);

type Props = {
  latas: LataPublica[];
  grupos: Grupo[];
  por: Arrumacao;
  mudaPor: (por: Arrumacao) => void;
  pedido: string;
  mudaPedido: (pedido: string) => void;
  vai: Vai;
  /** Onde a prateleira ficou da última vez */
  deixada: RefObject<{ altura: number; slug: string }>;
};

export function Estante({ latas, grupos, por, mudaPor, pedido, mudaPedido, vai, deixada }: Props) {
  const caixa = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const { altura, slug } = deixada.current;
    if (!slug) return;
    scrollTo(0, altura);
    document.getElementById(slug)?.focus({ preventScroll: true });
  }, [deixada]);
  useEffect(() => {
    document.title = "A minha coleção | KR Energy";
  }, []);

  const marcas = new Set(latas.map((l) => l.marca)).size;
  const achadas = grupos.reduce((n, g) => n + g.latas.length, 0);
  let vista = 0;
  return (
    <main>
      <div className={e.topo}>
        <div>
          <h1>A minha coleção</h1>
          <p>
            {latas.length === 0
              ? "Ainda não há latas na prateleira."
              : `${latasDe(latas.length)} de ${marcas === 1 ? "uma marca" : `${marcas} marcas`}, à escala umas das outras.`}
          </p>
        </div>
        {latas.length > 1 && (
          <div className={e.controlos}>
            <div className={e.procura}>
              <Search aria-hidden size={20} />
              <input
                ref={caixa}
                type="search"
                aria-label="Procurar na coleção"
                placeholder="Marca, nome ou número"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                value={pedido}
                onChange={(ev) => mudaPedido(ev.target.value)}
                onKeyDown={(ev) => ev.key === "Enter" && ev.currentTarget.blur()}
              />
              {pedido && (
                <button
                  type="button"
                  aria-label="Limpar a procura"
                  onClick={() => {
                    mudaPedido("");
                    caixa.current?.focus();
                  }}
                >
                  <X aria-hidden size={20} />
                </button>
              )}
            </div>
            <fieldset className={e.arrumar}>
              <legend>Arrumar por</legend>
              {Object.entries(ARRUMACOES).map(([valor, nome]) => (
                <label key={valor}>
                  <input type="radio" name="por" checked={por === valor} onChange={() => mudaPor(valor as Arrumacao)} />
                  {nome}
                </label>
              ))}
            </fieldset>
          </div>
        )}
      </div>

      <p role="status" className={achadas || !latas.length ? "sr-only" : e.nada}>
        {pedido.trim() && (achadas ? `${latasDe(achadas)} com “${pedido.trim()}”` : `Nenhuma lata com “${pedido.trim()}”.`)}
      </p>

      <div className={e.estante} style={{ "--maior": Math.max(168, ...latas.map(alturaReal)) } as CSSProperties}>
        {por === "numero" && !pedido.trim() && <LugarGuardado />}
        {grupos.map((g) => (
          <Prateleira key={g.nome} nome={g.nome} quantas={g.latas.length}>
            {g.latas.map((l) => (
              <li key={l.slug} style={{ "--alta": alturaReal(l) } as CSSProperties}>
                <Liga vai={vai} movimento="abrir" id={l.slug} href={`${CASA}/${l.slug}`}>
                  <span className={e.vao}>
                    <span className={e.peca}>
                      <ViewTransition
                        name={`lata-${l.slug}`}
                        default="none"
                        share="voa-lata"
                        update={{ arrumar: "voa-lata", default: "none" }}
                      >
                        <span className={e.pega}>
                          <FotoLata foto={l.fotos?.[0]} logo={vista++ < 8} />
                        </span>
                      </ViewTransition>
                    </span>
                  </span>
                  <span className={e.etiqueta}>
                    <span className={e.numero}>{numeroArquivo(l.numero)}</span>
                    {por !== "marca" && <span className={e.marca}>{l.marca}</span>}
                    <span>{l.nome}</span>
                    {l.edicao && <span className={e.edicao}>{l.edicao}</span>}
                  </span>
                </Liga>
              </li>
            ))}
          </Prateleira>
        ))}
        {por === "marca" && !pedido.trim() && <LugarGuardado />}
      </div>

      <footer className={e.rodape}>
        <p>As marcas e as fotos das latas pertencem aos seus donos.</p>
        <a href="https://github.com/Ruben-Arroz/kr-energy">Código no GitHub</a>
      </footer>
    </main>
  );
}

/** Uma marca ou uma cor. As pequenas ficam lado a lado na mesma prateleira. */
function Prateleira({ nome, quantas, children }: { nome: string; quantas: number; children: ReactNode }) {
  // Espaços de lata que ocupa, e letras do título, para ele caber por cima de uma lata só
  const medidas = { "--n": Math.max(1, quantas), "--letras": nome.length + String(quantas).length + 1 };
  return (
    <section className={e.grupo} style={medidas as CSSProperties}>
      <h2 className={e.nome}>
        <span>
          {nome}{" "}
          <span className={e.conta} aria-label={latasDe(quantas)}>
            {quantas}
          </span>
        </span>
      </h2>
      <ul className={e.fila}>{children}</ul>
    </section>
  );
}

/** O número 000 da coleção está à espera da primeira lata KR. */
const LugarGuardado = () => (
  <Prateleira nome="KR Energy" quantas={0}>
    <li style={{ "--alta": 168 } as CSSProperties}>
      <Link href="/">
        <span className={e.vao}>
          <span className={`${e.peca} ${e.guardado}`}>
            <Silhueta>
              {/* A logo mede 236 por 851 e fica com 100 mm de altura, ao centro */}
              <path d={LOGO.simbolo.d} fill="currentColor" stroke="none" fillRule="evenodd" transform="translate(33 34) scale(0.1175)" />
            </Silhueta>
          </span>
        </span>
        <span className={e.etiqueta}>
          <span className={e.numero}>000</span>
          <span>Lugar guardado para a nossa</span>
        </span>
      </Link>
    </li>
  </Prateleira>
);
