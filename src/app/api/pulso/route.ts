import { atualizaColecao, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

/**
 * Uma leitura à base de dados de vez em quando. O plano grátis da Supabase pausa projetos sem uso.
 * Aproveita para deixar a página da coleção em dia.
 */
export async function GET() {
  try {
    await atualizaColecao();
    return vazio(204);
  } catch (e) {
    console.error(e);
    return vazio(502);
  }
}
