"use client";

import { ClipboardPaste, ImageUp, Link2, Search } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { caminhoMini, mensagemErro, urlFoto, type FotoLata, type Lata } from "@/lib/catalogo";
import { apagaFoto, juntaFoto } from "@/lib/foto";
import { descarregaFoto, fotosDoLink, type Sugestao } from "@/lib/procura-fotos";
import { supabase } from "@/lib/supabase";
import { usePainel } from "./painel";
import { Botao, Campo, Erro } from "./pecas";
import { ListaFotos, SugestoesFotos } from "./sugestoes-fotos";

export function Fotos({ lata }: { lata: Lata }) {
  const { dono, recarrega } = usePainel();
  const ficheiro = useRef<HTMLInputElement>(null);
  const [origem, setOrigem] = useState("");
  const [erro, setErro] = useState("");
  const [estado, setEstado] = useState("");
  const [aApagar, setAApagar] = useState<number | null>(null);
  const [doLink, setDoLink] = useState<Sugestao[]>([]);
  const [aProcurar, setAProcurar] = useState(!lata.fotos.length);

  async function faz(nome: string, tarefa: () => Promise<void>) {
    setErro("");
    setEstado(nome);
    try {
      await tarefa();
      await recarrega();
    } catch (e) {
      setErro(mensagemErro(e));
    }
    setEstado("");
  }

  function envia(imagens: Blob[]) {
    const link = origem.trim();
    if (link && !/^https?:\/\/\S+$/.test(link)) return setErro("O link tem de começar por http:// ou https://.");
    if (!imagens.length) return setErro("Não há nenhuma imagem copiada.");
    void faz("A enviar", async () => {
      for (const imagem of imagens) await juntaFoto(lata, dono, imagem, link || null);
      setOrigem("");
    });
  }

  const guarda = (s: Sugestao) =>
    faz("A guardar a foto", async () => {
      await juntaFoto(lata, dono, await descarregaFoto(s), s.pagina);
      setAProcurar(false);
      setDoLink([]);
      setOrigem("");
    });

  const colou = useEffectEvent((ev: ClipboardEvent) => {
    const imagens = [...(ev.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!imagens.length || estado) return;
    ev.preventDefault();
    envia(imagens);
  });
  useEffect(() => {
    const aoColar = (ev: ClipboardEvent) => colou(ev);
    document.addEventListener("paste", aoColar);
    return () => document.removeEventListener("paste", aoColar);
  }, []);

  async function cola() {
    try {
      const itens = await navigator.clipboard.read();
      const imagens = await Promise.all(
        itens.flatMap((i) => {
          const tipo = i.types.find((t) => t.startsWith("image/"));
          return tipo ? [i.getType(tipo)] : [];
        }),
      );
      envia(imagens);
    } catch {
      setErro("O browser não deixou ler a imagem copiada. No PC, usa Ctrl+V.");
    }
  }

  const primeira = (foto: FotoLata) =>
    faz("A mudar", async () => {
      const { error } = await supabase()
        .from("fotos")
        .update({ ordem: lata.fotos[0].ordem - 1 })
        .eq("id", foto.id);
      if (error) throw error;
    });

  return (
    <div className="grid gap-4">
      {lata.fotos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {lata.fotos.map((f, i) => (
            <li key={f.id} className="grid content-start gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- já vem reduzida */}
              <img
                src={urlFoto(caminhoMini(f.caminho))}
                alt={`Foto ${i + 1}`}
                loading="lazy"
                className="aspect-3/4 w-full rounded-xl bg-white object-contain"
              />
              {aApagar === f.id ? (
                <div className="grid grid-cols-2 gap-2">
                  <Botao estilo="perigo" className="min-h-12 px-2" disabled={!!estado} onClick={() => faz("A apagar", () => apagaFoto(f))}>
                    Apagar
                  </Botao>
                  <Botao estilo="leve" className="min-h-12 px-2" onClick={() => setAApagar(null)}>
                    Não
                  </Botao>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-3 text-[15px]">
                  {i === 0 ? (
                    <span className="grid min-h-11 content-center font-semibold">Principal</span>
                  ) : (
                    <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => primeira(f)}>
                      Pôr em primeiro
                    </button>
                  )}
                  <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => setAApagar(f.id)}>
                    Apagar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {aProcurar ? (
        <SugestoesFotos
          lata={lata}
          ocupado={!!estado}
          escolhe={guarda}
        />
      ) : (
        <Botao estilo="leve" disabled={!!estado} onClick={() => setAProcurar(true)}>
          <Search aria-hidden size={22} /> Procurar outra na internet
        </Botao>
      )}
      <form
        className="grid gap-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (origem.trim()) void faz("A abrir o link", async () => setDoLink(await fotosDoLink(origem.trim())));
        }}
      >
        <Campo
          rotulo="Link de uma loja ou de uma imagem"
          type="url"
          inputMode="url"
          enterKeyHint="go"
          placeholder="https://"
          value={origem}
          onChange={(e) => {
            setOrigem(e.target.value);
            setDoLink([]);
          }}
          ajuda="Também fica guardado como origem, se a seguir escolheres ou colares uma foto."
        />
        <Botao type="submit" estilo="leve" disabled={!!estado || !origem.trim()}>
          <Link2 aria-hidden size={22} /> Buscar foto deste link
        </Botao>
      </form>
      {doLink.length > 0 && <ListaFotos fotos={doLink} ocupado={!!estado} escolhe={guarda} />}
      <input
        ref={ficheiro}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const escolhidos = [...(e.target.files ?? [])];
          e.target.value = "";
          if (escolhidos.length) envia(escolhidos);
        }}
      />
      <div className="grid grid-cols-2 gap-3">
        <Botao estilo="leve" className="px-3" disabled={!!estado} onClick={() => ficheiro.current?.click()}>
          <ImageUp aria-hidden size={22} /> Escolher
        </Botao>
        <Botao estilo="leve" className="px-3" disabled={!!estado} onClick={cola}>
          <ClipboardPaste aria-hidden size={22} /> Colar
        </Botao>
      </div>
      {estado && <p role="status">{estado}</p>}
      <Erro>{erro}</Erro>
    </div>
  );
}
