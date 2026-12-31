/** Texto de um campo, ou null se estiver vazio. */
export function texto(dados: FormData, nome: string) {
  return String(dados.get(nome) ?? "").trim() || null;
}

/** Aceita vírgula decimal. Devolve undefined se não for um número. */
export function numero(dados: FormData, nome: string) {
  const t = texto(dados, nome);
  if (t === null) return null;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Mililitros, sem decimais. Undefined se não for um tamanho possível para uma lata. */
export function volume(dados: FormData, nome: string) {
  const n = numero(dados, nome);
  return n === null || (n !== undefined && Number.isInteger(n) && n >= 50 && n <= 3000) ? n : undefined;
}

/** Só algarismos, sem os espaços que vêm impressos na lata. Undefined se não tiver 8 a 14. */
export function codigo(dados: FormData, nome: string) {
  const t = texto(dados, nome)?.replace(/[\s-]/g, "");
  if (!t) return null;
  return /^\d{8,14}$/.test(t) ? t : undefined;
}
