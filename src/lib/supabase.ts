import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export const configurado = Boolean(SUPABASE_URL && chave && GOOGLE_CLIENT_ID);

/** Ao fechar a página, os browsers cortam os pedidos a meio, menos os que levam keepalive. Só o aceitam nos pequenos. */
const envia: typeof fetch = (url, opcoes) => {
  const corpo = opcoes?.body;
  return fetch(url, { ...opcoes, keepalive: document.hidden && typeof corpo === "string" && corpo.length < 30_000 });
};

let cliente: SupabaseClient | undefined;

/** Só no browser. A sessão fica guardada no aparelho. */
export function supabase() {
  cliente ??= createClient(SUPABASE_URL, chave, { global: { fetch: envia } });
  return cliente;
}
