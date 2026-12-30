"use client";

import { X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { eCodigo } from "@/lib/procura";
import { Botao } from "./pecas";

const FORMATOS = ["ean_13", "ean_8", "upc_a", "upc_e"] as const;
type Detetor = { detect: (origem: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type ClasseNativa = { new (o: { formats: readonly string[] }): Detetor; getSupportedFormats: () => Promise<string[]> };

/** O Chrome do Android traz leitor próprio. Nos outros (iPhone incluído) descarrega-se um. */
async function criaDetetor(): Promise<Detetor> {
  const Nativo = (window as { BarcodeDetector?: ClasseNativa }).BarcodeDetector;
  if (Nativo && (await Nativo.getSupportedFormats()).includes("ean_13")) return new Nativo({ formats: FORMATOS });
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  const ficheiro = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href;
  prepareZXingModule({ overrides: { locateFile: () => ficheiro } });
  return new BarcodeDetector({ formats: [...FORMATOS] });
}

function explica(erro: unknown) {
  const nome = erro instanceof Error ? erro.name : "";
  if (nome === "NotAllowedError") return "O browser não tem autorização para usar a câmara. Podes dá-la nas definições do site.";
  if (nome === "NotFoundError") return "Este aparelho não tem câmara.";
  return "Não deu para abrir a câmara. Escreve o código à mão.";
}

export function Leitor({ aoLer, fechar }: { aoLer: (codigo: string) => void; fechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState("");
  const leu = useEffectEvent((codigo: string) => {
    navigator.vibrate?.(60);
    aoLer(codigo);
  });

  useEffect(() => {
    janela.current?.showModal();
    const imagem = video.current!;
    let camara: MediaStream | undefined;
    let espera: ReturnType<typeof setTimeout>;
    let ativo = true;

    async function comeca() {
      camara = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (!ativo) return camara.getTracks().forEach((t) => t.stop());
      imagem.srcObject = camara;
      await imagem.play();
      const detetor = await criaDetetor();
      const tenta = async () => {
        if (!ativo) return;
        const codigo = (await detetor.detect(imagem).catch(() => [])).map((l) => l.rawValue).find(eCodigo);
        if (!ativo) return;
        if (codigo) return leu(codigo);
        espera = setTimeout(tenta, 120);
      };
      await tenta();
    }
    comeca().catch((e) => ativo && setErro(explica(e)));

    return () => {
      ativo = false;
      clearTimeout(espera);
      camara?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <dialog
      ref={janela}
      onClose={fechar}
      aria-label="Ler código de barras"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-tinta text-papel"
    >
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      {!erro && (
        <div aria-hidden className="absolute inset-x-8 top-1/2 h-40 -translate-y-1/2 rounded-2xl border-4 border-papel" />
      )}
      <div className="absolute inset-x-0 bottom-0 grid gap-4 bg-tinta px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p role={erro ? "alert" : undefined} className="text-center">
          {erro || "Aponta ao código de barras da lata"}
        </p>
        <Botao className="bg-papel text-tinta" onClick={fechar}>
          <X aria-hidden size={22} /> Fechar
        </Botao>
      </div>
    </dialog>
  );
}
