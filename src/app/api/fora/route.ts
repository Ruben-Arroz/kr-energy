import { resposta, soMembros, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

const FOTO_MAXIMA = 12_000_000;
const PAGINA_MAXIMA = 1_500_000;
const IMAGEM = /^image\/(jpeg|png|webp|avif|gif)\b/;

/** Só endereços https de sites públicos, na porta normal e sem credenciais. */
function publico(texto: string, base?: string) {
  try {
    const u = new URL(texto, base);
    const nome = u.hostname.toLowerCase();
    const mau =
      u.protocol !== "https:" ||
      u.port ||
      u.username ||
      u.password ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(nome) ||
      /\.(local|internal|localhost|test|home|lan)$/.test(nome);
    return mau ? null : u.href;
  } catch {
    return null;
  }
}

async function inicio(r: Response) {
  const leitor = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  let texto = "";
  while (texto.length < PAGINA_MAXIMA) {
    const { done, value } = await leitor.read();
    if (done) return texto;
    texto += value;
  }
  void leitor.cancel();
  return texto;
}

const limpa = (s: string) =>
  s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("\\/", "/").trim();

/** Da página de uma loja: o nome, o código de barras e as fotos do produto. */
function ficha(html: string, endereco: string) {
  const meta = (nome: string) => {
    const etiqueta = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${nome}["'][^>]*>`, "i"))?.[0];
    return limpa(etiqueta?.match(/content=["']([^"']+)/i)?.[1] ?? "");
  };
  const candidatas = [
    meta("og:image"),
    meta("twitter:image"),
    ...[...html.matchAll(/"image"\s*:\s*\[?\s*"([^"]+)"/g)].map((m) => limpa(m[1])),
  ];
  const fotos = candidatas.map((c) => c && publico(c, endereco)).filter((c) => !!c);
  return {
    nome: meta("og:title").slice(0, 160),
    codigo: html.match(/"(?:gtin\d*|ean)"\s*:\s*"?(\d{8,14})\b/i)?.[1] ?? null,
    fotos: [...new Set(fotos)].slice(0, 4),
  };
}

/**
 * Vai buscar a foto ou a página que o dono indicou. O browser não o pode fazer sozinho, porque a
 * maior parte das lojas não autoriza outros sites a ler as suas imagens.
 */
export const GET = (pedido: Request) =>
  soMembros(pedido, async () => {
    const endereco = publico(new URL(pedido.url).searchParams.get("url") ?? "");
    if (!endereco) return vazio(400);
    const r = await fetch(endereco, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; catalogo-latas/1.0)", Accept: "image/*,text/html;q=0.9" },
      signal: AbortSignal.timeout(15_000),
    });
    const tipo = r.headers.get("Content-Type") ?? "";
    if (!r.ok || !r.body || !publico(r.url || endereco)) return vazio(424);
    if (IMAGEM.test(tipo)) {
      if (Number(r.headers.get("Content-Length") ?? 0) > FOTO_MAXIMA) return vazio(413);
      return resposta(r.body, 200, { "Content-Type": tipo });
    }
    if (!tipo.startsWith("text/html")) return vazio(415);
    return resposta(JSON.stringify(ficha(await inicio(r), r.url || endereco)), 200, { "Content-Type": "application/json" });
  });
