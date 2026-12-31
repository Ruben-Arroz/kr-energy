// Rótulos das latas KR, desenhados por código. A arte repete-se na horizontal para dar a volta à lata.
import { KR, ENERGY } from "./logo-plana";
import { FORMATOS } from "./medidas";
import { VOLTA } from "./simbolo-volta";

export const W = 2048,
  H = 1456;
const T = Math.PI * 2;

// Números aleatórios com semente: o rótulo sai sempre igual
const sorte = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mistura = (a, b, t) => {
  const x = hex(a),
    y = hex(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
// Desenha também dos dois lados, para não haver costura
const emVolta = (g, w, x, r, f) => {
  for (const d of [-w, 0, w])
    if (x + d > -r && x + d < w + r) {
      g.save();
      g.translate(x + d, 0);
      f();
      g.restore();
    }
};

const ARTE = {
  // Alumínio à vista, com barras altas como as hastes da logo
  original(g, w, h, c) {
    g.fillStyle = c[0];
    g.fillRect(0, 0, w, h);
    const r = sorte(4);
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
  calcada(g, w, h, c) {
    g.fillStyle = c[2];
    g.fillRect(0, 0, w, h);
    const r = sorte(11),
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
    // Ginjas pousadas na calçada
    for (const [x, y, e] of [
      [0.13, 0.2, 1],
      [0.3, 0.78, 0.8],
      [0.72, 0.17, 0.85],
      [0.88, 0.72, 1.05],
      [0.02, 0.62, 0.7],
    ])
      emVolta(g, w, x * w, 200, () => {
        g.translate(0, y * h);
        g.scale((e * w) / 2048, (e * w) / 2048);
        g.lineCap = "round";
        g.strokeStyle = c[1];
        g.lineWidth = 20;
        const pe = () => {
          g.beginPath();
          g.moveTo(-52, 40);
          g.quadraticCurveTo(-30, -60, 40, -118);
          g.quadraticCurveTo(50, -40, 62, 30);
          g.stroke();
        };
        pe();
        g.strokeStyle = c[5];
        g.lineWidth = 9;
        pe();
        g.fillStyle = c[5];
        g.strokeStyle = c[1];
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(40, -118);
        g.quadraticCurveTo(100, -180, 168, -128);
        g.quadraticCurveTo(110, -84, 40, -118);
        g.fill();
        g.stroke();
        for (const [a, b] of [
          [-52, 72],
          [64, 62],
        ]) {
          g.fillStyle = c[4];
          g.lineWidth = 9;
          g.beginPath();
          g.arc(a, b, 56, 0, T);
          g.fill();
          g.stroke();
          g.strokeStyle = c[0];
          g.lineWidth = 9;
          g.beginPath();
          g.arc(a, b, 36, 3.4, 4.5);
          g.stroke();
          g.strokeStyle = c[1];
        }
      });
  },

  // Mar em camadas, com uma rodela de limão a fazer de sol
  mare(g, w, h, c) {
    const s = g.createLinearGradient(0, 0, 0, h * 0.6);
    s.addColorStop(0, c[0]);
    s.addColorStop(1, c[1]);
    g.fillStyle = s;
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
    const r = sorte(8),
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

  // Lava em faixas, com malaguetas
  brasa(g, w, h, c) {
    const r = sorte(21),
      P = Array.from({ length: 4096 }, r),
      v = (x, y, nx) => P[((((x % nx) + nx) % nx) * 73 + y * 179 + nx * 31) & 4095];
    const ruido = (x, y, nx) => {
      x *= nx;
      y *= nx * 0.45;
      const i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j,
        s = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b);
      return (
        (v(i, j, nx) * (1 - s) + v(i + 1, j, nx) * s) * (1 - t) +
        (v(i, j + 1, nx) * (1 - s) + v(i + 1, j + 1, nx) * s) * t
      );
    };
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
    for (const [x, y, a, e] of [
      [0.12, 0.3, 0.5, 1.15],
      [0.31, 0.72, -0.5, 1],
      [0.7, 0.66, 0.7, 1.1],
      [0.87, 0.25, -0.4, 1.2],
      [0.98, 0.8, 0.2, 0.9],
    ])
      emVolta(g, w, x * w, 320, () => {
        g.translate(0, y * h);
        g.rotate(a);
        g.scale((e * w) / 2048, (e * w) / 2048);
        g.lineJoin = "round";
        g.strokeStyle = c[0];
        g.lineWidth = 16;
        g.beginPath();
        g.moveTo(-44, -110);
        g.bezierCurveTo(-70, 10, -20, 130, 96, 196);
        g.bezierCurveTo(60, 90, 62, 0, 44, -110);
        g.closePath();
        g.stroke();
        g.fillStyle = c[5];
        g.fill();
        g.strokeStyle = c[4];
        g.lineWidth = 11;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(-22, -70);
        g.bezierCurveTo(-34, 10, -8, 70, 26, 112);
        g.stroke();
        g.strokeStyle = c[0];
        g.lineWidth = 16;
        g.fillStyle = c[6];
        g.beginPath();
        g.moveTo(-54, -100);
        g.quadraticCurveTo(-40, -146, -8, -146);
        g.quadraticCurveTo(0, -190, 34, -206);
        g.lineTo(46, -190);
        g.quadraticCurveTo(22, -170, 18, -144);
        g.quadraticCurveTo(50, -140, 56, -98);
        g.quadraticCurveTo(0, -126, -54, -100);
        g.closePath();
        g.stroke();
        g.fill();
      });
  },

  // Azulejos pintados à mão, com mirtilos nos medalhões
  azulejo(g, w, h, c) {
    const r = sorte(5),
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
  figueira(g, w, h, c) {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, c[0]);
    s.addColorStop(1, c[1]);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const r = sorte(33),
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

// Famílias de letra usadas nos rótulos. O site indica as suas, já carregadas.
const LETRA = { titulo: "Anybody", texto: "'Hanken Grotesk'" };
export const usaLetras = (l) => Object.assign(LETRA, l);

const tela = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// Dados do rótulo. São de exemplo: a bebida ainda não existe.
const FICHA = {
  original: { kj: 197, kcal: 46, hc: 11, fruta: "", corante: "corante (caramelo)", codigo: "200000000001" },
  calcada: {
    kj: 201,
    kcal: 47,
    hc: 11.2,
    fruta: "sumo de ginja a partir de concentrado (5%), ",
    corante: "concentrado de cenoura-roxa",
    codigo: "200000000002",
  },
  mare: {
    kj: 176,
    kcal: 41,
    hc: 9.8,
    fruta: "sumo de limão a partir de concentrado (4%), flor de sal (0,1%), ",
    corante: "corante (carotenos)",
    codigo: "200000000003",
  },
  brasa: {
    kj: 205,
    kcal: 48,
    hc: 11.4,
    fruta: "polpa de manga (5%), extrato de malagueta, ",
    corante: "corante (carotenos)",
    codigo: "200000000004",
  },
  azulejo: {
    kj: 197,
    kcal: 46,
    hc: 11,
    fruta: "sumo de mirtilo a partir de concentrado (5%), ",
    corante: "concentrado de cenoura-roxa",
    codigo: "200000000005",
  },
  figueira: {
    kj: 205,
    kcal: 48,
    hc: 11.3,
    fruta: "polpa de figo (3%), sumo de amora a partir de concentrado (2%), ",
    corante: "concentrado de cenoura-roxa",
    codigo: "200000000006",
  },
};
const pt = (n, d = 0) => n.toFixed(d).replace(".", ",");

// Texto em várias linhas. Um ~ é um espaço onde a linha não pode partir. Devolve a altura onde acabou.
function paragrafo(g, t, x, y, larg, alt) {
  let l = "";
  for (const p of t.split(" ").map((q) => q.replaceAll("~", " "))) {
    const n = l ? l + " " + p : p;
    if (g.measureText(n).width > larg && l) {
      g.fillText(l, x, y);
      y += alt;
      l = p;
    } else l = n;
  }
  g.fillText(l, x, y);
  return y + alt;
}

// Código de barras EAN-13, com os primeiros dígitos reservados a uso interno: nunca coincide com um produto à venda
function barras(g, d12, x, y, w, h) {
  const n = [...d12].map(Number),
    d = [...n, (10 - (n.reduce((s, v, k) => s + v * (k % 2 ? 3 : 1), 0) % 10)) % 10];
  const L = [
      "0001101",
      "0011001",
      "0010011",
      "0111101",
      "0100011",
      "0110001",
      "0101111",
      "0111011",
      "0110111",
      "0001011",
    ],
    R = L.map((v) => v.replace(/./g, (b) => 1 - b)),
    G = R.map((v) => [...v].reverse().join(""));
  const par = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][
    d[0]
  ];
  const b =
      "101" +
      [...par].map((q, k) => (q === "L" ? L : G)[d[k + 1]]).join("") +
      "01010" +
      d
        .slice(7)
        .map((v) => R[v])
        .join("") +
      "101",
    m = w / 113;
  g.fillStyle = "#fff";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#000";
  [...b].forEach((v, k) => {
    if (v === "1")
      g.fillRect(x + (11 + k) * m, y + 12, m + 0.15, h - (k < 3 || k > 91 || (k > 44 && k < 50) ? 28 : 42));
  });
  g.font = "500 25px " + LETRA.texto;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillText(d[0], x + 5 * m, y + h - 9);
  d.slice(1).forEach((v, k) => g.fillText(v, x + (k < 6 ? 17.5 + k * 7 : 64.5 + (k - 6) * 7) * m, y + h - 9));
  g.textAlign = "left";
}

// Costas da lata: tudo o que a lei e o hábito põem num rótulo. Um centímetro são perto de 100 pontos.
// O código de barras e o lugar do símbolo Volta seguem as Especificações Técnicas SDR (v2.0):
// código na vertical, preto sobre branco, longe das bordas, e símbolo de 10 mm alinhado com ele.
function costas(g, l, kr, en, volta) {
  const f = FICHA[l.arte],
    { ml } = FORMATOS[l.formato],
    papel = l.contorno || l.logo,
    cor = l.contorno ? l.logo : l.cores[1],
    P = 372,
    x = -P + 34,
    w = 2 * P - 68,
    vezes = ml / 100,
    corpo = LETRA.texto;
  g.fillStyle = papel;
  g.beginPath();
  g.roundRect(-P, 92, 2 * P, 1262, 26);
  g.fill();
  g.fillStyle = g.strokeStyle = cor;
  g.textBaseline = "alphabetic";
  g.lineCap = "round";
  g.lineJoin = "round";
  const fio = (y, e = 3) => g.fillRect(x, y, w, e);
  g.save();
  g.translate(x + 34, 124);
  g.scale(0.28, 0.152);
  g.fill(kr, "evenodd");
  g.translate(0, 860);
  g.fill(en, "evenodd");
  g.restore();
  let k = 66;
  do g.font = "800 " + k-- + "px " + LETRA.titulo;
  while (g.measureText(l.nome).width > w - 96);
  g.fillText(l.nome, x + 92, 188);
  g.font = "600 30px " + corpo;
  g.fillText(l.sabor, x + 94, 230);
  let y = 304;
  g.font = "500 26px " + corpo;
  if (l.texto) {
    // Há lugar para três linhas: uma frase maior fica em letra mais pequena
    let t = 26;
    while (t > 18 && g.measureText(l.texto).width > w * 2.7) g.font = "500 " + --t + "px " + corpo;
    y = paragrafo(g, l.texto, x, y, w, t + 6);
  }
  fio(y - 16);
  y += 20;
  g.font = "700 26px " + corpo;
  g.fillText("Bebida energética gaseificada com taurina e cafeína", x, y, w);
  y += 32;
  g.font = "500 24px " + corpo;
  y = paragrafo(
    g,
    "Ingredientes: água, açúcar, " +
      f.fruta +
      "dióxido de carbono, acidificante (ácido cítrico), taurina (0,4%), regulador de acidez (citratos de sódio), aromas, cafeína (0,032%), " +
      f.corante +
      ", vitaminas (niacina, B6, B12).",
    x,
    y,
    w,
    29,
  );
  y += 12;
  g.fillRect(x, y - 16, w, 34);
  g.fillStyle = papel;
  g.font = "700 22px " + corpo;
  g.fillText("Valor nutricional", x + 10, y + 9);
  g.textAlign = "right";
  g.fillText("100 ml", x + w - 188, y + 9);
  g.fillText(ml + " ml", x + w - 10, y + 9);
  g.fillStyle = cor;
  y += 46;
  for (const [n, a, b, forte] of [
    ["Energia", f.kj + " kJ / " + f.kcal + " kcal", Math.round(f.kj * vezes) + " / " + Math.round(f.kcal * vezes), 1],
    ["Lípidos", "0 g", "0 g", 1],
    ["Hidratos de carbono", pt(f.hc, 1) + " g", pt(f.hc * vezes) + " g", 1],
    ["dos quais açúcares", pt(f.hc, 1) + " g", pt(f.hc * vezes) + " g"],
    ["Proteínas", "0 g", "0 g", 1],
    ["Sal", "0,2 g", pt(0.2 * vezes, 1) + " g", 1],
    ["Niacina", "8 mg", pt(8 * vezes) + " mg", 1],
    ["Vitamina B6", "0,8 mg", pt(0.8 * vezes, 1) + " mg", 1],
    ["Vitamina B12", "2 µg", pt(2 * vezes) + " µg", 1],
  ]) {
    g.textAlign = "left";
    g.font = (forte ? "600" : "400") + " 23px " + corpo;
    g.fillText(n, x + (forte ? 10 : 28), y);
    g.textAlign = "right";
    g.fillText(a, x + w - 188, y);
    g.fillText(b, x + w - 10, y);
    g.globalAlpha = 0.4;
    fio(y + 7, 1.5);
    g.globalAlpha = 1;
    y += 32;
  }
  // Fundo do painel: código de barras e símbolo Volta à esquerda, avisos à direita
  const b = 1354 - 30 - 373,
    branco = 259 + 128;
  g.textAlign = "left";
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(x, b, branco, 373, 10);
  g.fill();
  g.save();
  g.translate(x, b + 373);
  g.rotate(-Math.PI / 2);
  barras(g, f.codigo, 0, 0, 373, 259);
  g.restore();
  g.save();
  g.translate(x + 259 + 18, b + 36);
  if (volta) {
    g.fillStyle = "#000";
    g.fill(new Path2D(VOLTA), "evenodd");
  } else {
    g.strokeStyle = g.fillStyle = "#6b6f6d";
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.roundRect(1, 1, 84, 98, 10);
    g.stroke();
    g.font = "600 17px " + corpo;
    g.textAlign = "center";
    ["Espaço", "símbolo", "Volta"].forEach((t, q) => g.fillText(t, 43, 35 + q * 22));
  }
  g.restore();
  g.setLineDash([]);
  g.fillStyle = cor;
  const d = x + branco + 24,
    dw = w - branco - 24;
  g.font = "800 58px " + LETRA.titulo;
  g.fillText(ml + " ml", d, b + 44, dw);
  g.font = "700 22px " + corpo;
  let z = paragrafo(g, "Teor elevado de cafeína. Não recomendado a crianças nem a grávidas ou lactantes (32~mg/100~ml).", d, b + 88, dw, 26);
  g.font = "500 20px " + corpo;
  z = paragrafo(g, "Consumir com moderação. Conservar em local fresco e seco.", d, z + 8, dw, 24);
  z = paragrafo(g, "Lote e validade: ver fundo da lata.", d, z + 4, dw, 24);
  g.font = "600 18px " + corpo;
  z = paragrafo(g, "Rótulo provisório, valores de exemplo", d, z + 4, dw, 21);
  return Math.max(y - 20 - b, z - 21 - (b + 373));
}

/** volta: desenha o símbolo Volta em vez do lugar reservado. Só no estúdio, que é privado. */
export function rotulo(l, w = W, { volta = false } = {}) {
  const h = Math.round((w * H) / W),
    c = tela(w, h),
    g = c.getContext("2d"),
    e = w / W;
  ARTE[l.arte](g, w, h, l.cores);
  g.setTransform(e, 0, 0, e, 0, 0);
  g.lineJoin = "round";
  const kr = new Path2D(KR),
    en = new Path2D(ENERGY),
    papel = l.contorno || l.logo,
    cor = l.contorno ? l.logo : l.cores[1],
    { ml } = FORMATOS[l.formato];
  // Frente
  g.save();
  g.translate(W / 2, 104);
  g.scale(1.62, 1.2);
  if (l.contorno) {
    g.strokeStyle = g.fillStyle = l.contorno;
    g.lineWidth = 44;
    g.stroke(kr);
    g.fill(kr, "nonzero");
    g.save();
    g.translate(0, 860);
    g.lineWidth = 40;
    g.stroke(en);
    g.fillRect(-118, -30, 236, 90);
    g.restore();
  }
  g.fillStyle = l.logo;
  g.fill(kr, "evenodd");
  g.translate(0, 860);
  g.fill(en, "evenodd");
  g.restore();
  // Sabor e volume por baixo da logo
  g.fillStyle = papel;
  g.beginPath();
  g.roundRect(W / 2 - 222, 1226, 444, 112, 20);
  g.fill();
  g.fillStyle = cor;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  let k = 46;
  do g.font = "800 " + k-- + "px " + LETRA.titulo;
  while (g.measureText(l.sabor).width > 400 && k > 12);
  g.fillText(l.sabor, W / 2, 1278);
  g.font = "600 27px " + LETRA.texto;
  g.fillText("Bebida energética, " + ml + " ml", W / 2, 1316);
  g.textAlign = "left";
  // Lados: nome de um, cafeína do outro
  for (const [x, n, s] of [
    [W * 0.25, l.nome, "Lata de " + ml + " ml, servir fresca"],
    [W * 0.75, Math.round(ml * 0.32) + " mg", "de cafeína por lata"],
  ]) {
    g.save();
    g.translate(x, H - 118);
    g.rotate(-Math.PI / 2);
    g.textBaseline = "middle";
    let t = 104;
    do g.font = "800 " + t-- + "px " + LETRA.titulo;
    while (g.measureText(n).width > H - 290);
    const a = g.measureText(n).width,
      letra = g.font;
    g.font = "600 42px " + LETRA.texto;
    const m = Math.max(a, g.measureText(s).width) + 76;
    g.fillStyle = papel;
    g.beginPath();
    g.roundRect(-38, -106, m, 212, 22);
    g.fill();
    g.fillStyle = cor;
    g.font = letra;
    g.fillText(n, 0, -26);
    g.font = "600 42px " + LETRA.texto;
    g.fillText(s, 2, 62);
    g.restore();
  }
  for (const x of [0, W]) {
    g.save();
    g.translate(x, 0);
    const sobra = costas(g, l, kr, en, volta);
    if (sobra > 8) console.warn("rótulo sem espaço:", l.id, Math.round(sobra));
    g.restore();
  }
  return c;
}
export function cenario(l, w = 1600) {
  const h = Math.round((w * H) / W),
    c = tela(w, h);
  ARTE[l.arte](c.getContext("2d"), w, h, l.fundo);
  return c;
}
