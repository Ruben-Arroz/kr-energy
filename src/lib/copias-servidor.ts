import { getCloudflareContext } from "@opennextjs/cloudflare";
import { confere, MAXIMO_NO_SITE } from "@/components/latas/latas";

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

const SESSAO = /^Bearer ([\w-]+\.([\w-]+)\.[\w-]+)$/;
export const sessaoDe = (pedido: Request) => SESSAO.exec(pedido.headers.get("Authorization") ?? "")?.[1];

/**
 * Id do dono, se o pedido trouxer a sessão de um membro. É a base de dados que valida a
 * assinatura e a lista de membros: só depois disso é que o conteúdo da sessão merece confiança.
 */
async function membro(pedido: Request) {
  const sessao = SESSAO.exec(pedido.headers.get("Authorization") ?? "");
  if (!sessao) return null;
  const r = await pede("/rest/v1/rpc/sou_membro", sessao[1], { method: "POST", body: "{}" });
  if (!r.ok || (await r.json()) !== true) return null;
  const { sub } = JSON.parse(Buffer.from(sessao[2], "base64url").toString()) as { sub: string };
  return /^[0-9a-f-]{36}$/.test(sub) ? sub : null;
}

export type Cofre = {
  get: ((chave: string, tipo: "stream") => Promise<ReadableStream | null>) &
    ((chave: string, tipo: "text") => Promise<string | null>);
  put: (chave: string, valor: ArrayBuffer | string, opcoes?: { metadata: unknown }) => Promise<void>;
  list: (o: { prefix: string; cursor?: string }) => Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
};

export function cofreAberto() {
  try {
    return (getCloudflareContext().env as { COPIAS?: Cofre }).COPIAS;
  } catch {
    // Em next dev não há Cloudflare
    return undefined;
  }
}

const COLECAO = "site/colecao";
export const colecaoGuardada = () => cofreAberto()?.get(COLECAO, "stream");

/**
 * Lê da base de dados o que é público e deixa-o fora dela, para a página da coleção abrir depressa
 * e continuar no ar mesmo que a base de dados esteja parada. Só grava se mudou alguma coisa.
 */
export async function atualizaColecao() {
  const r = await pede("/rest/v1/rpc/colecao_publica", undefined, { method: "POST", body: "{}" });
  if (!r.ok) throw new Error(`coleção: ${r.status}`);
  const nova = await r.text();
  const cofre = cofreAberto();
  // Há um máximo de gravações por dia. Se acabar, quem pediu a coleção recebe-a na mesma.
  if (cofre && (await cofre.get(COLECAO, "text")) !== nova) await cofre.put(COLECAO, nova).catch((e) => console.error(e));
  return nova;
}

const SABORES = "site/sabores";
export const saboresGuardados = () => cofreAberto()?.get(SABORES, "stream");

/**
 * Passa para o site as latas publicadas no estúdio. Devolve quantas são, ou null se não servirem.
 * Com seMudou não gasta uma gravação à toa, mas a leitura pode vir um minuto atrasada.
 */
export async function atualizaSabores(cofre: Cofre, dono: string, sessao: string | undefined, seMudou = false) {
  const r = await pede(
    `/rest/v1/desenhos?select=id,publicado&owner_id=eq.${dono}&publicado=not.is.null&order=ordem,id`,
    sessao,
  );
  if (!r.ok) throw new Error(`sabores: ${r.status}`);
  const linhas = (await r.json()) as { id: number; publicado: object }[];
  const latas = linhas.map((l) => confere({ ...l.publicado, id: `d${l.id}` })).filter((l) => l !== null);
  if (!latas.length || latas.length !== linhas.length || latas.length > MAXIMO_NO_SITE) return null;
  const novas = JSON.stringify(latas);
  if (!seMudou || (await cofre.get(SABORES, "text")) !== novas) await cofre.put(SABORES, novas);
  return latas.length;
}

/** Corre a tarefa só para membros. */
export async function soMembros(pedido: Request, tarefa: (dono: string) => Promise<Response>) {
  try {
    const dono = await membro(pedido);
    return dono ? await tarefa(dono) : vazio(401);
  } catch (e) {
    console.error(new URL(pedido.url).pathname, e);
    return vazio(502);
  }
}

/** Só corre a tarefa para membros, e com o espaço das cópias disponível. */
export const comCofre = (pedido: Request, tarefa: (cofre: Cofre, dono: string) => Promise<Response>) =>
  soMembros(pedido, async (dono) => {
    const cofre = cofreAberto();
    return cofre ? tarefa(cofre, dono) : vazio(503);
  });
