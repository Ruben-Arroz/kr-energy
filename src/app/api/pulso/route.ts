import { pede, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

/** Uma leitura pequena à base de dados. O plano grátis da Supabase pausa projetos sem uso. */
export async function GET() {
  try {
    const r = await pede("/rest/v1/marcas?select=id&limit=1");
    await r.arrayBuffer();
    return vazio(r.ok ? 204 : 502);
  } catch {
    return vazio(502);
  }
}
