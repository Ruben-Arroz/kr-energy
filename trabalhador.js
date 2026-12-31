// Entrada na Cloudflare: o site feito pelo OpenNext, mais a tarefa com hora marcada.
import site from "./.open-next/worker.js";

export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js";

const entrada = {
  fetch: site.fetch,
  async scheduled(_evento, env, ctx) {
    const r = await site.fetch(new Request("https://krenergy.pt/api/pulso"), env, ctx);
    // Fica registado, para se ver no painel se a tarefa anda mesmo a correr
    await env.COPIAS?.put("pulso", "", { metadata: { em: new Date().toISOString(), ok: r.ok } });
    if (!r.ok) throw new Error(`pulso falhou: ${r.status}`);
  },
};

export default entrada;
