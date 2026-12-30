import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export const configurado = Boolean(SUPABASE_URL && chave && GOOGLE_CLIENT_ID);

let cliente: SupabaseClient | undefined;

/** Só no browser. A sessão fica guardada no aparelho. */
export function supabase() {
  cliente ??= createClient(SUPABASE_URL, chave);
  return cliente;
}
