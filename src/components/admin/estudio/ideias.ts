import { FRUTA_DA_ARTE, LATAS, type Lata } from "@/components/latas/latas";
import { CORES_METAL } from "@/components/latas/medidas";
import { mistura } from "@/components/latas/tinta";
import { contraste } from "@/lib/colecao";

// O que o estúdio sabe sobre os desenhos: nomes das cores, paletas e o que combina com quê.

/** Cinco cores com um papel cada uma. Servem a qualquer desenho de base. */
export type Paleta = { escura: string; forte: string; viva: string; clara: string; acento: string };
type Papel = keyof Paleta | [keyof Paleta, keyof Paleta | "#ffffff", number];

const P = (nome: string, escura: string, forte: string, viva: string, clara: string, acento: string) => ({
  nome,
  cores: { escura, forte, viva, clara, acento } satisfies Paleta,
});
export const PALETAS = {
  ginja: P("Ginja", "#2a0710", "#8e0f28", "#d81e45", "#fff1ea", "#f3b33e"),
  brasa: P("Brasa", "#2d0610", "#c2281a", "#ff8a1f", "#fff0cf", "#ffd24a"),
  toranja: P("Toranja", "#3a1020", "#e0493e", "#ff8f73", "#fff3ea", "#ffd75e"),
  nata: P("Pastel de nata", "#3b2008", "#b5651d", "#ffcf5c", "#fff8e1", "#8a3b12"),
  lima: P("Lima", "#14311d", "#3f8f2f", "#b4e33d", "#f6ffd9", "#ffcf33"),
  eucalipto: P("Eucalipto", "#12302c", "#2f7d6b", "#7fd1b0", "#f2fbf3", "#ffb86b"),
  atlantico: P("Atlântico", "#052c42", "#0f6e86", "#35b6c4", "#effaf2", "#ffd52e"),
  gelo: P("Gelo", "#14304a", "#5d92b8", "#a9d6ee", "#fafdff", "#ff5b4d"),
  azulejo: P("Azulejo", "#0b1d57", "#1d4fb8", "#4f8bf0", "#f5f8fc", "#f2b632"),
  violeta: P("Violeta", "#170a3d", "#4a1fb8", "#8f5bff", "#f3edff", "#3ff0c8"),
  figo: P("Figo", "#1d0b33", "#5b2370", "#c23b82", "#ffe9d6", "#a9d08a"),
  rosa: P("Rosa-choque", "#2b0a2a", "#c4136f", "#ff5fa8", "#fff0f6", "#6ee7e0"),
  ouro: P("Ouro velho", "#17120a", "#6b4e16", "#d9a441", "#f7ecd2", "#b3322a"),
  aluminio: P("Alumínio", "#161717", "#6f7674", "#c9cdcb", "#ffffff", "#e8641b"),
};
export type NomePaleta = keyof typeof PALETAS;

type Base = {
  nome: string;
  /** Nome de cada cor e o papel que a preenche. As da fruta não entram aqui. */
  cores: [string, Papel][];
  /** Paleta com que aparece da primeira vez. As latas de origem têm as suas próprias cores. */
  paleta?: NomePaleta;
  fruta?: string;
  /** Num desenho claro, a logo é escura e o contorno claro. */
  claro?: boolean;
  /** A fruta já faz parte do desenho, ou o desenho não a leva. */
  semFruta?: boolean;
  /** Tem peças que se podem voltar a sortear. */
  varia?: boolean;
  metal?: number;
};
export const BASES: Record<string, Base> = {
  original: { nome: "Original", cores: [["Alumínio", "viva"], ["Barras claras", "clara"], ["Barras escuras", ["viva", "forte", 0.4]]], claro: true, semFruta: true, varia: true },
  calcada: { nome: "Calçada", cores: [["Pedra clara", "clara"], ["Pedra escura", "escura"], ["Junta", ["escura", "clara", 0.45]], ["Pedra gasta", ["clara", "forte", 0.3]]], claro: true, varia: true },
  mare: { nome: "Maré", cores: [["Céu", ["viva", "clara", 0.6]], ["Horizonte", "clara"], ["Ondas de cima", "viva"], ["Ondas de baixo", "escura"], ["Espuma", ["clara", "#ffffff", 0.5]], ["Limão", "acento"], ["Miolo do limão", ["acento", "#ffffff", 0.75]]], claro: true, semFruta: true, varia: true },
  brasa: { nome: "Brasa", cores: [["Rocha", "escura"], ["Lava", "viva"], ["Lava clara", "acento"], ["Lava escura", "forte"], ["Lava branca", ["acento", "clara", 0.6]]], varia: true },
  azulejo: { nome: "Azulejo", cores: [["Barro branco", "clara"], ["Barro sombreado", ["clara", "viva", 0.2]], ["Azul claro", "forte"], ["Azul escuro", "escura"], ["Dourado", "acento"], ["Traço", ["clara", "forte", 0.5]]], claro: true, semFruta: true, varia: true },
  figueira: { nome: "Figueira", cores: [["Noite em cima", "escura"], ["Noite em baixo", ["escura", "forte", 0.75]], ["Folhas ao fundo", ["escura", "acento", 0.35]], ["Folhas à frente", ["acento", "escura", 0.25]], ["Casca do figo", "forte"], ["Polpa", "viva"], ["Nervuras", "acento"], ["Lua e estrelas", "clara"]], semFruta: true, varia: true },
  liso: { nome: "Liso", cores: [["Em cima", "viva"], ["Em baixo", "forte"]], paleta: "toranja", fruta: "pessego", metal: 0.75 },
  riscas: { nome: "Riscas", cores: [["Fundo", "forte"], ["Risca larga", "escura"], ["Risca média", "viva"], ["Riscas finas", "clara"]], paleta: "atlantico", fruta: "lima" },
  raios: { nome: "Raios", cores: [["Fundo", "escura"], ["Raios ao longe", "forte"], ["Raios", "viva"], ["Luz", "clara"]], paleta: "violeta", fruta: "amora", varia: true },
  estilhacos: { nome: "Estilhaços", cores: [["Fundo", "escura"], ["Cacos", "forte"], ["Cacos vivos", "viva"], ["Cacos claros", "acento"]], paleta: "rosa", fruta: "framboesa", varia: true },
  camuflado: { nome: "Camuflado", cores: [["Fundo", ["forte", "escura", 0.35]], ["Mancha grande", "forte"], ["Mancha escura", "escura"], ["Mancha clara", "viva"]], paleta: "eucalipto", fruta: "maca", varia: true },
  xadrez: { nome: "Xadrez", cores: [["Quadrado claro", "clara"], ["Quadrado escuro", "escura"], ["Sombra das ondas", "viva"]], paleta: "gelo", fruta: "nenhuma", claro: true },
  meiotom: { nome: "Meio-tom", cores: [["Em cima", "acento"], ["Em baixo", "viva"], ["Pontos", "forte"]], paleta: "brasa", fruta: "manga" },
  relevo: { nome: "Relevo", cores: [["Vales", "escura"], ["Montes", "forte"], ["Curvas", "viva"]], paleta: "lima", fruta: "nenhuma", varia: true },
  escamas: { nome: "Escamas", cores: [["Contorno", "escura"], ["Escama clara", "clara"], ["Escama", "viva"], ["Brilho", ["clara", "#ffffff", 0.6]]], paleta: "atlantico", fruta: "limao", metal: 0.92, varia: true },
  ondas: { nome: "Ondas", cores: [["Fundo", "clara"], ["Faixa 1", "acento"], ["Faixa 2", "viva"], ["Faixa 3", "forte"], ["Faixa 4", "escura"]], paleta: "toranja", fruta: "laranja", claro: true },
  monograma: { nome: "Monograma", cores: [["Fundo", "escura"], ["Letras", ["forte", "escura", 0.25]], ["Letras vivas", "viva"]], paleta: "ouro", fruta: "nenhuma", varia: true },
};

/** Nome, cor, segunda cor e o que ela pinta. */
export const FRUTAS: Record<string, [string, string, string, string]> = {
  limao: ["Limão", "#ffd52e", "#3f8a3a", "Folha"],
  lima: ["Lima", "#9ccb3b", "#2f7a3c", "Folha"],
  laranja: ["Laranja", "#ff8a1a", "#2f7a3c", "Folha"],
  pessego: ["Pêssego", "#ffa66e", "#4a8f3f", "Folhas"],
  manga: ["Manga", "#ffb52e", "#3f7a2c", "Folha"],
  ananas: ["Ananás", "#f5bd36", "#3f8a3a", "Coroa"],
  maracuja: ["Maracujá", "#ffb52e", "#6a2454", "Casca"],
  melancia: ["Melancia", "#f0384b", "#2f8a4a", "Casca"],
  morango: ["Morango", "#e0213a", "#3f8a3a", "Folhas"],
  ginja: ["Ginja", "#c30f2f", "#2f6b3c", "Pés e folha"],
  framboesa: ["Framboesa", "#e0325f", "#4a8f3f", "Folhas"],
  amora: ["Amora", "#55204f", "#4a8f3f", "Folhas"],
  mirtilo: ["Mirtilo", "#3355a8", "#3f7a4a", "Folha"],
  uva: ["Uva", "#7a35b0", "#4f8a3a", "Folha e pé"],
  figo: ["Figo", "#e2456f", "#5b2370", "Casca"],
  maca: ["Maçã", "#86c440", "#2f7a3c", "Folha e pé"],
  coco: ["Coco", "#7a4a26", "#fbf8ef", "Miolo"],
  hortela: ["Hortelã", "#3fae78", "#2a7d58", "Pé"],
  malagueta: ["Malagueta", "#d4122a", "#3f7a2c", "Pé"],
};

const resolve = (p: Paleta, papel: Papel) =>
  typeof papel === "string" ? p[papel] : mistura(p[papel[0]], papel[1] === "#ffffff" ? papel[1] : p[papel[1]], papel[2]);

/** Escurece a cor até uma letra clara se ler por cima. */
function funda(cor: string, texto: string, minimo = 5) {
  let c = cor;
  for (let i = 0; i < 40 && contraste(c, texto) < minimo; i++) c = mistura(c, "#000000", 0.06);
  return c;
}

type Cenario = Pick<Lata, "fundo" | "base" | "tinta">;
/** O que fica atrás da lata na página inicial, tirado das cores dela: a mesma arte, mais fechada. */
export function cenarioDe({ arte, cores }: Pick<Lata, "arte" | "cores">): Cenario {
  const papeis = BASES[arte].cores.map(([, papel]) => papel);
  const procura = (nome: keyof Paleta) => cores[papeis.indexOf(nome)];
  const tinta = mistura(procura("clara") ?? "#ffffff", "#ffffff", 0.4);
  // A calçada só tem pedra: a cor vem da fruta
  const cor = procura("forte") ?? procura("viva") ?? cores[cores.length - 2];
  const base = funda(mistura(cor, procura("escura") ?? "#000000", 0.3), tinta);
  return { fundo: cores.map((c) => mistura(base, c, 0.3)), base, tinta };
}
export const cenarioCondiz = (l: Lata) => JSON.stringify(cenarioDe(l)) === JSON.stringify({ fundo: l.fundo, base: l.base, tinta: l.tinta });

type Vestido = Pick<Lata, "arte" | "fruta" | "cores" | "fundo" | "logo" | "contorno" | "tinta" | "base" | "metal">;

/** Um desenho com outra paleta. A fruta mantém as cores dela. */
export function pintaCom(arte: string, p: Paleta, fruta?: string, corFruta?: string[]): Vestido {
  const base = BASES[arte];
  const cores = base.cores.map(([, papel]) => resolve(p, papel));
  const qual = fruta ?? base.fruta ?? FRUTA_DA_ARTE[arte];
  if (!base.semFruta) cores.push(...(corFruta ?? FRUTAS[qual]?.slice(1, 3) ?? [p.acento, p.forte]));
  return {
    arte,
    fruta: base.semFruta ? undefined : qual,
    cores,
    logo: base.claro ? p.escura : p.clara,
    contorno: base.claro ? p.clara : p.escura,
    metal: base.metal ?? 0.55,
    ...cenarioDe({ arte, cores }),
  };
}

/** Um desenho com as cores com que nasceu. */
export function deOrigem(arte: string): Vestido {
  const lata = LATAS.find((l) => l.arte === arte);
  if (!lata) return pintaCom(arte, PALETAS[BASES[arte].paleta ?? "aluminio"].cores);
  const { cores, fundo, logo, contorno, tinta, base, metal } = lata;
  return { arte, fruta: undefined, cores, fundo, logo, contorno, tinta, base, metal };
}

/** As cores de uma lata, lidas como paleta, para as levar para outro desenho. */
export function paletaDe(l: Lata): Paleta {
  const papeis = BASES[l.arte].cores.map(([, papel]) => papel);
  const da = (nome: keyof Paleta) => l.cores[papeis.indexOf(nome)];
  const [a, b] = [l.logo, l.contorno ?? l.cores[0]].sort((x, y) => contraste(x, "#ffffff") - contraste(y, "#ffffff"));
  const clara = da("clara") ?? a;
  const escura = da("escura") ?? b;
  const viva = da("viva") ?? da("forte") ?? da("acento") ?? mistura(clara, escura, 0.4);
  return { escura, clara, viva, forte: da("forte") ?? mistura(viva, escura, 0.45), acento: da("acento") ?? mistura(viva, clara, 0.5) };
}

// ---------- mexer numa lata sem desfazer o resto ----------
export const frutaDe = (l: Pick<Lata, "arte" | "fruta">) => (BASES[l.arte].semFruta ? "nenhuma" : (l.fruta ?? FRUTA_DA_ARTE[l.arte] ?? "nenhuma"));

/** Novas cores no mesmo desenho. O cenário só vai atrás se já condizia com a lata. */
export const comCores = (l: Lata, cores: string[]): Partial<Lata> => ({
  cores,
  ...(cenarioCondiz(l) && cenarioDe({ arte: l.arte, cores })),
});

export function trocaFruta(l: Lata, fruta: string): Partial<Lata> {
  const cores = FRUTAS[fruta]?.slice(1, 3);
  return { fruta, ...(cores && comCores(l, [...l.cores.slice(0, -2), ...cores])) };
}

/** Outro desenho de base. A fruta escolhida vai atrás, e as cores também se manter for verdade. */
export function trocaArte(l: Lata, arte: string, manter: boolean): Partial<Lata> {
  const fruta = BASES[l.arte].semFruta ? undefined : frutaDe(l);
  const dela = fruta && fruta !== "nenhuma" ? l.cores.slice(-2) : undefined;
  if (manter) return { ...pintaCom(arte, paletaDe(l), fruta, dela), variacao: undefined };
  const nova: Vestido & { variacao: undefined } = { ...deOrigem(arte), variacao: undefined };
  if (BASES[arte].semFruta || !fruta) return nova;
  return { ...nova, fruta, ...(dela && comCores({ ...l, ...nova }, [...nova.cores.slice(0, -2), ...dela])) };
}

/** O desenho de base sem mudanças. Os das seis latas trazem também o nome, o sabor e a tampa. */
export function semMudancas(l: Lata): Lata {
  const inteira = LATAS.find((x) => x.arte === l.arte);
  return inteira ? { ...inteira, id: l.id } : { ...l, ...deOrigem(l.arte), variacao: undefined };
}

/** O que se lê mal com estas cores. */
export function avisos({ logo, contorno, tinta, base }: Lata) {
  return [
    contorno && contraste(logo, contorno) < 4.5 && "A logo e o contorno são parecidos: as letras pequenas do rótulo leem-se mal.",
    contraste(tinta, base) < 4.5 && "Na página inicial, as letras leem-se mal sobre o fundo.",
  ].filter((a) => typeof a === "string");
}

// ---------- à sorte ----------
const tira = <T,>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];
const canais = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const longe = (a: string, b: string) => Math.hypot(...canais(a).map((v, i) => v - canais(b)[i]));

/** O metal de tampa mais parecido com uma cor. */
export const metalPerto = (cor: string) =>
  Object.entries(CORES_METAL).sort((a, b) => longe(a[1].cor, cor) - longe(b[1].cor, cor))[0][0];

const outra = <T,>(lista: T[], atual: T) => tira(lista.filter((x) => x !== atual));

/** Outra combinação qualquer de desenho, fruta, cores e tampa. */
export function aCalhar(atual?: Lata): Partial<Lata> {
  const arte = outra(Object.keys(BASES), atual?.arte ?? "original");
  const { cores } = PALETAS[tira(Object.keys(PALETAS) as NomePaleta[])];
  const fruta = BASES[arte].semFruta ? undefined : Math.random() < 0.7 ? tira(Object.keys(FRUTAS)) : "nenhuma";
  const metais = ["prata", "prata", "preto", metalPerto(cores.viva), metalPerto(cores.acento)];
  return {
    ...pintaCom(arte, cores, fruta),
    variacao: BASES[arte].varia ? Math.floor(Math.random() * 60) : undefined,
    tampa: tira(metais),
    anilha: tira(metais),
  };
}

/** Outras cores no mesmo desenho. Metade das vezes, uma paleta com os papéis trocados. */
export function coresACalhar(l: Lata): Partial<Lata> {
  const p = PALETAS[tira(Object.keys(PALETAS) as NomePaleta[])].cores;
  const cores = Math.random() < 0.5 ? p : { ...p, viva: p.acento, acento: p.viva };
  return pintaCom(l.arte, cores, l.fruta, BASES[l.arte].semFruta ? undefined : l.cores.slice(-2));
}
