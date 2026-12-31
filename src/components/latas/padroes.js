// Desenhos de base para experimentar no estúdio. Como os das latas de origem, dão a volta sem
// costura e saem iguais em qualquer tamanho. As duas últimas cores de c são as da fruta.
import { KR } from "./logo-plana";
import { hex, mistura, ruidoDe, sorte } from "./tinta";

const T = Math.PI * 2;
const limita = (v) => Math.min(1, Math.max(0, v));

const enche = (g, w, h, cor) => {
  g.fillStyle = cor;
  g.fillRect(0, 0, w, h);
};
const degrade = (g, w, h, de, ate, a = 0, b = 1) => {
  const d = g.createLinearGradient(0, h * a, 0, h * b);
  d.addColorStop(0, de);
  d.addColorStop(1, ate);
  enche(g, w, h, d);
};
const poligono = (g, pontos) => {
  g.beginPath();
  for (const [x, y] of pontos) g.lineTo(x, y);
  g.closePath();
};

// Faz as contas numa grelha pequena e pinta ponto a ponto no tamanho pedido.
// tinta(z, d): z é o valor de cada campo nesse ponto; d, quanto o primeiro muda de um ponto ao outro.
function pintaCampos(g, w, h, campos, tinta) {
  const fw = 512,
    fh = Math.round((fw * h) / w),
    k = fw / w,
    F = campos.map((f) => {
      const a = new Float32Array((fw + 1) * (fh + 2));
      for (let j = 0; j < fh + 2; j++) for (let i = 0; i <= fw; i++) a[j * (fw + 1) + i] = f((i % fw) / fw, j / fw + 1);
      return a;
    }),
    z = new Float32Array(campos.length),
    im = g.createImageData(w, h),
    p = im.data;
  for (let y = 0, e = 0; y < h; y++) {
    const Y = y * k,
      j = Y | 0,
      b = Y - j;
    for (let x = 0; x < w; x++, e += 4) {
      const X = x * k,
        i = X | 0,
        a = X - i,
        o = j * (fw + 1) + i;
      for (let n = 0; n < F.length; n++) {
        const f = F[n];
        z[n] = (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + fw + 1] * (1 - a) + f[o + fw + 2] * a) * b;
      }
      const f = F[0],
        d = Math.hypot(f[o + 1] - f[o], f[o + fw + 1] - f[o]) * k,
        q = tinta(z, d);
      p[e] = q[0];
      p[e + 1] = q[1];
      p[e + 2] = q[2];
      p[e + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
}

export const PADRAO = {
  // Uma cor em cima e outra em baixo
  liso(g, w, h, c) {
    degrade(g, w, h, c[0], c[1], 0.12, 0.9);
  },

  // Riscas de corrida, inclinadas
  riscas(g, w, h, c) {
    enche(g, w, h, c[0]);
    const p = w / 4,
      k = h * 0.36;
    for (const [x, l, cor] of [
      [0.04, 0.34, c[1]],
      [0.43, 0.13, c[2]],
      [0.61, 0.045, c[3]],
      [0.7, 0.045, c[3]],
      [0.86, 0.09, mistura(c[0], c[1], 0.45)],
    ])
      for (let i = -3; i < 6; i++) {
        const a = (i + x) * p;
        poligono(g, [
          [a, h],
          [a + k, 0],
          [a + k + l * p, 0],
          [a + l * p, h],
        ]);
        g.fillStyle = cor;
        g.fill();
      }
  },

  // Relâmpagos de alto a baixo
  raios(g, w, h, c, s) {
    degrade(g, w, h, c[0], mistura(c[0], c[1], 0.55));
    const r = sorte(17 + s * 101);
    const forma = [
      [0.62, -0.04],
      [0.1, 0.43],
      [0.47, 0.405],
      [0.2, 0.735],
      [0.5, 0.71],
      [0.3, 1.04],
      [0.94, 0.6],
      [0.6, 0.625],
      [0.98, 0.29],
      [0.64, 0.315],
      [1.04, -0.04],
    ];
    const raio = (x, l, vira, f) => {
      for (const d of [-w, 0, w]) {
        g.save();
        g.translate(x * w + d, 0);
        poligono(
          g,
          forma.map(([a, b]) => [(a - 0.55) * l * w * vira, b * h]),
        );
        f(l * w * vira);
        g.restore();
      }
    };
    for (let i = 0; i < 9; i++)
      raio((i + r() * 0.7) / 9, 0.09 + r() * 0.08, r() < 0.5 ? 1 : -1, () => {
        g.fillStyle = mistura(c[0], c[1], 0.45 + r() * 0.55);
        g.fill();
      });
    g.lineJoin = "miter";
    for (const [x, l, vira] of [
      [0.02, 0.15, -1],
      [0.19, 0.13, 1],
      [0.345, 0.17, -1],
      [0.5, 0.13, 1],
      [0.655, 0.17, 1],
      [0.82, 0.13, -1],
    ])
      raio(x + (r() - 0.5) * 0.02, l, vira, (largo) => {
        g.strokeStyle = c[0];
        g.lineWidth = w * 0.012;
        g.stroke();
        g.fillStyle = c[2];
        g.fill();
        // Um dos lados apanha a luz
        g.clip();
        g.translate(-largo * 0.13, 0);
        poligono(
          g,
          forma.map(([a, b]) => [(a - 0.55) * largo, b * h]),
        );
        g.fillStyle = c[3];
        g.globalCompositeOperation = "source-over";
        g.save();
        g.clip();
        g.fillRect(-w, 0, 2 * w, h);
        g.restore();
        g.translate(largo * 0.3, 0);
        poligono(
          g,
          forma.map(([a, b]) => [(a - 0.55) * largo, b * h]),
        );
        g.fillStyle = c[2];
        g.fill();
      });
  },

  // Cacos compridos, em pé como as letras da logo
  estilhacos(g, w, h, c, s) {
    const r = sorte(29 + s * 101),
      nx = 18,
      ny = 6,
      p = w / nx,
      q = h / (ny - 0.6),
      V = [];
    for (let j = 0; j <= ny; j++) {
      V[j] = [];
      for (let i = 0; i < nx; i++) V[j][i] = [(r() - 0.5) * p * 0.85, (r() - 0.5) * q * 0.8];
    }
    const pt = (i, j) => {
      const v = V[j][((i % nx) + nx) % nx];
      return [(i + (j % 2) / 2) * p + v[0], (j - 0.3) * q + v[1]];
    };
    enche(g, w, h, c[0]);
    g.lineJoin = "round";
    const caco = (pontos) => {
      const n = r(),
        cor = n < 0.34 ? c[0] : n < 0.66 ? c[1] : n < 0.92 ? c[2] : c[3],
        tom = mistura(cor, r() < 0.5 ? "#000000" : "#ffffff", r() * 0.2);
      for (const d of [-w, 0, w]) {
        poligono(
          g,
          pontos.map(([x, y]) => [x + d, y]),
        );
        g.fillStyle = tom;
        g.fill();
        g.strokeStyle = c[0];
        g.lineWidth = w * 0.0022;
        g.stroke();
      }
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
        if (j % 2) {
          caco([a, b, e]);
          caco([a, e, d]);
        } else {
          caco([a, b, d]);
          caco([b, e, d]);
        }
      }
  },

  // Manchas de camuflado
  camuflado(g, w, h, c, s) {
    const ruido = ruidoDe(sorte(41 + s * 101)),
      cor = c.slice(0, 4).map(hex),
      mancha = (dx, dy, n) => (x, y) => {
        const a = ruido(x + dx, y + dy, 11),
          b = ruido(x + dx + 0.4, y + dy + 3, 11);
        return ruido(x + dx + a * 0.07, y + dy + b * 0.16, n) * 0.72 + ruido(x + dx + b * 0.04, y + dy + a * 0.08, n * 2) * 0.28;
      };
    pintaCampos(g, w, h, [mancha(0, 0, 11), mancha(0.31, 6, 12), mancha(0.67, 11, 14)], (z) =>
      z[2] > 0.625 ? cor[3] : z[1] > 0.55 ? cor[2] : z[0] > 0.47 ? cor[1] : cor[0],
    );
  },

  // Bandeira de xadrez ao vento
  xadrez(g, w, h, c) {
    const nx = 20,
      p = w / nx,
      passo = Math.max(1, Math.round(w / 1024)),
      claras = [c[0], mistura(c[0], c[2], 0.75)],
      escuras = [c[1], mistura(c[1], c[2], 0.4)];
    for (let x = 0; x < w; x += passo) {
      const t = (x / w) * T,
        sobe = p * (1.15 * Math.sin(t * 2 + 0.6) + 0.5 * Math.sin(t * 3 + 2)),
        sombra = limita(0.5 - 0.62 * Math.cos(t * 2 + 0.6) - 0.2 * Math.cos(t * 3 + 2)),
        cores = [mistura(...claras, sombra), mistura(...escuras, sombra)],
        coluna = Math.floor(x / p);
      for (let j = -3; j * p < h + 3 * p; j++) {
        g.fillStyle = cores[(((coluna + j) % 2) + 2) % 2];
        g.fillRect(x, j * p + sobe, passo + 0.5, p + 0.5);
      }
    }
  },

  // Pontos de banda desenhada, a crescer de cima para baixo
  meiotom(g, w, h, c) {
    degrade(g, w, h, c[0], c[1], 0.1, 1);
    const nx = 52,
      p = w / nx;
    g.fillStyle = c[2];
    for (let j = 0; (j * p) / 2 < h + p; j++)
      for (let i = 0; i <= nx; i++) {
        const x = (i + (j % 2) / 2) * p,
          y = (j * p) / 2,
          t = (x / w) * T,
          onda = 0.13 * Math.sin(t * 2 + 1) + 0.07 * Math.sin(t * 5),
          r = p * 0.56 * Math.sqrt(limita((y / h - 0.22 + onda) / 0.86));
        if (r < 0.6) continue;
        g.beginPath();
        g.arc(x, y, r, 0, T);
        g.fill();
      }
  },

  // Curvas de nível, como num mapa de montanha
  relevo(g, w, h, c, s) {
    const ruido = ruidoDe(sorte(53 + s * 101)),
      N = 19,
      [fundo, alto, linha] = c.map(hex),
      u = w / 2048,
      q = [0, 0, 0];
    const campo = (x, y) => {
      const a = ruido(x + 0.2, y + 2, 6);
      return ruido(x + a * 0.06, y + a * 0.12, 5) * 0.7 + ruido(x, y + 7, 10) * 0.24 + ruido(x, y + 13, 21) * 0.06;
    };
    pintaCampos(g, w, h, [campo], (z, d) => {
      const v = z[0] * N,
        n = Math.round(v),
        esp = (n % 4 ? 2.6 : 6.4) * u,
        // Distância à linha mais próxima, em pontos
        t = limita(esp / 2 - Math.abs(v - n) / Math.max(1e-5, d * N) + 0.5),
        m = limita((Math.floor(v) / N - 0.2) * 1.5);
      for (let i = 0; i < 3; i++) {
        const base = fundo[i] + (alto[i] - fundo[i]) * m;
        q[i] = base + (linha[i] - base) * t;
      }
      return q;
    });
  },

  // Escamas de sardinha
  escamas(g, w, h, c, s) {
    enche(g, w, h, c[0]);
    const r = sorte(61 + s * 101),
      nx = 15,
      p = w / nx,
      alto = p * 1.28,
      linhas = Math.ceil(h / (alto * 0.52)) + 2;
    g.lineWidth = w * 0.004;
    for (let j = linhas; j >= -1; j--) {
      const y = j * alto * 0.52,
        tons = Array.from({ length: nx }, r);
      for (let i = 0; i <= nx; i++) {
        const x = (i + (j & 1) / 2) * p,
          tom = tons[i % nx];
        g.save();
        g.translate(x, y);
        g.beginPath();
        g.ellipse(0, 0, p * 0.52, alto * 0.62, 0, 0, T);
        const d = g.createLinearGradient(0, -alto * 0.1, 0, alto * 0.62);
        d.addColorStop(0, mistura(c[1], c[2], 0.35 + tom * 0.4));
        d.addColorStop(1, mistura(c[2], c[1], tom * 0.45));
        g.fillStyle = d;
        g.fill();
        g.strokeStyle = c[0];
        g.stroke();
        g.clip();
        // Fio de luz junto à borda
        g.strokeStyle = c[3];
        g.globalAlpha = 0.35 + tom * 0.6;
        g.beginPath();
        g.ellipse(0, 0, p * 0.42, alto * 0.52, 0, 0.35, 2.4);
        g.stroke();
        g.restore();
      }
    }
  },

  // Faixas largas a ondular, como nos anos 70
  ondas(g, w, h, c) {
    enche(g, w, h, c[0]);
    const faixa = h * 0.062;
    for (const [y, a, f, fase] of [
      [0.02, 0.1, 2, 0.4],
      [0.4, 0.12, 2, 2.6],
      [0.78, 0.1, 2, 5],
    ])
      for (let k = 0; k < 4; k++) {
        const linha = (x) => h * (y + a * Math.sin((x / w) * T * f + fase) + 0.025 * Math.sin((x / w) * T * 5 + fase)) + k * faixa;
        g.beginPath();
        for (let x = 0; x <= w; x += 4) g.lineTo(x, linha(x));
        for (let x = w; x >= 0; x -= 4) g.lineTo(x, linha(x) + faixa + 1);
        g.closePath();
        g.fillStyle = c[k + 1];
        g.fill();
      }
  },

  // As letras KR repetidas
  monograma(g, w, h, c, s) {
    enche(g, w, h, c[0]);
    const r = sorte(71 + s * 101),
      kr = new Path2D(KR),
      nx = 18,
      p = w / nx,
      alto = p * 1.24;
    for (let j = -1; j * alto < h + alto; j++) {
      const vivas = Array.from({ length: nx }, r);
      for (let i = 0; i <= nx; i++) {
        g.save();
        g.translate((i + (j & 1) / 2) * p, j * alto + alto * 0.1);
        g.scale((p * 0.72) / 236, (alto * 0.8) / 820);
        g.fillStyle = vivas[i % nx] < 0.16 ? c[2] : c[1];
        g.fill(kr, "evenodd");
        g.restore();
      }
    }
  },
};
