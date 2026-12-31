"use client";

import { useSearchParams } from "next/navigation";
import { Editor } from "@/components/admin/estudio/editor";
import { usePainel } from "@/components/admin/painel";
import { LigacaoBotao, Titulo } from "@/components/admin/pecas";

export default function Ver() {
  const id = Number(useSearchParams().get("id"));
  const d = usePainel().tabelas.desenhos.find((x) => x.id === id);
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
