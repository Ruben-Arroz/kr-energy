import { atualizaColecao, colecaoGuardada, resposta, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

/** A coleção que toda a gente pode ver. Com ?agora vem direta da base de dados, sem esperar por caches. */
export async function GET(pedido: Request) {
  const agora = new URL(pedido.url).searchParams.has("agora");
  try {
    const guardada = agora ? null : await colecaoGuardada();
    return resposta(guardada ?? (await atualizaColecao()), 200, {
      "Content-Type": "application/json",
      "Cache-Control": agora ? "no-store" : "public, max-age=60",
    });
  } catch (e) {
    console.error(e);
    return vazio(502);
  }
}
