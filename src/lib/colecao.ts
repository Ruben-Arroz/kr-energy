// O que a página pública e o painel partilham. Não pode importar nada do painel: tudo o que
// entrar aqui vai para o telemóvel de quem só vem ver a coleção.

export const TIPOS = {
  normal: "Normal",
  edicao_limitada: "Edição limitada",
  patrocinio: "Patrocínio",
  colaboracao: "Colaboração",
} as const;

export type FotoPublica = {
  caminho: string;
  l?: number;
  a?: number;
  recortada: boolean;
  cor?: string;
  origem?: string;
};

/** Uma lata como public.colecao_publica() a devolve. Os campos vazios não vêm. */
export type LataPublica = {
  numero: number;
  slug: string;
  marca: string;
  nome: string;
  edicao?: string;
  tipo?: Exclude<keyof typeof TIPOS, "normal">;
  sabor?: string;
  ml?: number;
  descricao?: string;
  curiosidades?: string;
  lancamento?: string;
  precisao?: "dia" | "mes" | "ano" | "aproximado";
  avaliacao?: number;
  fotos?: FotoPublica[];
};

// ---------- fotos ----------
export const caminhoMini = (caminho: string) => caminho.replace(/(\.\w+)$/, "-mini$1");

export const urlFoto = (caminho: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/latas/${caminho}`;

// ---------- texto ----------
export const numeroArquivo = (n: number) => String(n).padStart(3, "0");

/** Em minúsculas, sem acentos nem sinais, para comparar o que se escreve com o que está guardado. */
export const palavras = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** "redbull" também encontra "Red Bull". */
export const temPalavra = (texto: string[], p: string) =>
  texto.some((t) => t.startsWith(p)) || (p.length >= 3 && texto.join("").includes(p));

export function filtra(latas: LataPublica[], pedido: string) {
  const pedidas = palavras(pedido);
  const numero = /^\s*\d{1,4}\s*$/.test(pedido) ? Number(pedido) : null;
  return latas.filter((l) => {
    const texto = palavras([l.marca, l.nome, l.edicao, l.sabor, l.tipo && TIPOS[l.tipo]].filter(Boolean).join(" "));
    return l.numero === numero || pedidas.every((p) => temPalavra(texto, p));
  });
}

// ---------- tamanho ----------
/**
 * Altura da lata em milímetros. O volume diz quanto leva e a foto recortada diz se é alta ou
 * larga: só há uma altura que dá as duas coisas. Uma de 500 ml fica com 168 e uma fina de 250 com 136.
 */
export function alturaReal({ ml = 500, fotos }: Pick<LataPublica, "ml" | "fotos">) {
  const foto = fotos?.[0];
  const proporcao = foto?.recortada && foto.l && foto.a ? foto.l / foto.a : 0.39;
  return Math.round(Math.min(200, Math.max(85, Math.cbrt((ml * 1000) / (0.67 * proporcao ** 2)))));
}

// ---------- cores ----------
const canais = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));

function tomDe(cor: string) {
  const [r, g, b] = canais(cor);
  const maior = Math.max(r, g, b);
  const viva = maior - Math.min(r, g, b);
  const sexto = !viva ? 0 : maior === r ? (g - b) / viva : maior === g ? 2 + (b - r) / viva : 4 + (r - g) / viva;
  return { tom: ((sexto + 6) % 6) * 60, viva: viva / 255, claro: (r + g + b) / 765 };
}

// Até que tom vai cada família, por ordem no arco-íris
const FAMILIAS: [string, number][] = [
  ["Vermelhas", 15],
  ["Laranja", 38],
  ["Amarelas", 67],
  ["Verdes", 165],
  ["Azuis", 255],
  ["Roxas", 290],
  ["Cor-de-rosa", 345],
  ["Vermelhas", 360],
];

function familia(cor: string | undefined) {
  if (!cor) return { nome: "Sem foto", ordem: 12, dentro: 0 };
  const { tom, viva, claro } = tomDe(cor);
  if (viva < 0.12) {
    return claro > 0.5 ? { nome: "Brancas", ordem: 10, dentro: -claro } : { nome: "Pretas", ordem: 11, dentro: -claro };
  }
  const i = FAMILIAS.findIndex(([, ate]) => tom < ate);
  // O fim do arco-íris volta a ser vermelho
  return { nome: FAMILIAS[i][0], ordem: i % 7, dentro: tom > 345 ? tom - 360 : tom };
}

const luz = (cor: string) => {
  const [r, g, b] = canais(cor).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const TINTA = "#161717";
const PAPEL = "#f4f5f3";

/** O ecrã com a cor da lata. O fundo só se afasta dela o que for preciso para o texto se ler. */
export function ambiente(cor = TINTA) {
  const texto = contraste(cor, TINTA) > contraste(cor, PAPEL) ? TINTA : PAPEL;
  const alvo = texto === TINTA ? 255 : 0;
  let fundo = cor;
  for (let i = 0; i < 25 && contraste(fundo, texto) < 4.6; i++) {
    fundo = `#${canais(fundo)
      .map((c) => Math.round(c + (alvo - c) * 0.04).toString(16).padStart(2, "0"))
      .join("")}`;
  }
  return { fundo, texto };
}

// ---------- arrumação ----------
/** O mesmo que Map.groupBy, que os telemóveis parados em 2023 ainda não têm. */
export function agrupa<T, K>(lista: readonly T[], chave: (item: T) => K) {
  const grupos = new Map<K, T[]>();
  for (const item of lista) {
    const k = chave(item);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(item);
    else grupos.set(k, [item]);
  }
  return grupos;
}

export const ARRUMACOES = { marca: "Marca", cor: "Cor", numero: "Número" } as const;
export type Arrumacao = keyof typeof ARRUMACOES;
export type Grupo = { nome: string; latas: LataPublica[] };

const POR_SECCAO = 50;

/** Divide a coleção em prateleiras com nome. todas serve para a ordem não saltar durante uma procura. */
export function arruma(latas: LataPublica[], por: Arrumacao, todas = latas): Grupo[] {
  if (por === "numero") {
    const seccoes = agrupa(latas, (l) => Math.floor((l.numero - 1) / POR_SECCAO));
    return [...seccoes.values()].map((s) => ({
      nome: s.length === 1 ? numeroArquivo(s[0].numero) : `${numeroArquivo(s[0].numero)} a ${numeroArquivo(s.at(-1)!.numero)}`,
      latas: s,
    }));
  }
  if (por === "cor") {
    const com = latas.map((lata) => ({ lata, f: familia(lata.fotos?.[0]?.cor) }));
    com.sort((a, b) => a.f.ordem - b.f.ordem || a.f.dentro - b.f.dentro || a.lata.numero - b.lata.numero);
    return [...agrupa(com, (c) => c.f.nome)].map(([nome, c]) => ({ nome, latas: c.map((x) => x.lata) }));
  }
  // As marcas com mais latas primeiro
  const quantas = (marca: string) => todas.reduce((n, l) => n + Number(l.marca === marca), 0);
  return [...agrupa(latas, (l) => l.marca)]
    .map(([nome, lista]) => ({ nome, latas: lista }))
    .sort((a, b) => quantas(b.nome) - quantas(a.nome) || a.nome.localeCompare(b.nome, "pt"));
}

// ---------- datas ----------
/** "2012", "cerca de 2012", "maio de 2012" ou "3 de maio de 2012", conforme o que se sabe. */
export function quando({ lancamento, precisao }: Pick<LataPublica, "lancamento" | "precisao">) {
  if (!lancamento || !precisao) return null;
  const ano = lancamento.slice(0, 4);
  if (precisao === "aproximado") return `cerca de ${ano}`;
  if (precisao === "ano") return ano;
  const opcoes: Intl.DateTimeFormatOptions =
    precisao === "mes" ? { month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" };
  return new Intl.DateTimeFormat("pt-PT", { ...opcoes, timeZone: "UTC" }).format(new Date(`${lancamento}T00:00:00Z`));
}
