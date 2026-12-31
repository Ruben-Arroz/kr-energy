import { confere, LATAS, type Lata } from "@/components/latas/latas";
import type { Desenho } from "./catalogo";
import { chama } from "./chama";
import { supabase } from "./supabase";

export type Opiniao = NonNullable<Desenho["opiniao"]>;
export const OPINIOES: Record<Opiniao, string> = { gosto: "Gosto", talvez: "Talvez", nao: "Não" };

/** O desenho em curso. Se algum dia o formato mudar e este não servir, volta ao de origem. */
export const rascunhoDe = (d: Desenho): Lata => ({ ...(confere(d.rascunho) ?? LATAS[0]), id: `d${d.id}` });

// A base de dados devolve os campos por outra ordem, por isso comparam-se depois de conferidos.
const igual = (a: unknown, b: unknown) => JSON.stringify(confere(a)) === JSON.stringify(confere(b));
export type Situacao = "fora" | "igual" | "mudou";
export const situacao = (d: Desenho, rascunho: unknown = d.rascunho): Situacao =>
  !d.publicado ? "fora" : igual({ ...(rascunho as object), id: "" }, { ...(d.publicado as object), id: "" }) ? "igual" : "mudou";
export const SITUACOES: Record<Situacao, string> = {
  fora: "Só no estúdio",
  igual: "No site",
  mudou: "No site, com mudanças por publicar",
};

const tabela = () => supabase().from("desenhos");

export async function muda(id: number, campos: Partial<Omit<Desenho, "id">>) {
  const { error } = await tabela().update(campos).eq("id", id);
  if (error) throw error;
}

export async function cria(lata: Lata, ordem: number, publicado: Lata | null = null) {
  const { data, error } = await tabela().insert({ rascunho: lata, publicado, ordem }).select("id").single();
  if (error) throw error;
  return data.id as number;
}

/** Todas ou nenhuma. */
export async function criaVarias(latas: Lata[]) {
  const { error } = await tabela().insert(latas.map((l, ordem) => ({ rascunho: l, publicado: l, ordem })));
  if (error) throw error;
}

/** Muda a ordem no site. Se ele não atualizar, volta à que lá está. */
export async function ordena(desenhos: Desenho[]) {
  const mudam = desenhos.map((d, i) => ({ d, i })).filter(({ d, i }) => d.ordem !== i);
  try {
    await Promise.all(mudam.map(({ d, i }) => muda(d.id, { ordem: i })));
    await atualizaSite();
  } catch (e) {
    await Promise.all(mudam.map(({ d }) => muda(d.id, { ordem: d.ordem })));
    throw e;
  }
}

export async function apaga(id: number) {
  const { error } = await tabela().delete().eq("id", id);
  if (error) throw error;
}

/** Copia para o site o que está marcado como publicado. Demora até um minuto a notar-se. */
export const atualizaSite = () => chama("/api/sabores", { method: "POST" });

/** Põe, muda ou tira do site. Se o site não atualizar, o estúdio volta a dizer o que lá está. */
export async function publica(d: Desenho, publicado: Lata | null) {
  await muda(d.id, { publicado });
  try {
    await atualizaSite();
  } catch (e) {
    await muda(d.id, { publicado: d.publicado });
    throw e;
  }
}

/** Guarda neste browser as latas para ver a página inicial antes de publicar. */
export const guardaPrevia = (latas: Lata[]) => localStorage.setItem("kr-previa", JSON.stringify(latas));
