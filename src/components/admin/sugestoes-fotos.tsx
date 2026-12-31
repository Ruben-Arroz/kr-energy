"use client";

import { ExternalLink, Search } from "lucide-react";
import { useEffect, useEffectEvent, useState, type SubmitEvent } from "react";
import type { Lata } from "@/lib/catalogo";
import { fotosDeLoja, noGoogle, pedidoDe, procuraFotos, type Sugestao } from "@/lib/procura-fotos";
import { Botao, Campo, Erro } from "./pecas";

type ListaProps = { fotos: Sugestao[]; ocupado: boolean; escolhe: (s: Sugestao) => void };

/** Nada é gravado até se tocar numa. */
export function ListaFotos({ fotos, ocupado, escolhe }: ListaProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
      {fotos.map((s) => {
        const legenda = [s.nome, s.quantidade].filter(Boolean).join(", ");
        return (
          <li key={s.codigo}>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => escolhe(s)}
              aria-label={`Guardar esta foto${legenda ? `: ${legenda}` : ""}`}
              className="grid w-full cursor-pointer gap-1.5 rounded-xl text-left transition-transform active:scale-[0.98] disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- vem de fora, já em tamanho pequeno */}
              <img
                src={s.mini}
                alt=""
                loading="lazy"
                {...(!s.porFora && { crossOrigin: "anonymous" })}
                referrerPolicy="no-referrer"
                className="aspect-3/4 w-full rounded-xl bg-white object-contain"
              />
              {legenda && <span className="line-clamp-2 text-[15px] leading-tight wrap-anywhere">{legenda}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type Props = { lata: Lata; ocupado: boolean; escolhe: (s: Sugestao) => void };

/** Primeiro as fotos de loja, que respondem logo. As da base aberta juntam-se quando chegarem. */
export function SugestoesFotos({ lata, ocupado, escolhe }: Props) {
  const [texto, setTexto] = useState(() => pedidoDe(lata));
  const [loja, setLoja] = useState(() => fotosDeLoja(pedidoDe(lata), lata.codigo_barras));
  const [caseiras, setCaseiras] = useState<Sugestao[]>();
  const [aProcurar, setAProcurar] = useState(true);
  const [erro, setErro] = useState("");

  const pede = () =>
    procuraFotos(texto.trim(), lata.codigo_barras)
      .then(setCaseiras, () => setErro("O Open Food Facts não respondeu. Tenta mais tarde ou cola um link."))
      .finally(() => setAProcurar(false));

  // Procura logo ao abrir, sem esperar por um toque.
  const primeira = useEffectEvent(() => void pede());
  useEffect(() => primeira(), []);

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-3"
        onSubmit={(ev: SubmitEvent<HTMLFormElement>) => {
          ev.preventDefault();
          if (!texto.trim()) return;
          setErro("");
          setCaseiras(undefined);
          setLoja(fotosDeLoja(texto, null));
          setAProcurar(true);
          void pede();
        }}
      >
        <Campo rotulo="Procurar foto na internet" value={texto} onChange={(e) => setTexto(e.target.value)} enterKeyHint="search" />
        <Botao type="submit" estilo="leve" disabled={aProcurar || ocupado}>
          <Search aria-hidden size={22} /> {aProcurar ? "A procurar" : "Procurar"}
        </Botao>
      </form>
      {loja.length > 0 && (
        <section className="grid gap-2">
          <h3 className="font-semibold">Fotos de loja</h3>
          <ListaFotos fotos={loja} ocupado={ocupado} escolhe={escolhe} />
        </section>
      )}
      <section className="grid gap-2" aria-live="polite">
        {(aProcurar || caseiras) && <h3 className="font-semibold">Fotos caseiras, do Open Food Facts</h3>}
        {aProcurar && <p>A procurar. Pode demorar uns segundos.</p>}
        {!!caseiras?.length && <ListaFotos fotos={caseiras} ocupado={ocupado} escolhe={escolhe} />}
        {caseiras && !caseiras.length && <p>Nenhuma com este nome.</p>}
        <Erro>{erro}</Erro>
      </section>
      <p className="text-[15px] text-tinta/75">
        Toca na que é igual à tua. Se não estiver aqui,{" "}
        <a
          href={noGoogle(texto)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4"
        >
          procura no Google <ExternalLink aria-hidden size={16} />
        </a>{" "}
        e cola em baixo o link da página ou a imagem.
      </p>
    </div>
  );
}
