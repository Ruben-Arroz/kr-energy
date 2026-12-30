import type { Lata } from "./catalogo";

export type Sugestao = { codigo: string; nome: string; quantidade: string; mini: string; grande: string; pagina: string };

const CAMPOS = "code,product_name,brands,quantity,image_front_url";
const IMAGENS = "https://images.openfoodfacts.org/";
const MAXIMO = 12;

type Produto = { code?: string; product_name?: string; quantity?: string; image_front_url?: string };

function paraSugestao(p: Produto): Sugestao | null {
  const foto = p.image_front_url ?? "";
  // O endereço vem de fora: só serve se for mesmo do sítio das imagens, e no formato esperado.
  if (!p.code || !/^\d{4,24}$/.test(p.code) || !foto.startsWith(IMAGENS) || !/\.400\.jpg$/.test(foto)) return null;
  return {
    codigo: p.code,
    nome: p.product_name || "Sem nome",
    quantidade: p.quantity ?? "",
    mini: foto,
    grande: foto.replace(/\.400\.jpg$/, ".full.jpg"),
    pagina: `https://world.openfoodfacts.org/product/${p.code}`,
  };
}

async function le<T>(endereco: string): Promise<T | null> {
  const r = await fetch(endereco, { signal: AbortSignal.timeout(12_000), credentials: "omit" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`pesquisa: ${r.status}`);
  return r.json() as Promise<T>;
}

/** O que se escreve numa pesquisa: "Monster Mango Loco Japão". */
export const pedidoDe = (l: Pick<Lata, "marca" | "produto" | "nome">) =>
  [l.produto.toLowerCase().startsWith(l.marca.toLowerCase()) ? "" : l.marca, l.produto, l.nome === "Original" ? "" : l.nome]
    .filter(Boolean)
    .join(" ");

/** Procura no Open Food Facts, uma base aberta. Primeiro pelo código de barras, depois pelo nome. */
export async function procuraFotos(texto: string, codigo: string | null): Promise<Sugestao[]> {
  const q = new URLSearchParams({ q: texto, page_size: "40", fields: CAMPOS });
  const [peloCodigo, peloNome] = await Promise.allSettled([
    codigo
      ? le<{ product?: Produto }>(`https://world.openfoodfacts.org/api/v2/product/${codigo}?fields=${CAMPOS}`)
      : Promise.resolve(null),
    le<{ hits?: Produto[] }>(`https://search.openfoodfacts.org/search?${q}`),
  ]);
  if (peloNome.status === "rejected" && peloCodigo.status === "rejected") throw peloNome.reason;
  const achados = [
    peloCodigo.status === "fulfilled" ? peloCodigo.value?.product : undefined,
    ...((peloNome.status === "fulfilled" && peloNome.value?.hits) || []),
  ];
  const unicos = new Map<string, Sugestao>();
  for (const p of achados) {
    const s = p && paraSugestao(p);
    if (s && !unicos.has(s.codigo)) unicos.set(s.codigo, s);
  }
  if (!unicos.size && peloNome.status === "rejected") throw peloNome.reason;
  return [...unicos.values()].slice(0, MAXIMO);
}

export async function descarregaFoto(s: Sugestao) {
  // A grande pode demorar muito. Ao fim de 15 segundos serve a pequena, que já está no ecrã.
  for (const endereco of [s.grande, s.mini]) {
    try {
      const r = await fetch(endereco, { signal: AbortSignal.timeout(15_000), credentials: "omit" });
      if (r.ok) return await r.blob();
    } catch {}
  }
  throw new Error("A foto já não está disponível. Escolhe outra.");
}

export const noGoogle = (texto: string) =>
  `https://www.google.com/search?${new URLSearchParams({ q: `${texto} can energy drink`, udm: "2" })}`;
