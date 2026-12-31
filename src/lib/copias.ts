import { caminhoMini, type Tabelas } from "./catalogo";
import { chama } from "./chama";
import { miniDe } from "./foto";
import { supabase } from "./supabase";

export type CopiaGuardada = { nome: string; dados: { em: string; latas: number } };
type Guardado = { dados: CopiaGuardada[]; fotos: string[]; pulso: { em: string; ok: boolean } | null };

const marca = (dono: string) => `kr-copia-${dono}`;
const nomeFoto = (caminho: string) => caminho.slice(caminho.lastIndexOf("/") + 1);

const passaPor = (dados: Blob, tubo: CompressionStream | DecompressionStream) =>
  new Response(dados.stream().pipeThrough(tubo));

async function resumo(texto: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const listaCopias = async () => (await (await chama("/api/copia")).json()) as Guardado;

export async function descarregaCopia(dia: string) {
  const comprimida = await (await chama(`/api/copia?dia=${dia}`)).blob();
  return passaPor(comprimida, new DecompressionStream("gzip")).blob();
}

let aCorrer = false;

/** Guarda fora da Supabase o que mudou desde a última cópia: os dados e as fotos novas. */
export async function copiaSeMudou(dono: string, tabelas: Tabelas) {
  const texto = JSON.stringify(tabelas);
  const atual = await resumo(texto);
  if (aCorrer || localStorage.getItem(marca(dono)) === atual) return;
  aCorrer = true;
  try {
    // Uma coleção vazia não substitui uma cópia com latas: pode ter havido um azar.
    const vazia = !tabelas.variantes.length;
    if (vazia && (!tabelas.desenhos.length || (await listaCopias()).dados.some((c) => c.dados.latas > 0))) return;
    const corpo = await passaPor(new Blob([texto]), new CompressionStream("gzip")).blob();
    await chama("/api/copia", {
      method: "POST",
      body: corpo,
      headers: { "Content-Type": "application/gzip", "X-Latas": String(tabelas.variantes.length) },
    });
    const { fotos } = await listaCopias();
    const guardadas = new Set(fotos);
    const novas = tabelas.fotos.map((f) => nomeFoto(f.caminho)).filter((nome) => !guardadas.has(nome));
    let falhas = 0;
    for (const nome of novas) await chama(`/api/copia/foto?nome=${nome}`, { method: "POST" }).catch(() => falhas++);
    // Sem a marca, tenta outra vez da próxima vez que o painel abrir.
    if (falhas) throw new Error(`cópia: ${falhas} fotos por guardar`);
    localStorage.setItem(marca(dono), atual);
  } finally {
    aCorrer = false;
  }
}

export const esqueceCopia = (dono: string) => localStorage.removeItem(marca(dono));

export type Reposto = {
  latas: number;
  /** Apagadas e entretanto registadas outra vez: ficam como estão. */
  repetidas: number;
  unidades: number;
  desenhos: number;
  fotos: number;
  falhas: number;
};

/**
 * Junta o que está na cópia e já não está na base de dados: linhas e ficheiros das fotos.
 * Nunca muda nem apaga o que existe.
 */
export async function repoeCopia(dono: string, dia: string, conta: (feitas: number, todas: number) => void): Promise<Reposto> {
  const copia = JSON.parse(await (await descarregaCopia(dia)).text()) as Tabelas;
  const { data, error } = await supabase().rpc("repor_copia", { p_copia: copia });
  if (error) throw error;

  // Só as fotos que a base de dados usa agora
  const pasta = supabase().storage.from("latas");
  const existentes = new Set<string>();
  for (;;) {
    const { data: lista, error: erroLista } = await pasta.list(dono, { limit: 1000, offset: existentes.size });
    if (erroLista) throw erroLista;
    lista.forEach((f) => existentes.add(f.name));
    if (lista.length < 1000) break;
  }
  const { data: usadas, error: erroFotos } = await supabase().from("fotos").select("caminho").eq("owner_id", dono);
  if (erroFotos) throw erroFotos;
  const emFalta = (usadas as { caminho: string }[]).filter(
    ({ caminho }) => !existentes.has(nomeFoto(caminho)) || !existentes.has(nomeFoto(caminhoMini(caminho))),
  );
  let falhas = 0;
  for (const [i, { caminho }] of emFalta.entries()) {
    conta(i, emFalta.length);
    try {
      const foto = await (await chama(`/api/copia/foto?nome=${nomeFoto(caminho)}`)).blob();
      const opcoes = { contentType: foto.type, cacheControl: "31536000", upsert: true };
      const envios = await Promise.all([
        pasta.upload(caminho, foto, opcoes),
        pasta.upload(caminhoMini(caminho), await miniDe(foto), opcoes),
      ]);
      if (envios.some((e) => e.error)) falhas++;
    } catch {
      falhas++;
    }
  }
  const { variantes: latas, repetidas, unidades, desenhos } = data as Record<string, number>;
  return { latas, repetidas, unidades, desenhos, fotos: emFalta.length - falhas, falhas };
}
