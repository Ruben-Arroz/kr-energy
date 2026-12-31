import { atualizaColecao, atualizaSabores, comCofre, resposta, sessaoDe, vazio, type Cofre } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

const LIMITE = 5_000_000;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

async function lista(cofre: Cofre, prefix: string) {
  const chaves: { nome: string; dados: unknown }[] = [];
  let cursor: string | undefined;
  do {
    const r = await cofre.list({ prefix, cursor });
    chaves.push(...r.keys.map((k) => ({ nome: k.name.slice(prefix.length), dados: k.metadata })));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return chaves;
}

/** Sem parâmetros, a lista do que está guardado. Com ?dia=, a cópia desse dia. */
export const GET = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const dia = new URL(pedido.url).searchParams.get("dia");
    if (dia !== null) {
      const copia = DIA.test(dia) ? await cofre.get(`dados/${dono}/${dia}`, "stream") : null;
      return copia ? resposta(copia, 200, { "Content-Type": "application/gzip" }) : vazio(404);
    }
    const [dados, fotos, [pulso]] = await Promise.all([
      lista(cofre, `dados/${dono}/`),
      lista(cofre, `fotos/${dono}/`),
      lista(cofre, "pulso"),
    ]);
    // pulso: a última leitura automática da base de dados (ver trabalhador.js)
    return resposta(JSON.stringify({ dados, fotos: fotos.map((f) => f.nome), pulso: pulso?.dados ?? null }), 200, {
      "Content-Type": "application/json",
    });
  });

/** Guarda a cópia de hoje, já comprimida. A última do dia substitui as anteriores desse dia. */
export const POST = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    if (Number(pedido.headers.get("Content-Length") ?? 0) > LIMITE) return vazio(413);
    const corpo = await pedido.arrayBuffer();
    if (corpo.byteLength > LIMITE) return vazio(413);
    const inicio = new Uint8Array(corpo, 0, Math.min(2, corpo.byteLength));
    if (inicio[0] !== 0x1f || inicio[1] !== 0x8b) return vazio(415);
    const latas = Number(pedido.headers.get("X-Latas"));
    if (!Number.isInteger(latas) || latas < 0) return vazio(400);
    const em = new Date().toISOString();
    await cofre.put(`dados/${dono}/${em.slice(0, 10)}`, corpo, { metadata: { em, latas } });
    // Mudou alguma coisa no painel: as páginas públicas acompanham
    const paginas = [atualizaColecao(), atualizaSabores(cofre, dono, sessaoDe(pedido), true)];
    for (const p of await Promise.allSettled(paginas)) if (p.status === "rejected") console.error(p.reason);
    return vazio(204);
  });
