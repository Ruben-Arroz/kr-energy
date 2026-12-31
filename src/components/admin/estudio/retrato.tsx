"use client";

import { useEffect, useState } from "react";
import type { Lata } from "@/components/latas/latas";

// Uma só placa gráfica para todas as miniaturas: os browsers não deixam abrir muitas ao mesmo tempo.
type Fotografo = { retrato: (l: Lata) => HTMLCanvasElement; fecha: () => void };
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
  const tela = document.createElement("canvas");
  // Tem de estar na página para ter tamanho
  tela.style.cssText = "position:fixed;left:-9999px;top:0;width:150px;height:200px;visibility:hidden";
  document.body.append(tela);
  const cena = cria(tela, () => {}, { fixa: true });
  return {
    retrato: cena.retrato,
    fecha() {
      cena.fecha();
      tela.remove();
    },
  };
}

function fotografa(lata: Lata): Promise<string> {
  const chave = JSON.stringify(lata);
  const pronto = feitos.get(chave);
  if (pronto) return Promise.resolve(pronto);
  const minha = fila.then(async () => {
    clearTimeout(descanso);
    const f = await (fotografo ??= abre());
    const foto = f.retrato(lata).toDataURL("image/webp", 0.85);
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

export function Retrato({ lata, className = "" }: { lata: Lata; className?: string }) {
  const [foto, setFoto] = useState("");
  useEffect(() => {
    let ativo = true;
    fotografa(lata).then(
      (f) => ativo && setFoto(f),
      (e) => console.warn("sem miniatura:", e),
    );
    return () => {
      ativo = false;
    };
  }, [lata]);
  return (
    <span className={`block shrink-0 overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- desenhada aqui mesmo */}
      {foto && <img src={foto} alt="" className="size-full object-contain" />}
    </span>
  );
}
