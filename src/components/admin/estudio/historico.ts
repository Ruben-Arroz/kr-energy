import { useReducer } from "react";

type Estado<T> = { agora: T; antes: T[]; depois: T[]; grupo: string; quando: number };
type Passo<T> = { tipo: "muda"; valor: T; grupo: string; quando: number } | { tipo: "anula" } | { tipo: "refaz" };

const MAXIMO = 100;
/** Arrastar uma cor ou escrever um nome são dezenas de mudanças seguidas. Contam como uma. */
const JUNTA_ATE = 900;

function passo<T>(e: Estado<T>, p: Passo<T>): Estado<T> {
  if (p.tipo === "anula") {
    if (!e.antes.length) return e;
    return { agora: e.antes.at(-1)!, antes: e.antes.slice(0, -1), depois: [e.agora, ...e.depois], grupo: "", quando: 0 };
  }
  if (p.tipo === "refaz") {
    if (!e.depois.length) return e;
    return { agora: e.depois[0], antes: [...e.antes, e.agora], depois: e.depois.slice(1), grupo: "", quando: 0 };
  }
  const continua = p.grupo !== "" && p.grupo === e.grupo && p.quando - e.quando < JUNTA_ATE;
  return {
    agora: p.valor,
    antes: continua ? e.antes : [...e.antes, e.agora].slice(-MAXIMO),
    depois: [],
    grupo: p.grupo,
    quando: p.quando,
  };
}

/** Um valor que se pode anular e refazer. aoMudar recebe sempre o que passou a valer. */
export function useHistorico<T>(inicial: () => T, aoMudar: (v: T) => void) {
  const [e, da] = useReducer(passo<T>, null, () => ({ agora: inicial(), antes: [], depois: [], grupo: "", quando: 0 }));
  const vai = (tipo: "anula" | "refaz", valor: T) => () => {
    da({ tipo });
    aoMudar(valor);
  };
  return {
    agora: e.agora,
    muda(valor: T, grupo = "") {
      da({ tipo: "muda", valor, grupo, quando: performance.now() });
      aoMudar(valor);
    },
    /** O mesmo, mas para o que já veio gravado. */
    recebe: (valor: T) => da({ tipo: "muda", valor, grupo: "", quando: 0 }),
    anula: e.antes.length ? vai("anula", e.antes.at(-1)!) : undefined,
    refaz: e.depois.length ? vai("refaz", e.depois[0]) : undefined,
  };
}
