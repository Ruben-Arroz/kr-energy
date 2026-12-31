import { confere, LATAS, type Lata } from "@/components/latas/latas";
import type { Desenho, Versao } from "./catalogo";
import { chama } from "./chama";
import { supabase } from "./supabase";

export type Opiniao = NonNullable<Desenho["opiniao"]>;
export const OPINIOES: Record<Opiniao, string> = { gosto: "Gosto", talvez: "Talvez", nao: "Não" };

/** O desenho em curso. Se algum dia o formato mudar e este não servir, volta ao de origem. */
export const rascunhoDe = (d: Desenho): Lata => ({ ...(confere(d.rascunho) ?? LATAS[0]), id: `d${d.id}` });

/** A que está no site, se estiver. */
export function publicadaDe(d: Desenho): Lata | null {
  const lata = confere(d.publicado);
  return lata && { ...lata, id: `d${d.id}` };
}

/** Com que começa um desenho novo. */
export const EM_BRANCO: Lata = { ...LATAS[0], nome: "Sem nome", sabor: "", texto: "" };

/** O mesmo limite da tabela desenhos. */
export const MAXIMO_DE_VERSOES = 20;

const GUARDA_AO_ABRIR = 5;

/** Junta às versões uma que ninguém mandou guardar. Nunca apaga uma guardada à mão. */
export function guardaSozinha(versoes: Versao[], lata: Lata | null, sozinha: NonNullable<Versao["sozinha"]>): Versao[] {
  if (!lata || igual(lata, EM_BRANCO) || versoes.some((v) => igual(v.lata, lata))) return versoes;
  const cheias = versoes.length >= MAXIMO_DE_VERSOES;
  const aMais = sozinha === "abrir" && versoes.filter((v) => v.sozinha === "abrir").length >= GUARDA_AO_ABRIR;
  const sai = aMais || cheias ? versoes.findLastIndex((v) => (aMais ? v.sozinha === "abrir" : v.sozinha)) : -1;
  if (cheias && sai < 0) return versoes;
  return [{ em: new Date().toISOString(), lata, sozinha }, ...versoes.filter((_, i) => i !== sai)];
}

// A base de dados devolve os campos por outra ordem, por isso comparam-se depois de conferidos.
export const igual = (a: unknown, b: unknown) =>
  JSON.stringify({ ...confere(a), id: "" }) === JSON.stringify({ ...confere(b), id: "" });
export type Situacao = "fora" | "igual" | "mudou";
export const situacao = (d: Desenho, rascunho: unknown = d.rascunho): Situacao =>
  !d.publicado ? "fora" : igual(rascunho, d.publicado) ? "igual" : "mudou";
export const SITUACOES: Record<Situacao, string> = {
  fora: "Só no estúdio",
  igual: "No site",
  mudou: "No site, com mudanças por publicar",
};

const tabela = () => supabase().from("desenhos");

/** Devolve quando ficou gravado. */
export async function muda(id: number, campos: Partial<Omit<Desenho, "id">>) {
  const { data, error } = await tabela().update(campos).eq("id", id).select("atualizado_em").single();
  if (error) throw error;
  return data.atualizado_em as string;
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
