"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/ui/logo";
import { confere, LATAS, MAXIMO_NO_SITE, type Lata } from "./latas";
import e from "./inicio.module.css";

const VOLTA = Math.PI * 2;

// Ecrãs de scroll: abertura, uma volta por sabor, fila final
const ABRE = 0.9;
const PASSO = 1.15;
const fimDe = (n: number) => ABRE + PASSO * (n - 1);
// Com uma lata só não há fila final
const filaDe = (n: number) => (n > 1 ? 1.3 : 0);
const NUMEROS = ["", "Um", "Dois", "Três", "Quatro", "Cinco", "Seis", "Sete", "Oito"];

const mod = (a: number, n: number) => ((a % n) + n) % n;
const limita = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => {
  const t = limita(v);
  return t * t * (3 - 2 * t);
};
const pausa = (ms = 0) => new Promise((r) => setTimeout(r, ms));
// Com pouca rede, um ficheiro que falhou costuma chegar à segunda
const insiste = <T,>(pede: () => Promise<T>) => pede().catch(() => pausa(1200).then(pede));

// Cada visita abre numa lata diferente da anterior
function sorteia(N: number) {
  let anterior = -1;
  try {
    anterior = Number(localStorage.getItem("kr-lata") ?? -1);
  } catch {}
  let i = Math.floor(Math.random() * N);
  if (i === anterior) i = (i + 1) % N;
  try {
    localStorage.setItem("kr-lata", String(i));
  } catch {}
  return i;
}

/**
 * As latas escolhidas no estúdio. Se não houver, ou a rede falhar, ficam as que vêm com o código.
 * Em /?previa vêem-se os rascunhos guardados neste browser pelo estúdio, sem publicar nada.
 */
async function escolhidas(): Promise<{ latas: Lata[]; previa: boolean }> {
  const passa = (v: unknown) => (Array.isArray(v) ? v.map(confere).filter((l) => l !== null).slice(0, MAXIMO_NO_SITE) : []);
  try {
    if (new URLSearchParams(location.search).has("previa")) {
      const latas = passa(JSON.parse(localStorage.getItem("kr-previa") ?? "[]"));
      if (latas.length) return { latas, previa: true };
    }
    const r = await fetch("/api/sabores", { signal: AbortSignal.timeout(4000) });
    const latas = r.ok ? passa(await r.json()) : [];
    if (latas.length) return { latas, previa: false };
  } catch {}
  return { latas: LATAS, previa: false };
}

type Estado = "carrega" | "pronto" | "falhou";
type Cena = {
  prepara: (i: number) => void;
  fecha: () => void;
  emCima: (x: number, y: number) => number;
  desenha: (e: Record<"pos" | "abre" | "final" | "rx" | "ry" | "giro" | "sobre", number>) => void;
};

const DESCRICAO = "Lata KR Energy. Arrasta para a rodar.";

/** Em krenergy.pt/?diag mostra porque é que não houve 3D, para se poder ver num telemóvel. */
function Diagnostico({ motivo }: { motivo: string }) {
  if (!new URLSearchParams(location.search).has("diag")) return null;
  return <p className={e.diagnostico}>{motivo}</p>;
}

export function Inicio({ children }: { children: React.ReactNode }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const telaPlana = useRef<HTMLCanvasElement>(null);
  const legenda = useRef<HTMLDivElement>(null);
  const dica = useRef<HTMLParagraphElement>(null);
  const fila = useRef<HTMLDivElement>(null);
  const muda = useRef(() => {});
  const [latas, setLatas] = useState(LATAS);
  const [previa, setPrevia] = useState(false);
  const [estado, setEstado] = useState<Estado>("carrega");
  const [feitas, setFeitas] = useState(0);
  const [tema, setTema] = useState(0);
  const [sobre, setSobre] = useState(-1);
  // Sem WebGL, as mesmas latas são desenhadas no segundo canvas
  const [plano, setPlano] = useState(false);
  const [motivo, setMotivo] = useState("");

  useEffect(() => {
    const canvas3d = tela.current!;
    const canvas2d = telaPlana.current!;
    const raiz = document.documentElement;
    const ouvintes = new AbortController();
    const { signal } = ouvintes;
    const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const semRato = matchMedia("(hover: none)").matches;
    let quadro = 0;
    let fecha = () => {};

    const abre = async () => {
      const escolha = await escolhidas();
      if (signal.aborted) return;
      const { latas } = escolha;
      const N = latas.length;
      const FIM = fimDe(N);
      const FILA = filaDe(N);
      setLatas(latas);
      setPrevia(escolha.previa);
      const inicial = sorteia(N);
      let temaAtual = -1;
      const pinta = (i: number) => {
        if (i === temaAtual) return;
        temaAtual = i;
        raiz.style.setProperty("--texto", latas[i].tinta);
        raiz.style.setProperty("--fundo", latas[i].base);
        setTema(i);
      };

      await insiste(() => import("./letras")).then((m) => m.preparaLetras());
      if (signal.aborted) return;

      const monta = async (nova: Cena) => {
        try {
          for (let k = 0; k < N && !signal.aborted; k++) {
            nova.prepara(mod(inicial + k, N));
            setFeitas(k + 1);
            await pausa();
          }
        } catch (erro) {
          nova.fecha();
          throw erro;
        }
        if (signal.aborted) nova.fecha();
        return nova;
      };
      const montaPlana = async (erro: unknown) => {
        console.warn("sem 3D:", erro);
        setMotivo(String(erro));
        const { cria } = await insiste(() => import("./cena-plana"));
        // Já visível, para a cena poder medir o ecrã
        canvas3d.hidden = true;
        canvas2d.hidden = false;
        setPlano(true);
        return monta(cria(canvas2d, latas));
      };
      let substituta: Promise<Cena> | undefined;
      let cena: Cena;
      try {
        const { cria } = await insiste(() => import("./cena"));
        cena = await monta(
          cria(canvas3d, (erro: unknown) => {
            if (substituta || signal.aborted) return;
            substituta = montaPlana(erro);
            void substituta.then((nova) => {
              if (signal.aborted) return;
              cena?.fecha();
              cena = nova;
              fecha = nova.fecha;
            });
          }, latas),
        );
        if (substituta) cena = await substituta;
      } catch (erro) {
        if (signal.aborted) return;
        cena = await montaPlana(erro);
      }
      if (signal.aborted) return;
      fecha = cena.fecha;
      pinta(inicial);

      let desvio = inicial;
      let alvo = inicial;
      let agora = 0;
      let rx = 0;
      let ry = 0;
      let mx = 0;
      let my = 0;
      let giro = 0;
      let velocidade = 0;
      let agarrada = false;
      let xAnterior = 0;
      let final = 0;
      let posicao = inicial;
      let debaixo = -1;
      let antes = 0;

      addEventListener(
        "pointermove",
        (ev) => {
          mx = (ev.clientX / innerWidth) * 2 - 1;
          my = (ev.clientY / innerHeight) * 2 - 1;
          if (!agarrada) return;
          velocidade = (ev.clientX - xAnterior) * 0.011;
          xAnterior = ev.clientX;
          giro += velocidade;
        },
        { signal },
      );
      const telas = [canvas3d, canvas2d];
      const larga = () => {
        agarrada = false;
        for (const t of telas) delete t.dataset.cursor;
      };
      addEventListener("pointerup", larga, { signal });
      addEventListener("pointercancel", larga, { signal });
      for (const canvas of telas) {
        canvas.addEventListener(
          "pointerdown",
          (ev) => {
            agarrada = true;
            xAnterior = ev.clientX;
            canvas.dataset.cursor = "agarra";
            if (ev.pointerType === "mouse") canvas.setPointerCapture(ev.pointerId);
          },
          { signal },
        );
        canvas.addEventListener(
          "click",
          (ev) => {
            const i = final > 0.7 ? cena.emCima(ev.clientX, ev.clientY) : -1;
            if (i >= 0) alvo += mod(i - Math.round(posicao - desvio + alvo), N);
          },
          { signal },
        );
      }
      muda.current = () => {
        alvo += 1;
      };

      const desenha = (t: number) => {
        const dt = Math.min(0.05, (t - antes) / 1000 || 0.016);
        antes = t;
        const segue = (v: number) => 1 - Math.exp(-dt * v);

        agora += (scrollY / innerHeight - agora) * (parado ? 1 : segue(9));
        desvio += (alvo - desvio) * (parado ? 1 : segue(3.4));
        if (Math.abs(alvo - desvio) < 0.0008) desvio = alvo;
        rx += ((parado ? 0 : mx) - rx) * segue(5);
        ry += ((parado ? 0 : my) - ry) * segue(5);
        if (!agarrada) {
          // Depois de largada, a lata volta a ficar de frente
          giro += velocidade;
          velocidade *= Math.exp(-dt * 3);
          giro += (Math.round(giro / VOLTA) * VOLTA - giro) * segue(1.6);
        }

        const abertura = limita(agora / ABRE);
        const s = Math.min(N - 1, Math.max(0, (agora - ABRE) / PASSO));
        const i = Math.floor(s);
        posicao = desvio + i + suave((s - i - 0.22) / 0.62);
        if (parado) posicao = Math.round(posicao);
        final = FILA ? limita((agora - FIM - 0.45) / FILA) : 0;
        pinta(mod(Math.round(posicao), N));

        const novo =
          final > 0.7 && !semRato ? cena.emCima(((mx + 1) / 2) * innerWidth, ((my + 1) / 2) * innerHeight) : -1;
        if (novo !== debaixo) {
          debaixo = novo;
          for (const t of telas) t.toggleAttribute("data-aponta", novo >= 0);
          setSobre(novo);
        }

        const quieta = 1 - limita(Math.abs(posicao - Math.round(posicao)) * 5);
        if (legenda.current) {
          legenda.current.style.opacity = String(suave((abertura - 0.55) / 0.45) * quieta * (1 - suave(final * 5)));
          legenda.current.style.transform = `translateY(${(1 - quieta) * 24}px)`;
        }
        if (dica.current) dica.current.style.opacity = String(1 - suave(abertura * 4));
        if (fila.current) fila.current.style.opacity = String(suave((final - 0.55) * 3));

        // Fora do ecrã não vale a pena gastar bateria
        if (agora < FIM + FILA + 2.6) cena.desenha({ pos: posicao, abre: abertura, final, rx, ry, giro, sobre: debaixo });
        quadro = requestAnimationFrame(desenha);
      };
      quadro = requestAnimationFrame(desenha);
      setEstado("pronto");
    };

    abre().catch((erro) => {
      if (signal.aborted) return;
      console.error(erro);
      setMotivo(String(erro));
      setEstado("falhou");
    });

    return () => {
      ouvintes.abort();
      cancelAnimationFrame(quadro);
      fecha();
      raiz.style.removeProperty("--texto");
      raiz.style.removeProperty("--fundo");
    };
  }, []);

  const N = latas.length;
  const lata = latas[Math.min(tema, N - 1)];
  const mostraLatas = (ev: React.MouseEvent) => {
    ev.preventDefault();
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: ABRE * innerHeight, behavior: calmo ? "auto" : "smooth" });
  };

  return (
    <div className={e.pagina} data-estado={estado}>
      <noscript>
        <style>{`[data-espera]{position:relative!important;height:100svh}[data-3d]{display:none!important}`}</style>
      </noscript>

      <header className={e.cabecalho}>
        <a href="#topo" aria-label="KR Energy, início">
          <Logo variante="icone" className={e.simbolo} />
        </a>
        <nav className={e.nav} aria-label="Página">
          <a href="#latas" onClick={mostraLatas}>
            Latas
          </a>
          <a href="#marca">A marca</a>
        </nav>
        <nav className={`${e.nav} ${e.direita}`} aria-label="Site">
          <Link href="/colecao">A minha coleção</Link>
          <a href="#apoiar">Apoiar</a>
        </nav>
        {N > 1 && (
          <button type="button" className={e.botao} data-3d onClick={() => muda.current()}>
            Mudar de tema
          </button>
        )}
      </header>

      <main id="topo">
        <h1 className="sr-only">KR Energy</h1>

        <div className={e.espera} data-espera>
          <Logo variante="vertical" className={e.logoEspera} />
          <p role="status" data-3d={estado === "falhou" ? undefined : ""}>
            {estado === "falhou"
              ? "As latas não chegaram a carregar. Confirma a ligação e volta a abrir a página."
              : `A desenhar as latas, ${feitas} de ${N}`}
          </p>
        </div>

        <canvas ref={tela} className={e.tela} data-3d hidden={plano} role="img" aria-label={DESCRICAO} />
        <canvas ref={telaPlana} className={e.tela} data-3d hidden={!plano} role="img" aria-label={DESCRICAO} />
        {motivo && <Diagnostico motivo={motivo} />}
        {previa && <p className={e.previa}>Pré-visualização. Só tu vês isto, neste aparelho.</p>}
        <div id="latas" className={e.palco} data-3d style={{ height: `${(fimDe(N) + 0.5 + filaDe(N) + 1) * 100}vh` }} />

        <div ref={legenda} className={e.legenda} data-3d aria-live="polite">
          <h2>{lata.nome}</h2>
          <div>
            <p className={e.sabor}>{lata.sabor}</p>
            <p className={e.texto}>{lata.texto}</p>
          </div>
        </div>
        <p ref={dica} className={e.dica} data-3d>
          Faz scroll para afastar
        </p>
        <div ref={fila} className={e.fila} data-3d>
          <h2>
            {N === 1 ? "Um sabor, um mundo" : `${NUMEROS[N]} sabores, ${NUMEROS[N].toLowerCase()} mundos`}
          </h2>
          <p>
            {sobre >= 0
              ? `${latas[sobre].nome}, ${latas[sobre].sabor.toLowerCase()}`
              : "Escolhe uma lata para mudar o tema do site"}
          </p>
        </div>

        {children}
      </main>
    </div>
  );
}
