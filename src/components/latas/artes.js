// Os desenhos das seis latas de origem. g: canvas. c: cores. s: semente, para sair outra variação.
import { emVolta, hex, mistura, ruidoDe, sorte } from "./tinta";

const T = Math.PI * 2;

export const ARTE = {
  // Alumínio à vista, com barras altas como as hastes da logo
  original(g, w, h, c, s) {
    g.fillStyle = c[0];
    g.fillRect(0, 0, w, h);
    const r = sorte(4 + s * 101);
    let x = 0;
    while (x < w) {
      const l = (0.004 + r() * 0.03) * w;
      g.fillStyle = r() < 0.5 ? c[1] : c[2];
      g.globalAlpha = 0.25 + r() * 0.5;
      const a = r() * h * 0.5;
      g.fillRect(x, r() < 0.5 ? 0 : a, l * 0.6, h - a);
      x += l;
    }
    g.globalAlpha = 1;
  },

  // Calçada portuguesa: ondas de pedra, cada pedra cortada à mão
  calcada(g, w, h, c, s) {
    g.fillStyle = c[2];
    g.fillRect(0, 0, w, h);
    const r = sorte(11 + s * 101),
      nx = 128,
      p = w / nx,
      ny = Math.ceil(h / p) + 1,
      V = [];
    for (let j = 0; j <= ny; j++) {
      V[j] = [];
      for (let i = 0; i < nx; i++) V[j][i] = [(r() - 0.5) * p * 0.42, (r() - 0.5) * p * 0.42];
    }
    const pt = (i, j) => {
      const v = V[j][i % nx];
      return [i * p + v[0], j * p + v[1]];
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) / nx,
          y = ((j + 0.5) * p) / h;
        const onda = y * 5.2 + 0.62 * Math.sin(x * T * 4) * (0.75 + 0.25 * Math.sin(y * 9));
        const escura = ((onda % 1) + 1) % 1 < 0.5;
        const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)],
          m = [q.reduce((s, a) => s + a[0], 0) / 4, q.reduce((s, a) => s + a[1], 0) / 4];
        g.fillStyle = mistura(escura ? c[1] : c[0], escura ? "#000000" : c[3], r() * 0.28);
        g.beginPath();
        q.forEach((a, k) => {
          const X = m[0] + (a[0] - m[0]) * 0.88,
            Y = m[1] + (a[1] - m[1]) * 0.88;
          if (k) g.lineTo(X, Y);
          else g.moveTo(X, Y);
        });
        g.fill();
      }
  },

  // Mar em camadas, com uma rodela de limão a fazer de sol
  mare(g, w, h, c, s) {
    const ceu = g.createLinearGradient(0, 0, 0, h * 0.6);
    ceu.addColorStop(0, c[0]);
    ceu.addColorStop(1, c[1]);
    g.fillStyle = ceu;
    g.fillRect(0, 0, w, h);
    for (const [x, y, R] of [
      [0.2, 0.25, 0.115],
      [0.78, 0.2, 0.085],
    ])
      emVolta(g, w, x * w, R * w * 1.2, () => {
        g.translate(0, y * h);
        const q = R * w;
        g.fillStyle = c[5];
        g.beginPath();
        g.arc(0, 0, q, 0, T);
        g.fill();
        g.fillStyle = c[6];
        g.beginPath();
        g.arc(0, 0, q * 0.9, 0, T);
        g.fill();
        g.fillStyle = c[5];
        for (let i = 0; i < 10; i++) {
          g.save();
          g.rotate((i / 10) * T + 0.15);
          g.beginPath();
          g.moveTo(q * 0.09, 0);
          g.lineTo(q * 0.74, -q * 0.21);
          g.quadraticCurveTo(q * 0.87, 0, q * 0.74, q * 0.21);
          g.closePath();
          g.lineJoin = "round";
          g.fill();
          g.restore();
        }
      });
    const r = sorte(8 + s * 101),
      n = 9;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1),
        y0 = h * (0.3 + t * 0.62),
        A = h * (0.035 + t * 0.05),
        f = Math.round(9 - t * 5),
        fase = r() * T;
      // Crista inclinada: a onda sobe devagar e cai depressa
      const crista = (x) => {
        const a = (x / w) * T * f + fase,
          b = a + 0.75 * Math.sin(a);
        return y0 - A * (Math.pow(0.5 + 0.5 * Math.sin(b), 1.7) * 1.9 - 0.6) - A * 0.35 * Math.sin((x / w) * T * 2 + k);
      };
      const linha = (d) => {
        g.beginPath();
        for (let x = 0; x <= w; x += 4) {
          if (x) g.lineTo(x, crista(x) + d);
          else g.moveTo(x, crista(x) + d);
        }
      };
      linha(0);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fillStyle = mistura(c[2], c[3], t);
      g.fill();
      g.save();
      g.clip();
      g.lineCap = "round";
      for (let i = 1; i < 9; i++) {
        g.strokeStyle = mistura(mistura(c[2], c[3], t), i % 2 ? c[4] : c[0], 0.75 - i * 0.075);
        g.lineWidth = ((7 - i * 0.6) * (0.6 + t * 0.7) * w) / 2048;
        linha(i * A * 0.34 + i * i * 0.6);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = c[4];
      g.lineWidth = ((7 + t * 9) * w) / 2048;
      linha(0);
      g.stroke();
      g.fillStyle = c[4];
      for (let i = 0; i < 120; i++) {
        const x = r() * w,
          d = crista(x),
          alto = (y0 - d) / A;
        if (alto > 0.7) {
          g.beginPath();
          g.arc(x + r() * 30, d - 8 - r() * A * 0.7, ((2 + r() * (4 + t * 6)) * w) / 2048, 0, T);
          g.fill();
        }
      }
    }
  },

  // Lava em faixas
  brasa(g, w, h, c, s) {
    const ruido = ruidoDe(sorte(21 + s * 101));
    const fw = 512,
      fh = Math.round((fw * h) / w),
      F = new Float32Array((fw + 1) * (fh + 1));
    for (let j = 0; j <= fh; j++)
      for (let i = 0; i <= fw; i++) {
        const x = (i % fw) / fw,
          y = j / fw + 1,
          a = ruido(x, y, 5) + 0.5 * ruido(x, y, 11),
          b = ruido(x + 0.37, y + 3, 6);
        F[j * (fw + 1) + i] =
          ruido(x + a * 0.16, y + b * 0.5, 7) * 0.75 + ruido(x + b * 0.1, y + a * 0.2, 14) * 0.25 + (j / fh) * 0.55;
      }
    const im = g.createImageData(w, h),
      cor = c.slice(0, 5).map(hex),
      N = 11;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const X = (x / w) * fw,
          Y = (y / h) * fh,
          i = X | 0,
          j = Y | 0,
          a = X - i,
          b = Y - j,
          o = j * (fw + 1) + i;
        const z = ((F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + fw + 1] * (1 - a) + F[o + fw + 2] * a) * b) * N,
          k = Math.floor(z),
          d = z - k,
          m = d < 0.16 ? 0 : 1 + ((((k * 3) % 4) + 4) % 4),
          q = cor[m],
          e = (y * w + x) * 4;
        im.data[e] = q[0];
        im.data[e + 1] = q[1];
        im.data[e + 2] = q[2];
        im.data[e + 3] = 255;
      }
    g.putImageData(im, 0, 0);
  },

  // Azulejos pintados à mão, com mirtilos nos medalhões
  azulejo(g, w, h, c, s) {
    const r = sorte(5 + s * 101),
      nx = 10,
      p = w / nx,
      ny = Math.ceil(h / p);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        g.save();
        g.translate((i + 0.5) * p, (j + 0.5) * p);
        g.scale(p / 200, p / 200);
        g.fillStyle = mistura(c[0], c[1], r() * 0.5);
        g.fillRect(-100, -100, 200, 200);
        const azul = () => mistura(c[2], c[3], r() * 0.7),
          par = (i + j) % 2 === 0;
        for (let q = 0; q < 4; q++) {
          g.save();
          g.rotate((q * Math.PI) / 2);
          g.lineCap = "round";
          g.fillStyle = azul();
          g.beginPath();
          g.arc(-100, -100, 74, 0, Math.PI / 2);
          g.lineTo(-100, -100);
          g.fill();
          g.fillStyle = c[0];
          g.beginPath();
          g.arc(-100, -100, 56, 0, Math.PI / 2);
          g.lineTo(-100, -100);
          g.fill();
          g.fillStyle = c[4];
          g.beginPath();
          g.arc(-100, -100, 34, 0, Math.PI / 2);
          g.lineTo(-100, -100);
          g.fill();
          g.strokeStyle = azul();
          g.lineWidth = 5;
          for (let k = 1; k < 6; k++) {
            const a = ((k / 6) * Math.PI) / 2;
            g.beginPath();
            g.moveTo(-100 + Math.cos(a) * 80, -100 + Math.sin(a) * 80);
            g.lineTo(-100 + Math.cos(a) * 92, -100 + Math.sin(a) * 92);
            g.stroke();
          }
          if (par) {
            g.fillStyle = azul();
            g.beginPath();
            g.moveTo(0, -18);
            g.bezierCurveTo(44, -44, 26, -82, 0, -98);
            g.bezierCurveTo(-26, -82, -44, -44, 0, -18);
            g.fill();
            g.strokeStyle = c[0];
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(0, -32);
            g.lineTo(0, -80);
            g.stroke();
          } else {
            g.strokeStyle = azul();
            g.lineWidth = 8;
            g.beginPath();
            g.moveTo(-6, -52);
            g.bezierCurveTo(-40, -60, -34, -96, -8, -88);
            g.stroke();
            g.beginPath();
            g.moveTo(6, -52);
            g.bezierCurveTo(40, -60, 34, -96, 8, -88);
            g.stroke();
          }
          g.restore();
        }
        if (par) {
          g.fillStyle = c[4];
          g.beginPath();
          g.arc(0, 0, 13, 0, T);
          g.fill();
        } else {
          for (const [x, y] of [
            [-19, 14],
            [19, 14],
            [0, -18],
          ]) {
            g.fillStyle = c[3];
            g.beginPath();
            g.arc(x, y, 23, 0, T);
            g.fill();
            g.strokeStyle = c[0];
            g.lineWidth = 3;
            g.stroke();
            g.fillStyle = c[5];
            g.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * T,
                q = k % 2 ? 4 : 11;
              g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
            }
            g.fill();
          }
        }
        g.strokeStyle = c[5];
        g.globalAlpha = 0.55;
        g.lineWidth = 3;
        g.strokeRect(-100, -100, 200, 200);
        g.restore();
      }
  },

  // Figueira à noite: folhas, figos abertos e lua
  figueira(g, w, h, c, s) {
    const ceu = g.createLinearGradient(0, 0, 0, h);
    ceu.addColorStop(0, c[0]);
    ceu.addColorStop(1, c[1]);
    g.fillStyle = ceu;
    g.fillRect(0, 0, w, h);
    const r = sorte(33 + s * 101),
      u = w / 2048;
    for (let i = 0; i < 150; i++) {
      g.fillStyle = c[7];
      g.globalAlpha = 0.3 + r() * 0.6;
      g.beginPath();
      g.arc(r() * w, r() * h, (1 + r() * 2.6) * u, 0, T);
      g.fill();
    }
    g.globalAlpha = 1;
    emVolta(g, w, 0.77 * w, 300, () => {
      g.fillStyle = c[7];
      g.beginPath();
      g.arc(0, h * 0.22, 150 * u, 0, T);
      g.fill();
      g.fillStyle = mistura(c[7], c[6], 0.3);
      for (const [x, y, q] of [
        [-50, -30, 34],
        [40, 40, 24],
        [20, -70, 16],
        [-30, 60, 14],
      ]) {
        g.beginPath();
        g.arc(x * u, h * 0.22 + y * u, q * u, 0, T);
        g.fill();
      }
    });
    const lobos = [
      [-2.35, 0.6],
      [-1.95, 0.42],
      [-1.3, 0.92],
      [-0.86, 0.46],
      [0, 1.12],
      [0.86, 0.46],
      [1.3, 0.92],
      [1.95, 0.42],
      [2.35, 0.6],
    ];
    const folha = (e, cor, nervo) => {
      const P = lobos.map(([a, q]) => [Math.sin(a) * q * e, -Math.cos(a) * q * e]);
      g.beginPath();
      g.moveTo(0, e * 0.22);
      P.forEach((p, k) => {
        const o = k ? P[k - 1] : [0, e * 0.22],
          ponta = k % 2 === 0,
          n = Math.hypot(p[0], p[1]),
          t = [-p[1] / n, p[0] / n],
          b = e * 0.24;
        if (ponta) g.bezierCurveTo(o[0] * 1.05, o[1] * 1.05, p[0] - t[0] * b, p[1] - t[1] * b, p[0], p[1]);
        else
          g.bezierCurveTo(
            o[0] + (-o[1] / Math.hypot(...o)) * b,
            o[1] + (o[0] / Math.hypot(...o)) * b,
            p[0] * 1.05,
            p[1] * 1.05,
            p[0],
            p[1],
          );
      });
      const f = P.at(-1),
        n = Math.hypot(...f);
      g.bezierCurveTo(f[0] - (f[1] / n) * e * 0.24, f[1] + (f[0] / n) * e * 0.24, 0, e * 0.22, 0, e * 0.22);
      g.fillStyle = cor;
      g.fill();
      g.strokeStyle = nervo;
      g.lineCap = "round";
      for (const k of [0, 2, 4, 6, 8]) {
        const p = P[k];
        g.lineWidth = e * 0.022;
        g.beginPath();
        g.moveTo(0, e * 0.2);
        g.quadraticCurveTo(p[0] * 0.3, p[1] * 0.35, p[0] * 0.86, p[1] * 0.86);
        g.stroke();
        g.lineWidth = e * 0.01;
        for (const q of [0.45, 0.6, 0.73])
          for (const l of [-1, 1]) {
            const x = p[0] * q,
              y = p[1] * q,
              m = Math.atan2(p[1], p[0]) + l * 0.75;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(m) * e * 0.15, y + Math.sin(m) * e * 0.15);
            g.stroke();
          }
      }
      g.lineWidth = e * 0.045;
      g.beginPath();
      g.moveTo(0, e * 0.2);
      g.quadraticCurveTo(e * 0.04, e * 0.45, -e * 0.06, e * 0.62);
      g.stroke();
    };
    const figo = (e) => {
      g.lineWidth = e * 0.07;
      g.strokeStyle = c[0];
      const forma = (k) => {
        g.beginPath();
        g.moveTo(0, -e * 1.25 * k);
        g.bezierCurveTo(e * 0.22 * k, -e * 0.8 * k, e * k, -e * 0.45 * k, e * 0.95 * k, e * 0.25 * k);
        g.bezierCurveTo(e * 0.85 * k, e * 1.05 * k, -e * 0.85 * k, e * 1.05 * k, -e * 0.95 * k, e * 0.25 * k);
        g.bezierCurveTo(-e * k, -e * 0.45 * k, -e * 0.22 * k, -e * 0.8 * k, 0, -e * 1.25 * k);
      };
      forma(1);
      g.fillStyle = c[4];
      g.fill();
      g.stroke();
      forma(0.87);
      g.fillStyle = c[7];
      g.fill();
      forma(0.72);
      g.fillStyle = c[5];
      g.fill();
      for (let i = 0; i < 90; i++) {
        const a = r() * T,
          q = Math.sqrt(r()) * 0.6 * e;
        if (q < e * 0.17) continue;
        const x = Math.cos(a) * q,
          y = Math.sin(a) * q * 1.05 + e * 0.12;
        g.fillStyle = i % 3 ? c[7] : c[4];
        g.beginPath();
        g.ellipse(x, y, e * 0.036, e * 0.017, a, 0, T);
        g.fill();
      }
      g.fillStyle = mistura(c[5], c[0], 0.55);
      g.beginPath();
      g.ellipse(0, e * 0.12, e * 0.1, e * 0.2, 0, 0, T);
      g.fill();
    };
    const F = [];
    for (let i = 0; i < 46; i++) {
      const t = i / 45,
        y = i % 2 ? 1.02 - Math.pow(r(), 1.5) * 0.62 : r() * 1.04;
      F.push([r(), y, (r() - 0.5) * 3.4, 120 + r() * 95 + t * 45, t]);
    }
    F.forEach(([x, y, a, e, t]) => {
      if (y < 0.4 && Math.abs(x - 0.77) < 0.13) return;
      const cor = mistura(c[2], c[3], Math.min(1, t * 0.8 + r() * 0.3));
      emVolta(g, w, x * w, 400, () => {
        g.translate(0, y * h);
        g.rotate(a);
        folha(e * u, cor, mistura(cor, c[6], 0.45));
      });
    });
    for (const [x, y, a, e] of [
      [0.1, 0.34, -0.3, 92],
      [0.24, 0.8, 0.35, 104],
      [0.69, 0.74, -0.25, 108],
      [0.9, 0.52, 0.3, 96],
      [0.98, 0.9, -0.1, 80],
    ])
      emVolta(g, w, x * w, 260, () => {
        g.translate(0, y * h);
        g.rotate(a);
        figo(e * u);
      });
  },
};
