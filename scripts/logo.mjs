// Gera todos os ficheiros da logo a partir da geometria. Uso: npm run logo
// Ideia: letras muito altas impressas numa lata. O R é o K com o topo fechado.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORES = { preto: "#161717", branco: "#f4f5f3", aluminio: "#c9cdcb" };

// ---------- geometria ----------
const GRAU = Math.PI / 180;
const menos = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mais = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const norma = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = norma(a) || 1; return [a[0] / l, a[1] / l]; };

// Cilindro visto ligeiramente de cima: (posição no rótulo, altura) -> vista de frente
function cilindro({ raio, c }) {
  const f = (u, v) => { const th = u / raio; return [raio * Math.sin(th), v + c * Math.cos(th)]; };
  f.inv = (x) => raio * Math.asin(x / raio);
  return f;
}
// Sem curvatura, para texto comprido e tamanhos mínimos
function plano() {
  const f = (u, v) => [u, v];
  f.inv = (x) => x;
  return f;
}

const bezier = (p0, p1, p2, p3, t) => { const m = 1 - t; return [0, 1].map((k) => m ** 3 * p0[k] + 3 * m * m * t * p1[k] + 3 * m * t * t * p2[k] + t ** 3 * p3[k]); };

// Aproxima uma curva por Béziers cúbicas com tangentes exatas nas pontas (poucos pontos, fácil de editar)
function ajusta(C, a, b, tol = 0.12, nivel = 0) {
  const N = 40, P = Array.from({ length: N + 1 }, (_, i) => C(a + ((b - a) * i) / N)), p0 = P[0], p3 = P[N];
  const corda = menos(p3, p0), L = norma(corda);
  if (L < 1e-6) return [];
  if (Math.max(...P.map((p) => Math.abs((p[0] - p0[0]) * corda[1] - (p[1] - p0[1]) * corda[0]) / L)) < 0.03) return [["L", p3]];
  const h = (b - a) * 1e-4, t0 = unit(menos(C(a + h), p0)), t3 = unit(menos(C(b - h), p3));
  const acc = [0];
  for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + norma(menos(P[i], P[i - 1])));
  let T = acc.map((x) => x / acc[N]), al = L / 3, be = L / 3, p1, p2;
  for (let it = 0; it < 12; it++) {
    let A = 0, B = 0, D = 0, X = 0, Y = 0;
    for (let i = 0; i <= N; i++) {
      const t = T[i], m = 1 - t, b0 = m ** 3 + 3 * m * m * t, b1 = 3 * m * m * t, b2 = 3 * m * t * t, b3 = t ** 3 + 3 * m * t * t;
      const v1 = [t0[0] * b1, t0[1] * b1], v2 = [t3[0] * b2, t3[1] * b2], r = [P[i][0] - p0[0] * b0 - p3[0] * b3, P[i][1] - p0[1] * b0 - p3[1] * b3];
      A += v1[0] ** 2 + v1[1] ** 2; B += v1[0] * v2[0] + v1[1] * v2[1]; D += v2[0] ** 2 + v2[1] ** 2;
      X += v1[0] * r[0] + v1[1] * r[1]; Y += v2[0] * r[0] + v2[1] * r[1];
    }
    const det = A * D - B * B;
    if (Math.abs(det) > 1e-9) { al = (X * D - Y * B) / det; be = (A * Y - B * X) / det; }
    if (!(al > 0)) al = L / 3;
    if (!(be > 0)) be = L / 3;
    p1 = mais(p0, t0, al); p2 = mais(p3, t3, be);
    T = T.map((t, i) => {
      if (!i || i === N) return t;
      const e = 1e-3, q = bezier(p0, p1, p2, p3, t), q1 = bezier(p0, p1, p2, p3, t + e), d = [(q1[0] - q[0]) / e, (q1[1] - q[1]) / e];
      return Math.min(1, Math.max(0, t - ((q[0] - P[i][0]) * d[0] + (q[1] - P[i][1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
    });
  }
  const erro = Math.max(...P.map((p, i) => norma(menos(p, bezier(p0, p1, p2, p3, T[i])))));
  if (erro > tol && nivel < 4) { const m = (a + b) / 2; return [...ajusta(C, a, m, tol, nivel + 1), ...ajusta(C, m, b, tol, nivel + 1)]; }
  return [["C", p1, p2, p3]];
}
// Polígonos na vista de frente -> lista de comandos [M|L|C|Z, ...pontos]
function projeta(poligonos, f) {
  return poligonos.flatMap((pol) => {
    const p = pol.map(([x, v]) => [f.inv(x), v]);
    return [["M", f(...p[0])], ...p.flatMap((A, i) => { const B = p[(i + 1) % p.length]; return ajusta((t) => f(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t), 0, 1); }), ["Z"]];
  });
}

// ---------- letras ----------
// Medidas comuns: H altura, h haste, m cintura, at braço no topo, B barra, a pescoço, lig ligação, q ponta dos cortes, ac abertura
function medidas({ H, h, m = 0.43, at = h * 0.86, B = h * 0.95, a = h * 0.24, lig = 0.06, q = 3, ac = 0.3 }) {
  const M = H * m;
  return { H, h, at, B, a, q, M, ya: M * (1 - 2 * ac), yl: M + (H - M) * 2 * ac, ja: M - lig * H, jl: M + lig * H };
}
const pernas = (x0, x1, d) => { const e = x0 + d.h; return [[x1, d.ya], [e + d.a, d.M], [x1, d.yl], [x1, d.H], [x1 - d.at, d.H], [e + d.q, d.jl], [e, d.jl], [e, d.H], [x0, d.H]]; };
const LETRAS = {
  K: (x0, x1, d) => { const e = x0 + d.h; return [[[x0, 0], [e, 0], [e, d.ja], [e + d.q, d.ja], [x1 - d.at, 0], [x1, 0], ...pernas(x0, x1, d)]]; },
  R: (x0, x1, d) => { const e = x0 + d.h; return [[[x0, 0], [x1, 0], ...pernas(x0, x1, d)], [[e, d.B], [e, d.ja], [e + d.q, d.ja], [x1 - d.at, d.B]]]; },
  E: (x0, x1, { H, h, B, M }) => { const e = x0 + h, r = x1 - (x1 - e) * 0.18; return [[[x0, 0], [x1, 0], [x1, B], [e, B], [e, M - B / 2], [r, M - B / 2], [r, M + B / 2], [e, M + B / 2], [e, H - B], [x1, H - B], [x1, H], [x0, H]]]; },
  N: (x0, x1, { H, h }) => { const e = x0 + h, w = x1 - h; return [[[x0, 0], [e, 0], [w, H * 0.56], [w, 0], [x1, 0], [x1, H], [w, H], [e, H * 0.44], [e, H], [x0, H]]]; },
  G: (x0, x1, { H, h, B, M }) => { const e = x0 + h, w = x1 - h, g = e + (w - e) * 0.35; return [[[x0, 0], [x1, 0], [x1, M * 0.72], [w, M * 0.72], [w, B], [e, B], [e, H - B], [w, H - B], [w, M + B], [g, M + B], [g, M], [x1, M], [x1, H], [x0, H]]]; },
  Y: (x0, x1, { H, h, M }) => { const c = (x0 + x1) / 2, j = M * 1.15; return [[[x0, 0], [x0 + h, 0], [c, j * 0.82], [x1 - h, 0], [x1, 0], [c + h / 2, j], [c + h / 2, H], [c - h / 2, H], [c - h / 2, j]]]; },
};
const palavra = (txt, x0, x1, folga, d) => { const l = (x1 - x0 - folga * (txt.length - 1)) / txt.length; return [...txt].flatMap((c, i) => LETRAS[c](x0 + i * (l + folga), x0 + i * (l + folga) + l, d)); };
const desce = (pols, y) => pols.map((p) => p.map(([x, v]) => [x, v + y]));

// ---------- composições ----------
const X = 118;
const raio = (ang) => X / Math.sin(ang * GRAU);
const lata = (ang, c) => cilindro({ raio: raio(ang), c });

const D = medidas({ H: 820, h: 41, m: 0.37, at: 35, B: 40, a: 10, lig: 0.055, q: 3 });
const curta = { H: 290, h: 40, m: 0.47, at: 32, B: 40, a: 14, lig: 0.07, q: 7, ac: 0.26 };
const FORMAS = {
  // símbolo principal, para tamanhos grandes
  simbolo: projeta(palavra("KR", -X, X, 10, D), lata(77, 40)),
  // versão curta e aberta, para ícones e tamanhos pequenos
  icone: projeta(palavra("KR", -X, X, 22, medidas(curta)), lata(60, 16)),
  // só para 16 px: sem curva
  mini: projeta(palavra("KR", -X, X, 24, medidas({ ...curta, H: 270, h: 38, at: 30, q: 10, a: 16 })), plano()),
  // símbolo com ENERGY a dar a volta à base da mesma lata
  vertical: projeta([...palavra("KR", -X, X, 10, D), ...desce(palavra("ENERGY", -X, X, 7, medidas({ H: 60, h: 11, m: 0.5, at: 11, B: 11, a: 4, q: 2, lig: 0.08, ac: 0.24 })), 844)], lata(77, 40)),
  // uma linha só, para cabeçalhos
  horizontal: projeta([...palavra("KR", 0, 236, 20, medidas({ ...curta, h: 41, at: 34 })), ...palavra("ENERGY", 286, 286 + 540, 18, medidas({ H: 290, h: 25, m: 0.47, at: 22, B: 25, a: 8, q: 4, lig: 0.06, ac: 0.27 }))], plano()),
};

// ---------- escrita ----------
const n2 = (n) => String(+n.toFixed(2));
const paraSvg = (cmds) => cmds.map(([t, ...ps]) => t + ps.map((p) => p.map(n2).join(" ")).join(" ")).join("");
function limites(cmds) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, u;
  const ve = ([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const [t, ...p] of cmds) {
    if (t === "Z") continue;
    if (t === "C") for (let i = 1; i < 60; i++) ve(bezier(u, p[0], p[1], p[2], i / 60));
    u = p.at(-1); ve(u);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const svg = (cmds, cor) => { const b = limites(cmds); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[b.x, b.y, b.w, b.h].map(n2).join(" ")}"><path fill="${cor}" fill-rule="evenodd" d="${paraSvg(cmds)}"/></svg>\n`; };
function quadrado(cmds, { fundo, cor, ocupa = 0.66, canto = 0 }) {
  const b = limites(cmds), e = (512 * ocupa) / Math.max(b.w, b.h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${canto}" fill="${fundo}"/><path fill="${cor}" fill-rule="evenodd" transform="translate(${n2(256 - (b.x + b.w / 2) * e)} ${n2(256 - (b.y + b.h / 2) * e)}) scale(${e.toFixed(4)})" d="${paraSvg(cmds)}"/></svg>\n`;
}
// PDF vetorial a uma tinta (preto CMYK), com 200 mm no lado maior
function pdf(cmds) {
  const b = limites(cmds), e = (200 * 72) / 25.4 / Math.max(b.w, b.h), pt = ([x, y]) => `${((x - b.x) * e).toFixed(3)} ${((b.y + b.h - y) * e).toFixed(3)}`;
  const op = { M: "m", L: "l", C: "c", Z: "h" };
  const corpo = "0 0 0 1 k\n" + cmds.map(([t, ...p]) => [...p.map(pt), op[t]].join(" ")).join("\n") + "\nf*\n";
  const obj = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${(b.w * e).toFixed(3)} ${(b.h * e).toFixed(3)}] /Resources << >> /Contents 4 0 R >>`, `<< /Length ${corpo.length} >>\nstream\n${corpo}endstream`];
  let s = "%PDF-1.4\n"; const pos = [];
  obj.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = s.length;
  return s + `xref\n0 5\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
}
function ico(imagens) {
  const cab = Buffer.alloc(6 + 16 * imagens.length); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(imagens.length, 4);
  let pos = cab.length;
  imagens.forEach(({ t, png }, i) => { const o = 6 + 16 * i; cab[o] = t; cab[o + 1] = t; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(png.length, o + 8); cab.writeUInt32LE(pos, o + 12); pos += png.length; });
  return Buffer.concat([cab, ...imagens.map((i) => i.png)]);
}
const grava = (f, dados) => { const p = path.join(RAIZ, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, dados); };
const raster = (s, opcoes) => sharp(Buffer.from(s), { density: 300 }).resize(opcoes).png({ compressionLevel: 9 }).toBuffer();

for (const nome of ["simbolo", "icone", "vertical", "horizontal"]) {
  const cmds = FORMAS[nome];
  for (const [cor, hex] of Object.entries(CORES)) {
    const s = svg(cmds, hex);
    grava(`brand/svg/kr-${nome}-${cor}.svg`, s);
    grava(`brand/png/kr-${nome}-${cor}.png`, await raster(s, { width: 2048, height: 2048, fit: "inside" }));
  }
  grava(`brand/pdf/kr-${nome}-preto.pdf`, pdf(cmds));
}
const escuro = { fundo: CORES.preto, cor: CORES.branco };
grava("brand/png/kr-app-1024.png", await raster(quadrado(FORMAS.icone, escuro), { width: 1024 }));
grava("brand/png/kr-avatar-1024.png", await raster(quadrado(FORMAS.icone, { ...escuro, ocupa: 0.5 }), { width: 1024 }));
grava("src/app/icon.svg", quadrado(FORMAS.icone, { ...escuro, ocupa: 0.72, canto: 96 }));
grava("src/app/apple-icon.png", await raster(quadrado(FORMAS.icone, escuro), { width: 180 }));
const pequeno = (t) => raster(quadrado(t < 24 ? FORMAS.mini : FORMAS.icone, { ...escuro, ocupa: 0.8, canto: 80 }), { width: t }).then((png) => ({ t, png }));
grava("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(pequeno))));
grava("src/components/ui/logo-paths.ts", `// Gerado por scripts/logo.mjs\nexport const LOGO = {\n${["simbolo", "icone", "vertical", "horizontal"].map((n) => { const b = limites(FORMAS[n]); return `  ${n}: {\n    viewBox: "${[b.x, b.y, b.w, b.h].map(n2).join(" ")}",\n    d: "${paraSvg(FORMAS[n])}",\n  },`; }).join("\n")}\n} as const;\n`);
for (const [n, c] of Object.entries(FORMAS)) { const b = limites(c); console.log(n.padEnd(11), `1:${(b.h / b.w).toFixed(2)}`, `${c.filter((x) => "LC".includes(x[0])).length} segmentos`); }
