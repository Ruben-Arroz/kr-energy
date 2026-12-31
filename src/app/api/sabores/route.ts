import { confere, MAXIMO_NO_SITE } from "@/components/latas/latas";
import { cofreAberto, comCofre, pede, resposta, sessaoDe, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

const CHAVE = "site/sabores";
const JSON_ = { "Content-Type": "application/json" };

/** As latas que o dono escolheu para o site. Não depende da base de dados estar acordada. */
export async function GET() {
  try {
    const guardado = await cofreAberto()?.get(CHAVE, "stream");
    return resposta(guardado ?? "[]", 200, { ...JSON_, "Cache-Control": "public, max-age=60" });
  } catch (e) {
    console.error("sabores:", e);
    return resposta("[]", 200, JSON_);
  }
}

/** Passa para o site o que está marcado como publicado no estúdio. */
export const POST = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const campos = "id,publicado";
    const r = await pede(
      `/rest/v1/desenhos?select=${campos}&owner_id=eq.${dono}&publicado=not.is.null&order=ordem,id`,
      sessaoDe(pedido),
    );
    if (!r.ok) return vazio(502);
    const linhas = (await r.json()) as { id: number; publicado: object }[];
    const latas = linhas.map((l) => confere({ ...l.publicado, id: `d${l.id}` })).filter((l) => l !== null);
    if (!latas.length || latas.length !== linhas.length || latas.length > MAXIMO_NO_SITE) return vazio(422);
    await cofre.put(CHAVE, JSON.stringify(latas));
    return resposta(JSON.stringify({ latas: latas.length }), 200, JSON_);
  });
