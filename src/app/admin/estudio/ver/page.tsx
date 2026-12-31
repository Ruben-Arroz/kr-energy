"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Editor } from "@/components/admin/estudio/editor";
import { usePainel } from "@/components/admin/painel";
import { LigacaoBotao, Titulo } from "@/components/admin/pecas";

export default function Ver() {
  const id = Number(useSearchParams().get("id"));
  const { tabelas, atualizado } = usePainel();
  const [pronto, setPronto] = useState(atualizado);
  if (atualizado && !pronto) setPronto(true);
  // A cópia guardada no aparelho pode estar atrasada. Mexer nela gravava por cima do mais recente.
  if (!pronto) return <main>A ir buscar o desenho. Só abre com ligação à internet.</main>;

  const d = tabelas.desenhos.find((x) => x.id === id);
  if (!d) {
    return (
      <main className="grid justify-items-start gap-5">
        <Titulo>Este desenho já não existe</Titulo>
        <LigacaoBotao href="/admin/estudio">Voltar ao estúdio</LigacaoBotao>
      </main>
    );
  }
  return <Editor key={d.id} d={d} />;
}
