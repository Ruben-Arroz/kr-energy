"use client";

import { useEffect, useState } from "react";
import type { Lata } from "@/components/latas/latas";

// Uma só placa gráfica para todas as miniaturas: os browsers não deixam abrir muitas ao mesmo tempo.
type Pose = { w?: number; h?: number; prateleira?: boolean };
type Fotografo = { retrato: (l: Lata, pose: Pose) => HTMLCanvasElement; fecha: () => void };
let fotografo: Promise<Fotografo> | undefined;
let descanso: ReturnType<typeof setTimeout> | undefined;
let fila: Promise<unknown> = Promise.resolve();
const feitos = new Map<string, string>();

async function abre(): Promise<Fotografo> {
  const [{ cria }, { preparaLetras }] = await Promise.all([
    import("@/components/latas/cena-estudio"),
    import("@/components/latas/letras"),
  ]);
  await preparaLetras();
  return cria(document.createElement("canvas"), () => {}, { fixa: true });
}

function fotografa(lata: Lata, pose: Pose): Promise<string> {
  const chave = JSON.stringify([{ ...lata, id: "" }, pose]);
  const pronto = feitos.get(chave);
  if (pronto) return Promise.resolve(pronto);
  const minha = fila.then(async () => {
    clearTimeout(descanso);
    const f = await (fotografo ??= abre());
    const foto = f.retrato(lata, pose).toDataURL("image/webp", 0.85);
    feitos.set(chave, foto);
    descanso = setTimeout(() => {
      fotografo = undefined;
      f.fecha();
    }, 4000);
    // Deixa o ecrã respirar entre duas latas
    await new Promise((r) => setTimeout(r));
    return foto;
  });
  fila = minha.catch(() => {
    fotografo = undefined;
  });
  return minha;
}

type Props = {
  lata: Lata;
  className?: string;
  /** De frente e à escala das outras, para estarem lado a lado. */
  prateleira?: boolean;
};

export function Retrato({ lata, className = "", prateleira = false }: Props) {
  const [foto, setFoto] = useState("");
  useEffect(() => {
    let ativo = true;
    fotografa(lata, prateleira ? { w: 160, h: 366, prateleira } : {}).then(
      (f) => ativo && setFoto(f),
      (e) => console.warn("sem miniatura:", e),
    );
    return () => {
      ativo = false;
    };
  }, [lata, prateleira]);
  return (
    <span className={`block shrink-0 overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- desenhada aqui mesmo */}
      {foto && <img src={foto} alt="" className="size-full object-contain" />}
    </span>
  );
}
