import type { Metadata } from "next";
import { Colecao } from "@/components/colecao/colecao";

export const metadata: Metadata = {
  title: "A minha coleção",
  description: "Uma coleção de latas de bebidas energéticas, na prateleira e à escala umas das outras.",
};

export default function PaginaColecao() {
  return <Colecao />;
}
