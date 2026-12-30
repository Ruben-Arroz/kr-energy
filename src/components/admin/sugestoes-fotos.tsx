"use client";

import { ExternalLink, Search } from "lucide-react";
import { useEffect, useEffectEvent, useState, type SubmitEvent } from "react";
import type { Lata } from "@/lib/catalogo";
import { noGoogle, pedidoDe, procuraFotos, type Sugestao } from "@/lib/procura-fotos";
import { Botao, Campo, Erro } from "./pecas";

type Props = {
  lata: Lata;
  ocupado: boolean;
  escolhe: (s: Sugestao) => void;
};

/** Fotos encontradas na internet. Nada é gravado até se tocar numa. */
export function SugestoesFotos({ lata, ocupado, escolhe }: Props) {
  const [texto, setTexto] = useState(() => pedidoDe(lata));
  const [achadas, setAchadas] = useState<Sugestao[]>();
  const [aProcurar, setAProcurar] = useState(true);
  const [erro, setErro] = useState("");

  const pede = () =>
    procuraFotos(texto.trim(), lata.codigo_barras)
      .then(setAchadas, () => setErro("Não deu para procurar fotos. Confirma a ligação e tenta outra vez."))
      .finally(() => setAProcurar(false));

  // Procura logo ao abrir, sem esperar por um toque.
  const primeira = useEffectEvent(() => void pede());
  useEffect(() => primeira(), []);

  return (
    <div className="grid gap-3">
      <form
        className="grid gap-3"
        onSubmit={(ev: SubmitEvent<HTMLFormElement>) => {
          ev.preventDefault();
          if (!texto.trim()) return;
          setErro("");
          setAProcurar(true);
          void pede();
        }}
      >
        <Campo rotulo="Procurar foto na internet" value={texto} onChange={(e) => setTexto(e.target.value)} enterKeyHint="search" />
        <Botao type="submit" estilo="leve" disabled={aProcurar || ocupado}>
          <Search aria-hidden size={22} /> {aProcurar ? "A procurar" : "Procurar"}
        </Botao>
      </form>
      <Erro>{erro}</Erro>
      {achadas && !aProcurar && (
        <p role="status">
          {achadas.length ? "Toca na que é igual à tua. Confirma o desenho: às vezes vem outra edição." : "Nenhuma foto com este nome."}
        </p>
      )}
      {!!achadas?.length && (
        <ul className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
          {achadas.map((s) => (
            <li key={s.codigo}>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => escolhe(s)}
                className="grid w-full cursor-pointer gap-1.5 rounded-xl text-left disabled:cursor-default disabled:opacity-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- vem de fora, já em tamanho pequeno */}
                <img
                  src={s.mini}
                  alt=""
                  loading="lazy"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  className="aspect-3/4 w-full rounded-xl bg-white object-contain"
                />
                <span className="line-clamp-2 text-[15px] leading-tight wrap-anywhere">
                  {[s.nome, s.quantidade].filter(Boolean).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[15px] text-tinta/75">
        As sugestões vêm do Open Food Facts e são quase todas tiradas por pessoas em casa. Para uma foto melhor,{" "}
        <a
          href={noGoogle(texto)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4"
        >
          procura no Google <ExternalLink aria-hidden size={16} />
        </a>
        , copia a imagem e carrega em Colar.
      </p>
    </div>
  );
}
