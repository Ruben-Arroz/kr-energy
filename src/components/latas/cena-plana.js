// A mesma cena sem WebGL, para os telemóveis que não abrem 3D: o rótulo é cortado em tiras
// verticais e cada tira é posta no sítio onde estaria se a lata fosse redonda.
import { arruma, CORES_METAL, FORMATOS, faixa, perfil } from "./medidas";
import { rotulo, cenario } from "./rotulos";

const T = Math.PI * 2;
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => {
  v = limita(v);
  return v * v * (3 - 2 * v);
};
const mod = (a, n) => ((a % n) + n) % n;

const ALTO = 2 * Math.tan((24 * Math.PI) / 360);

// Luz de estúdio: bordas escuras e dois reflexos altos
const LUZ = [
  [0, "rgba(0,0,0,.62)"],
  [0.07, "rgba(0,0,0,.3)"],
  [0.13, "rgba(255,255,255,.34)"],
  [0.21, "rgba(255,255,255,.3)"],
  [0.29, "rgba(255,255,255,0)"],
  [0.62, "rgba(0,0,0,.05)"],
  [0.8, "rgba(0,0,0,.24)"],
  [0.86, "rgba(255,255,255,.3)"],
  [0.9, "rgba(255,255,255,.26)"],
  [0.94, "rgba(0,0,0,.34)"],
  [1, "rgba(0,0,0,.66)"],
];
const METAL = [
  [0, "#4b4f4e"],
  [0.14, "#eef0ef"],
  [0.3, "#a9aeac"],
  [0.6, "#c9cdcb"],
  [0.82, "#7d8280"],
  [0.88, "#f4f5f3"],
  [1, "#3f4342"],
];

export function cria(tela, latas) {
  const N = latas.length;
  const g = tela.getContext("2d", { alpha: false });
  if (!g) throw new Error("sem canvas 2D");
  const rot = [],
    fun = [];
  let W = 1,
    H = 1,
    D = 1,
    anterior = "",
    tocaveis = [];
  const mede = () => {
    W = tela.clientWidth;
    H = tela.clientHeight;
    D = Math.min(devicePixelRatio, 1.5);
    tela.width = Math.round(W * D);
    tela.height = Math.round(H * D);
    anterior = "";
  };
  mede();
  addEventListener("resize", mede);

  const degrade = (cores, r) => {
    const d = g.createLinearGradient(-r, 0, r, 0);
    cores.forEach(([p, c]) => d.addColorStop(p, c));
    return d;
  };

  // x, y: centro da lata no ecrã. s: pixéis por centímetro. t: parte da volta em que entra o rótulo b.
  function lata({ x, y, s, dist, a, b, t, angulo, inclina }) {
    const l = latas[t > 0.5 ? b : a],
      f = FORMATOS[l.formato],
      RAIO = f.R,
      MEIO = f.A / 2,
      [Y0, Y1] = faixa(f),
      corte = perfil(f),
      topo = f.A;
    const A = rot[a] || rot[b],
      B = rot[b] || rot[a],
      r = RAIO * s;
    if (!A || y - 9 * s > H || y + 9 * s < 0) return;
    g.save();
    g.translate(x, y);
    g.rotate(inclina);
    const alt = (v) => (MEIO - v) * s;

    // Fundo e recravação, em alumínio
    const barra = (r1, y1, r2, y2, curva, cor) => {
      g.fillStyle = degrade(METAL, r2 * s);
      g.beginPath();
      g.moveTo(-r1 * s, alt(y1));
      g.lineTo(-r2 * s, alt(y2));
      g.quadraticCurveTo(0, alt(y2 + curva), r2 * s, alt(y2));
      g.lineTo(r1 * s, alt(y1));
      g.quadraticCurveTo(0, alt(y1 + curva), -r1 * s, alt(y1));
      g.closePath();
      g.fill();
      if (cor && cor !== "prata") {
        g.globalCompositeOperation = "multiply";
        g.fillStyle = CORES_METAL[cor].cor;
        g.fill();
        g.globalCompositeOperation = "source-over";
      }
    };
    barra(corte[0][0] * 0.96, -0.02, corte[1][0], 0.2, -0.1);

    g.beginPath();
    corte.forEach(([r1, v]) => g.lineTo(-r1 * s, alt(v)));
    g.quadraticCurveTo(0, alt(topo - 0.1), f.gola * s, alt(topo - 0.24));
    corte.toReversed().forEach(([r1, v]) => g.lineTo(r1 * s, alt(v)));
    g.quadraticCurveTo(0, alt(-0.2), -corte[0][0] * s, alt(0));
    g.closePath();
    g.save();
    g.clip();
    g.fillStyle = degrade(METAL, r);
    g.fillRect(-r, alt(17), 2 * r, 17 * s);
    // Só as tiras que cabem no ecrã
    const passo = 2 / D,
      de = Math.max(-r, -x - r * 0.2),
      ate = Math.min(r, W - x + r * 0.2);
    for (let q = de; q < ate; q += passo) {
      const k = limita((q + passo / 2) / r, -0.9999, 0.9999),
        teta = Math.asin(k),
        u = mod(0.5 + (teta - angulo) / T, 1),
        img = u >= 1 - t ? B : A,
        larg = Math.max(1, (passo / r / Math.sqrt(1 - k * k) / T) * img.width),
        // O que está mais perto da câmara vê-se um pouco maior
        perto = (dist - RAIO) / (dist - RAIO * Math.cos(teta)),
        cima = alt(Y1) * perto,
        baixo = alt(Y0) * perto,
        sx = Math.min(img.width - 1, u * img.width);
      g.drawImage(img, sx, 0, Math.min(larg, img.width - sx), img.height, q, cima, passo + 0.6, baixo - cima);
    }
    g.fillStyle = degrade(LUZ, r);
    g.fillRect(-r, alt(17), 2 * r, 17 * s);
    // Sombra da recravação na gola
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(-r, alt(topo - 0.24), 2 * r, 0.09 * s);
    g.restore();
    // A dobra que fecha a lata: aresta, face e lábio de baixo
    barra(f.borda - 0.03, topo - 0.27, f.borda, topo - 0.2, 0.1, l.tampa);
    barra(f.borda, topo - 0.2, f.borda, topo - 0.09, 0.1, l.tampa);
    barra(f.borda, topo - 0.09, f.borda - 0.1, topo, 0.1, l.tampa);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(-f.borda * 0.72 * s, alt(topo - 0.05), f.borda * 0.5 * s, Math.max(1, 0.04 * s));
    g.restore();
  }

  function fundo(img, zoom, dx, dy, de, ate) {
    if (!img || ate <= de) return;
    const k = W / H,
      q = 2048 / 1456,
      ex = k > q ? 0.92 : (0.92 * k) / q,
      ey = k > q ? (0.92 * q) / k : 0.92,
      w = (W * zoom) / ex,
      h = (H * zoom) / ey,
      u = 0.5 + dx - (0.5 * ex) / zoom,
      y = H / 2 - h * (0.5 - dy);
    g.save();
    g.beginPath();
    g.rect(de * W, 0, (ate - de) * W, H);
    g.clip();
    for (let x = -mod(u, 1) * w; x < W; x += w) g.drawImage(img, x, y, w + 1, h);
    g.restore();
  }

  return {
    prepara(i) {
      rot[i] ||= rotulo(latas[i], 1536);
      fun[i] ||= cenario(latas[i], 1024);
      anterior = "";
    },
    fecha() {
      removeEventListener("resize", mede);
      // Devolve já a memória, sem esperar pelo browser
      [...rot, ...fun].forEach((c) => c && (c.width = c.height = 0));
    },
    emCima(x, y) {
      const l = tocaveis.find((q) => Math.abs(x - q.x) < q.l && Math.abs(y - q.y) < q.a);
      return l ? l.i : -1;
    },
    desenha(e) {
      // Parada, não gasta bateria a repetir o mesmo desenho
      const agora = [e.pos, e.abre, e.final, e.rx, e.ry, e.giro].map((v) => v.toFixed(3)).join();
      if (agora === anterior) return;
      anterior = agora;

      const i = Math.floor(e.pos),
        r = e.pos - i,
        a = mod(i, N),
        b = mod(i + 1, N),
        estreito = W / H < 0.9,
        p = suave(e.abre),
        q = suave(e.final),
        perto = 12.6 / ALTO + 3.3,
        longe = (estreito ? 28.5 : 20.5) / ALTO,
        z = perto + (longe - perto) * p;
      g.setTransform(D, 0, 0, D, 0, 0);

      const zoom = 1.35 - 0.3 * p,
        dx = e.rx * -0.025 - e.pos * 0.12,
        dy = e.ry * 0.02,
        corte = r <= 0 ? 0 : limita(suave((r - 0.2) / 0.6) * 1.02 - 0.01);
      g.fillStyle = latas[a].base;
      g.fillRect(0, 0, W, H);
      fundo(fun[a] || fun[b], zoom, dx, dy, corte, 1);
      fundo(fun[b] || fun[a], zoom, dx, dy, 0, corte);
      const v = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) * 0.56);
      v.addColorStop(0.15, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,.55)");
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
      if (q > 0) {
        g.globalAlpha = q * 0.62;
        g.fillStyle = "#000";
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
      }

      // Final: a lata do centro dá lugar às seis lado a lado
      const s = H / (ALTO * (z - 3.3)),
        largo = (ALTO * z * W) / H,
        { porLinha, lugar } = arruma(N, estreito),
        passo = Math.min(estreito ? 12 : 8.2, largo / (porLinha + (estreito ? 0.15 : 0.5))),
        esc = Math.min(estreito ? 0.52 : 0.62, (passo * 0.86) / 6.6);
      if (q < 0.999) {
        const y = H / 2 - ((estreito ? 2.7 : 0) * p + 0.1 * (1 - p) + q * 22) * s,
          meu = s * (1 - q * (1 - esc));
        if (p > 0.3 && q < 0.5) {
          g.save();
          g.translate(W / 2, y + 8.6 * meu);
          g.scale(1, 0.22);
          const o = g.createRadialGradient(0, 0, 0, 0, 0, 6 * meu);
          o.addColorStop(0, `rgba(0,0,0,${0.75 * p * (1 - q)})`);
          o.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = o;
          g.fillRect(-6 * meu, -6 * meu, 12 * meu, 12 * meu);
          g.restore();
        }
        lata({
          x: W / 2,
          y,
          s: meu,
          dist: z,
          a,
          b,
          t: r,
          angulo: r * T + e.giro + e.rx * 0.38,
          inclina: -0.07 * p * Math.sin(e.pos * T * 0.5 + 0.6),
        });
      }
      tocaveis = [];
      if (q > 0)
        latas.forEach((_, k) => {
          const m = suave(e.final * 1.9 - k * 0.15);
          if (m <= 0.001) return;
          const [c, li] = lugar(k),
            x = W / 2 + c * passo * s,
            y = H / 2 - (li * 16.6 * esc * 0.6 - (estreito ? 1.3 : 1.4) - (1 - m) * 24) * s;
          tocaveis.push({ i: k, x, y, l: 3.3 * esc * s, a: 8.4 * esc * s });
          lata({ x, y, s: s * esc, dist: z, a: k, b: k, t: 0, angulo: (1 - m) * 3 + e.rx * 0.25, inclina: 0 });
        });
    },
  };
}
