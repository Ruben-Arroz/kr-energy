import { supabase, SUPABASE_URL } from "./supabase";

export const TIPOS = {
  normal: "Normal",
  edicao_limitada: "Edição limitada",
  patrocinio: "Patrocínio",
  colaboracao: "Colaboração",
} as const;
export const ESTADOS = { cheia: "Cheia", vazia: "Vazia", danificada: "Danificada" } as const;

type Marca = { id: number; nome: string };
type Produto = { id: number; marca_id: number; nome: string; sabor: string | null };
type Variante = {
  id: number;
  produto_id: number;
  numero: number;
  slug: string;
  nome: string;
  tipo: keyof typeof TIPOS;
  descricao: string | null;
  curiosidades: string | null;
  lancamento: string | null;
  lancamento_precisao: "dia" | "mes" | "ano" | "aproximado" | null;
  codigo_barras: string | null;
  avaliacao: number | null;
  publicada: boolean;
  atualizado_em: string;
};
export type FotoLata = { id: number; variante_id: number; caminho: string; ordem: number; origem_url: string | null };
export type Unidade = {
  id: number;
  variante_id: number;
  localizacao: string | null;
  preco: number | null;
  comprada_em: string | null;
  estado: keyof typeof ESTADOS | null;
  notas: string | null;
  atualizado_em: string;
};

/** Um desenho de lata KR. rascunho e publicado têm a forma de Lata, em components/latas. */
export type Desenho = {
  id: number;
  ordem: number;
  rascunho: unknown;
  publicado: unknown;
  opiniao: "gosto" | "talvez" | "nao" | null;
  notas: string | null;
  atualizado_em: string;
};

export type Tabelas = {
  marcas: Marca[];
  produtos: Produto[];
  variantes: Variante[];
  fotos: FotoLata[];
  unidades: Unidade[];
  desenhos: Desenho[];
};
export type Lata = Variante & {
  marca: string;
  produto: string;
  sabor: string | null;
  fotos: FotoLata[];
  unidades: Unidade[];
};

const POR_PEDIDO = 1000;

async function tabela<T>(nome: keyof Tabelas, dono: string) {
  const linhas: T[] = [];
  // A Supabase corta as respostas nas 1000 linhas sem avisar.
  for (;;) {
    const { data, error } = await supabase()
      .from(nome)
      .select("*")
      .eq("owner_id", dono)
      .order("id")
      .range(linhas.length, linhas.length + POR_PEDIDO - 1);
    if (error) throw error;
    linhas.push(...(data as T[]));
    if (data.length < POR_PEDIDO) return linhas;
  }
}

export async function carregaTabelas(dono: string): Promise<Tabelas> {
  const [marcas, produtos, variantes, fotos, unidades, desenhos] = await Promise.all([
    tabela<Marca>("marcas", dono),
    tabela<Produto>("produtos", dono),
    tabela<Variante>("variantes", dono),
    tabela<FotoLata>("fotos", dono),
    tabela<Unidade>("unidades", dono),
    tabela<Desenho>("desenhos", dono),
  ]);
  return { marcas, produtos, variantes, fotos, unidades, desenhos };
}

/** Junta as tabelas numa lista de latas, por marca, produto e número. */
export function juntaLatas(t: Tabelas): Lata[] {
  const marcas = new Map(t.marcas.map((m) => [m.id, m.nome]));
  const produtos = new Map(t.produtos.map((p) => [p.id, p]));
  const fotos = Map.groupBy(t.fotos, (f) => f.variante_id);
  const unidades = Map.groupBy(t.unidades, (u) => u.variante_id);
  return t.variantes
    .map((v) => {
      const p = produtos.get(v.produto_id);
      return {
        ...v,
        marca: marcas.get(p?.marca_id ?? 0) ?? "",
        produto: p?.nome ?? "",
        sabor: p?.sabor ?? null,
        fotos: (fotos.get(v.id) ?? []).toSorted((a, b) => a.ordem - b.ordem || a.id - b.id),
        unidades: unidades.get(v.id) ?? [],
      };
    })
    .sort((a, b) => a.marca.localeCompare(b.marca, "pt") || a.produto.localeCompare(b.produto, "pt") || a.numero - b.numero);
}

// ---------- cópia no aparelho ----------
// Abre logo com a última versão conhecida, mesmo com pouca rede no supermercado.
const nomeCopia = (dono: string) => `kr-catalogo-${dono}`;

export function leCopia(dono: string): Tabelas | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(nomeCopia(dono)) ?? "null");
    // Um aparelho pode ter uma cópia de antes de haver desenhos.
    return guardado && { desenhos: [], ...guardado };
  } catch {
    return null;
  }
}

export function guardaCopia(dono: string, t: Tabelas) {
  try {
    localStorage.setItem(nomeCopia(dono), JSON.stringify(t));
  } catch {
    // Sem espaço ou em modo privado: o painel funciona na mesma, só não abre sem rede.
  }
}

export const apagaCopia = (dono: string) => localStorage.removeItem(nomeCopia(dono));

// ---------- fotos ----------
export const caminhoMini = (caminho: string) => caminho.replace(/(\.\w+)$/, "-mini$1");

export const urlFoto = (caminho: string) => `${SUPABASE_URL}/storage/v1/object/public/latas/${caminho}`;

// ---------- texto ----------
export const numeroArquivo = (n: number) => String(n).padStart(3, "0");

/** "Mango Loco", ou "Mango Loco, Edição Japão" quando não é a original. */
export const nomeLata = (l: Pick<Lata, "produto" | "nome">) =>
  l.nome.toLowerCase() === "original" ? l.produto : `${l.produto}, ${l.nome}`;

export function mensagemErro(erro: unknown) {
  const { message = "", code = "" } = (erro ?? {}) as { message?: string; code?: string };
  if (message.includes("lata_repetida")) return "Já tens uma lata com esta marca, este nome e esta edição.";
  if (message.includes("lata_inexistente")) return "Esta lata já não existe.";
  if (code === "23505") return "Já existe uma marca ou um produto com esse nome.";
  if (code === "42501") return "Esta conta não tem permissão para gravar.";
  if (/fetch|network|load failed/i.test(message)) return "Sem ligação. Nada foi gravado: tenta outra vez.";
  if (message.startsWith("A foto já não")) return message;
  return `Não deu para gravar. ${message}`.trim();
}
