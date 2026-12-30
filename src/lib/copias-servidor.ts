import { getCloudflareContext } from "@opennextjs/cloudflare";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Pedido à Supabase com a sessão de quem chamou, ou como visitante. */
export const pede = (caminho: string, sessao?: string, opcoes: RequestInit = {}) =>
  fetch(`${SUPABASE}${caminho}`, {
    ...opcoes,
    headers: {
      apikey: CHAVE,
      "Content-Type": "application/json",
      ...(sessao && { Authorization: `Bearer ${sessao}` }),
    },
    signal: AbortSignal.timeout(10_000),
  });

export const resposta = (corpo: BodyInit | null, status = 200, cabecalhos: Record<string, string> = {}) =>
  new Response(corpo, { status, headers: { "Cache-Control": "no-store", ...cabecalhos } });
export const vazio = (status: number) => resposta(null, status);

/**
 * Id do dono, se o pedido trouxer a sessão de um membro. É a base de dados que valida a
 * assinatura e a lista de membros: só depois disso é que o conteúdo da sessão merece confiança.
 */
async function membro(pedido: Request) {
  const sessao = /^Bearer ([\w-]+\.([\w-]+)\.[\w-]+)$/.exec(pedido.headers.get("Authorization") ?? "");
  if (!sessao) return null;
  const r = await pede("/rest/v1/rpc/sou_membro", sessao[1], { method: "POST", body: "{}" });
  if (!r.ok || (await r.json()) !== true) return null;
  const { sub } = JSON.parse(Buffer.from(sessao[2], "base64url").toString()) as { sub: string };
  return /^[0-9a-f-]{36}$/.test(sub) ? sub : null;
}

export type Cofre = {
  get: (chave: string, tipo: "stream") => Promise<ReadableStream | null>;
  put: (chave: string, valor: ArrayBuffer, opcoes?: { metadata: unknown }) => Promise<void>;
  list: (o: { prefix: string; cursor?: string }) => Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
};

/** Só corre a tarefa para membros, e com o espaço das cópias disponível. */
export async function comCofre(pedido: Request, tarefa: (cofre: Cofre, dono: string) => Promise<Response>) {
  try {
    const dono = await membro(pedido);
    if (!dono) return vazio(401);
    const cofre = (getCloudflareContext().env as { COPIAS?: Cofre }).COPIAS;
    return cofre ? await tarefa(cofre, dono) : vazio(503);
  } catch (e) {
    console.error("cópia:", e);
    return vazio(502);
  }
}
