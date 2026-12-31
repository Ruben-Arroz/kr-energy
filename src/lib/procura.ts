import { TIPOS, type Lata } from "./catalogo";
import referencias from "./referencias.json";

const palavras = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

export const paraEndereco = (...partes: string[]) => palavras(partes.join(" ")).join("-") || "lata";

const chaveNome = (s: string) => palavras(s).join("");

/** Mesma marca, mesmo produto e mesma edição, ignorando maiúsculas, acentos e espaços. */
export const mesmaLata = (l: Lata, marca: string, produto: string, nome: string) =>
  chaveNome(l.marca) === chaveNome(marca) &&
  chaveNome(l.produto) === chaveNome(produto) &&
  chaveNome(l.nome) === chaveNome(nome);

/** Letras trocadas, a mais ou a menos entre duas palavras. "mosnter" e "monster" dão 1. */
export function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const tolerancia = (palavra: string) => (palavra.length >= 8 ? 2 : palavra.length >= 4 ? 1 : 0);

export type Resultado = { exatas: Lata[]; parecidas: Lata[] };

/**
 * Exatas: têm todas as palavras escritas. Parecidas: têm pelo menos metade, com tolerância a
 * gralhas. As parecidas existem para um erro de escrita nunca parecer um "não tens".
 */
export function procura(latas: Lata[], pedido: string): Resultado {
  const pedidas = palavras(pedido);
  if (!pedidas.length) return { exatas: [], parecidas: [] };
  const numero = /^\d{1,4}$/.test(pedido.trim()) ? Number(pedido) : null;

  const exatas: Lata[] = [];
  const parecidas: { lata: Lata; pontos: number }[] = [];
  for (const lata of latas) {
    const tipo = lata.tipo === "normal" ? "" : TIPOS[lata.tipo];
    const texto = palavras([lata.marca, lata.produto, lata.nome, lata.sabor ?? "", tipo].join(" "));
    const junto = texto.join("");
    const tem = (p: string) => texto.some((t) => t.startsWith(p)) || (p.length >= 3 && junto.includes(p));
    if (pedidas.every(tem) || lata.numero === numero) {
      exatas.push(lata);
      continue;
    }
    const quase = (p: string) =>
      tolerancia(p) > 0 &&
      texto.some((t) => Math.min(distancia(p, t), distancia(p, t.slice(0, p.length))) <= tolerancia(p));
    const pontos = pedidas.reduce((n, p) => n + (tem(p) ? 1 : quase(p) ? 0.9 : 0), 0) / pedidas.length;
    if (pontos >= 0.45) parecidas.push({ lata, pontos });
  }
  parecidas.sort((a, b) => b.pontos - a.pontos);
  return { exatas, parecidas: parecidas.slice(0, 8).map((p) => p.lata) };
}

// O mesmo código pode vir com 12 algarismos (UPC) ou com 13 e um zero à frente (EAN).
const codigoCompleto = (c: string) => c.padStart(14, "0");

export const porCodigo = (latas: Lata[], codigo: string) =>
  latas.filter((l) => l.codigo_barras && codigoCompleto(l.codigo_barras) === codigoCompleto(codigo));

export const eCodigo = (s: string) => /^\d{8,14}$/.test(s.trim());

/** Separa "monster mango loco" em marca e produto, se a marca já existir na coleção. */
export function separaNome(pedido: string, marcas: string[]) {
  const limpo = pedido.trim();
  const marca = marcas
    .filter((m) => limpo.toLowerCase() === m.toLowerCase() || limpo.toLowerCase().startsWith(`${m.toLowerCase()} `))
    .sort((a, b) => b.length - a.length)[0];
  return marca ? { marca, produto: limpo.slice(marca.length).trim() } : { marca: "", produto: limpo };
}

// ---------- latas à venda em Portugal ----------
// Lista que vem com o site: funciona sem rede e reconhece um código que ainda não está na coleção.
export type Referencia = (typeof referencias.latas)[number];

export const referenciaDe = (codigo: string) =>
  referencias.latas.find((r) => codigoCompleto(r.codigo) === codigoCompleto(codigo));

const chaveReferencia = (r: Referencia) => chaveNome(`${r.marca} ${r.nome}`);

/** Quando a mesma lata se vende em vários tamanhos, o tamanho é a edição. */
export const edicaoDe = (r: Referencia) =>
  referencias.latas.some((x) => x.ml !== r.ml && chaveReferencia(x) === chaveReferencia(r)) ? `${r.ml} ml` : "Original";

/** Já está na coleção: pelo código, ou pelo nome se foi registada sem código. */
export const jaTemos = (latas: Lata[], r: Referencia) =>
  porCodigo(latas, r.codigo).length > 0 ||
  latas.some(
    (l) => mesmaLata(l, r.marca, r.nome, edicaoDe(r)) || (!l.codigo_barras && mesmaLata(l, r.marca, r.nome, "Original")),
  );

/** As que têm todas as palavras escritas, das mais parecidas para as menos. */
export function procuraReferencias(pedido: string, maximo = 6): Referencia[] {
  const pedidas = palavras(pedido);
  if (!pedidas.length) return [];
  return referencias.latas
    .map((r) => ({ r, texto: palavras(`${r.marca} ${r.nome} ${r.ml ?? ""}`) }))
    .filter(({ texto }) => pedidas.every((p) => texto.some((t) => t.startsWith(p))))
    .sort((a, b) => a.texto.length - b.texto.length)
    .slice(0, maximo)
    .map(({ r }) => r);
}
