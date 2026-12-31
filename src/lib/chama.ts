import { supabase } from "./supabase";

/** Pedido às rotas privadas do site, com a sessão de quem está no painel. */
export async function chama(caminho: string, opcoes: RequestInit = {}) {
  const { data } = await supabase().auth.getSession();
  const r = await fetch(caminho, {
    ...opcoes,
    headers: { ...opcoes.headers, Authorization: `Bearer ${data.session?.access_token ?? ""}` },
  });
  if (!r.ok) throw Object.assign(new Error(`${caminho.split("?")[0]}: ${r.status}`), { status: r.status });
  return r;
}
