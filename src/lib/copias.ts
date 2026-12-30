import type { Tabelas } from "./catalogo";
import { supabase } from "./supabase";

export type CopiaGuardada = { nome: string; dados: { em: string; latas: number } };
type Guardado = { dados: CopiaGuardada[]; fotos: string[] };

const marca = (dono: string) => `kr-copia-${dono}`;
const nomeFoto = (caminho: string) => caminho.slice(caminho.lastIndexOf("/") + 1);

async function chama(caminho: string, opcoes: RequestInit = {}) {
  const { data } = await supabase().auth.getSession();
  const r = await fetch(caminho, {
    ...opcoes,
    headers: { ...opcoes.headers, Authorization: `Bearer ${data.session?.access_token ?? ""}` },
  });
  if (!r.ok) throw new Error(`cópia: ${r.status}`);
  return r;
}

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
    // Uma coleção vazia não substitui nada: ou ainda não começou, ou houve um azar.
    if (tabelas.variantes.length) {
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
    }
    localStorage.setItem(marca(dono), atual);
  } finally {
    aCorrer = false;
  }
}

export const esqueceCopia = (dono: string) => localStorage.removeItem(marca(dono));
