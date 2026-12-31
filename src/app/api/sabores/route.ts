import { atualizaSabores, comCofre, resposta, saboresGuardados, sessaoDe, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

const JSON_ = { "Content-Type": "application/json" };

/** As latas que o dono escolheu para o site. Não depende da base de dados estar acordada. */
export async function GET() {
  try {
    const guardado = await saboresGuardados();
    return resposta(guardado ?? "[]", 200, { ...JSON_, "Cache-Control": "public, max-age=60" });
  } catch (e) {
    console.error("sabores:", e);
    return resposta("[]", 200, JSON_);
  }
}

/** Passa para o site o que está marcado como publicado no estúdio. */
export const POST = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const latas = await atualizaSabores(cofre, dono, sessaoDe(pedido));
    return latas ? resposta(JSON.stringify({ latas }), 200, JSON_) : vazio(422);
  });
