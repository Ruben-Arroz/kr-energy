"use client";

import { useSyncExternalStore } from "react";

const CHAVE = "kr-primeiros-passos";
// Novos passos só no fim: o que já foi feito está guardado pela posição
const PASSOS = [
  "Procura “mango” em Na loja",
  "Lê o código de uma lata que tenhas em casa",
  "Adiciona essa lata e escolhe a foto",
  "Diz em que prateleira está",
  "No Estúdio, roda uma lata até veres a tampa",
  "Marca Gosto, Talvez ou Não em cada desenho",
  "Baralha uma lata no Estúdio e depois volta à do site",
  "Abre a tua coleção pública e toca numa lata",
];

const ouve = (avisa: () => void) => {
  window.addEventListener("storage", avisa);
  window.addEventListener(CHAVE, avisa);
  return () => {
    window.removeEventListener("storage", avisa);
    window.removeEventListener(CHAVE, avisa);
  };
};
const le = () => localStorage.getItem(CHAVE) ?? "";

/** Lista do que experimentar primeiro. Fica marcada neste aparelho. */
export function PrimeirosPassos() {
  const feitos = new Set(useSyncExternalStore(ouve, le, () => "").split(",").filter(Boolean));
  const muda = (i: number) => {
    const novos = new Set(feitos);
    if (!novos.delete(String(i))) novos.add(String(i));
    localStorage.setItem(CHAVE, [...novos].join());
    window.dispatchEvent(new Event(CHAVE));
  };
  return (
    <section className="grid gap-5 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-18 lg:py-20">
      <div>
        <h2 className="font-titulo text-[26px] leading-tight font-bold [font-stretch:110%]">Para experimentar primeiro</h2>
        <p className="mt-2 text-tinta/75" role="status">
          {feitos.size === PASSOS.length ? "Está tudo experimentado." : `${feitos.size} de ${PASSOS.length} feitos.`}
        </p>
      </div>
      <ul className="border-t border-tinta/20">
        {PASSOS.map((passo, i) => (
          <li key={passo} className="border-b border-tinta/20">
            <label className="flex min-h-15 cursor-pointer items-center gap-4 text-[18px]">
              <input type="checkbox" className="size-6 shrink-0 accent-tinta" checked={feitos.has(String(i))} onChange={() => muda(i)} />
              <span className={feitos.has(String(i)) ? "text-tinta/60 line-through" : ""}>{passo}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
