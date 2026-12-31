import { useState } from "react";
import { Campo } from "./pecas";

export const ERRO_VOLUME = "O tamanho é em mililitros, sem vírgulas: 250, 330, 500.";
const COMUNS = [250, 330, 355, 500];

/** Tamanho da lata, com os mais comuns a um toque. É o que a põe à escala na página pública. */
export function CampoVolume({ inicial }: { inicial?: number | null }) {
  const [valor, setValor] = useState(inicial ? String(inicial) : "");
  return (
    <div className="grid gap-2.5">
      <Campo rotulo="Tamanho em ml" name="volume" inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value)} />
      <div role="group" aria-label="Tamanhos mais comuns" className="grid grid-cols-4 gap-2">
        {COMUNS.map((ml) => (
          <button
            key={ml}
            type="button"
            aria-pressed={valor === String(ml)}
            onClick={() => setValor(String(ml))}
            className="min-h-12 cursor-pointer rounded-lg border-2 border-tinta/20 bg-white font-semibold tabular-nums aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-papel"
          >
            {ml}
          </button>
        ))}
      </div>
    </div>
  );
}
