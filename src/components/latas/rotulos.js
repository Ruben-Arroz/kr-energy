// Rótulos das latas KR, desenhados por código. A arte repete-se na horizontal para dar a volta à lata.
import { ARTE } from "./artes";
import { FRUTA } from "./frutas";
import { FRUTA_DA_ARTE } from "./latas";
import { KR, ENERGY } from "./logo-plana";
import { FORMATOS } from "./medidas";
import { PADRAO } from "./padroes";
import { VOLTA } from "./simbolo-volta";
import { emVolta } from "./tinta";

export const W = 2048,
  H = 1456;

// Onde ficam as frutas: [x, y, inclinação, tamanho]. traco e luz são cores do próprio desenho.
const LUGARES = {
  calcada: {
    traco: 1,
    luz: 0,
    onde: [
      [0.13, 0.2, 0, 1],
      [0.3, 0.78, 0, 0.8],
      [0.72, 0.17, 0, 0.85],
      [0.88, 0.72, 0, 1.05],
      [0.02, 0.62, 0, 0.7],
    ],
  },
  brasa: {
    traco: 0,
    luz: 4,
    onde: [
      [0.12, 0.3, 0.5, 1.15],
      [0.31, 0.72, -0.5, 1],
      [0.7, 0.66, 0.7, 1.1],
      [0.87, 0.25, -0.4, 1.2],
      [0.98, 0.8, 0.2, 0.9],
    ],
  },
};
const A_FRENTE = [
  [0.335, 0.25, -0.12, 1.12],
  [0.667, 0.7, 0.16, 1.2],
  [0.235, 0.12, 0.3, 0.85],
  [0.77, 0.24, -0.25, 0.95],
  [0.35, 0.9, 0.35, 0.8],
];

/** O desenho sem as letras: a arte e, por cima, a fruta. */
function pinta(g, w, h, l, c) {
  const arte = ARTE[l.arte] ?? PADRAO[l.arte],
    fruta = FRUTA[l.fruta ?? FRUTA_DA_ARTE[l.arte]];
  arte(g, w, h, c, l.variacao ?? 0);
  // Só leva fruta quem lhe guarda duas cores, as últimas, menos as que já fazem parte do desenho
  if (!fruta || (ARTE[l.arte] && !LUGARES[l.arte])) return;
  const { traco, luz, onde } = LUGARES[l.arte] ?? { onde: A_FRENTE },
    f = {
      cor: c.at(-2),
      folha: c.at(-1),
      traco: c[traco] ?? "#141414",
      luz: c[luz] ?? "#ffffff",
    };
  for (const [x, y, a, e] of onde)
    emVolta(g, w, x * w, 320, () => {
      g.translate(0, y * h);
      g.rotate(a);
      g.scale((e * w) / W, (e * w) / W);
      fruta(g, f);
    });
}

// Famílias de letra usadas nos rótulos. O site indica as suas, já carregadas.
const LETRA = { titulo: "Anybody", texto: "'Hanken Grotesk'" };
export const usaLetras = (l) => Object.assign(LETRA, l);

const tela = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// Dados do rótulo. São de exemplo: a bebida ainda não existe.
const [CENOURA, CAROTENOS, CLOROFILA, CARAMELO] = [
  "concentrado de cenoura-roxa",
  "corante (carotenos)",
  "corante (clorofilinas)",
  "corante (caramelo)",
];
const SIMPLES = { kj: 197, kcal: 46, hc: 11, fruta: "", corante: CARAMELO };
const FICHA = {
  original: SIMPLES,
  calcada: { kj: 201, kcal: 47, hc: 11.2, fruta: "sumo de ginja a partir de concentrado (5%), ", corante: CENOURA },
  mare: {
    kj: 176,
    kcal: 41,
    hc: 9.8,
    fruta: "sumo de limão a partir de concentrado (4%), flor de sal (0,1%), ",
    corante: CAROTENOS,
  },
  brasa: { kj: 205, kcal: 48, hc: 11.4, fruta: "polpa de manga (5%), extrato de malagueta, ", corante: CAROTENOS },
  azulejo: { kj: 197, kcal: 46, hc: 11, fruta: "sumo de mirtilo a partir de concentrado (5%), ", corante: CENOURA },
  figueira: {
    kj: 205,
    kcal: 48,
    hc: 11.3,
    fruta: "polpa de figo (3%), sumo de amora a partir de concentrado (2%), ",
    corante: CENOURA,
  },
};
// O que cada fruta põe na lista de ingredientes
const sumo = (n) => `sumo de ${n} a partir de concentrado (5%), `;
const INGREDIENTE = {
  ginja: [sumo("ginja"), CENOURA],
  limao: [sumo("limão"), CAROTENOS],
  lima: [sumo("lima"), CLOROFILA],
  laranja: [sumo("laranja"), CAROTENOS],
  framboesa: [sumo("framboesa"), CENOURA],
  amora: [sumo("amora"), CENOURA],
  maca: [sumo("maçã"), CLOROFILA],
  pessego: [sumo("pêssego"), CAROTENOS],
  manga: ["polpa de manga (5%), ", CAROTENOS],
  ananas: [sumo("ananás"), CAROTENOS],
  melancia: [sumo("melancia"), CENOURA],
  morango: [sumo("morango"), CENOURA],
  mirtilo: [sumo("mirtilo"), CENOURA],
  uva: [sumo("uva"), CENOURA],
  maracuja: [sumo("maracujá"), CAROTENOS],
  figo: ["polpa de figo (5%), ", CENOURA],
  coco: ["água de coco (5%), ", CARAMELO],
  hortela: ["extrato de hortelã, ", CLOROFILA],
  malagueta: ["extrato de malagueta, ", CAROTENOS],
};
const DESENHOS = [...Object.keys(ARTE), ...Object.keys(PADRAO)];

function ficha(l) {
  const base = FICHA[l.arte] ?? SIMPLES,
    codigo = `2000000000${String(DESENHOS.indexOf(l.arte) + 1).padStart(2, "0")}`;
  // Sem fruta escolhida, vale a que o desenho já traz
  if (l.fruta === undefined && FICHA[l.arte]) return { ...base, codigo };
  const [fruta, corante] = INGREDIENTE[l.fruta] ?? ["", CARAMELO];
  return { ...base, fruta, corante, codigo };
}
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
  const f = ficha(l),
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
  pinta(g, w, h, l, l.cores);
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
/** A arte sem letras, com as cores da lata ou outras. */
export function desenho(l, w = 1600, cores = l.cores) {
  const h = Math.round((w * H) / W),
    c = tela(w, h);
  pinta(c.getContext("2d"), w, h, l, cores);
  return c;
}
/** A mesma arte em tons próximos, para trás da lata. */
export const cenario = (l, w) => desenho(l, w, l.fundo);
/** Uma fruta sozinha, com fundo transparente. */
export function retratoFruta(nome, cor, folha, w = 128) {
  const c = tela(w, w),
    g = c.getContext("2d");
  g.scale(w / 430, w / 430);
  g.translate(212, 218);
  FRUTA[nome](g, { cor, folha, traco: "#161717", luz: "#ffffff" });
  return c;
}
