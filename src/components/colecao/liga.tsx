import type { ComponentProps } from "react";

export const CASA = "/colecao";

/** Diz às animações o que aconteceu, para a lata voar para o sítio certo (globals.css). */
export type Movimento = "abrir" | "fechar" | "anterior" | "seguinte" | "arrumar";
export type Vai = (destino: string, movimento: Movimento) => void;

/** Uma ligação a sério (abre num separador novo, copia-se), mas que não recarrega a página. */
export const Liga = ({ vai, movimento, ...resto }: ComponentProps<"a"> & { vai: Vai; movimento: Movimento }) => (
  <a
    {...resto}
    onClick={(ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
      ev.preventDefault();
      vai(ev.currentTarget.href, movimento);
    }}
  />
);
