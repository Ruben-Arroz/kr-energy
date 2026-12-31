"use client";

import Link from "next/link";
import { addTransitionType, startTransition, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Logo } from "@/components/ui/logo";
import { arruma, ARRUMACOES, filtra, type Arrumacao, type LataPublica } from "@/lib/colecao";
import e from "./colecao.module.css";
import { Estante } from "./estante";
import { UmaLata } from "./uma-lata";
import { CASA, Liga, type Vai } from "./liga";

async function pede(): Promise<LataPublica[]> {
  // Do painel chega-se com ?agora, para ver logo o que se acabou de mudar
  const agora = new URLSearchParams(location.search).has("agora");
  const r = await fetch(`/api/colecao${agora ? "?agora" : ""}`, { signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`coleção: ${r.status}`);
  return r.json();
}

export function Colecao() {
  // O browser pede as latas ao ler a página, sem esperar pelo código. Fica aqui, e não em page.tsx,
  // porque de lá o Next também as mandava pedir na página inicial.
  preload("/api/colecao", { as: "fetch", crossOrigin: "anonymous" });
  const [latas, setLatas] = useState<LataPublica[]>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    pede().then(
      (l) => ativo && setLatas(l),
      () => ativo && setFalhou(true),
    );
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  return (
    <div className={e.pagina}>
      <header className={e.cabecalho}>
        <Link href="/" aria-label="KR Energy, início">
          <Logo variante="icone" className={e.simbolo} />
        </Link>
        <nav aria-label="Site">
          <Link href="/">As latas KR</Link>
        </nav>
      </header>
      {latas ? (
        <Vista latas={latas} />
      ) : falhou ? (
        <main className={e.aviso}>
          <h1>A coleção não abriu</h1>
          <p>Pode ser da ligação à internet. As latas continuam na prateleira.</p>
          <button
            type="button"
            className={e.botao}
            onClick={() => {
              setFalhou(false);
              setTentativa((t) => t + 1);
            }}
          >
            Tentar outra vez
          </button>
        </main>
      ) : (
        <main className={e.espera} aria-busy="true">
          <p role="status">A arrumar as latas</p>
        </main>
      )}
      <noscript>
        <p className={e.aviso}>Esta página precisa de JavaScript para mostrar as latas.</p>
      </noscript>
    </div>
  );
}

const slugNoEndereco = () => location.pathname.split("/")[2] ?? "";

/** Só aparece no browser, já com as latas: por isso pode ler logo o endereço. */
function Vista({ latas }: { latas: LataPublica[] }) {
  const [slug, setSlug] = useState(slugNoEndereco);
  const [por, setPor] = useState<Arrumacao>(() => {
    const pedida = new URLSearchParams(location.search).get("por") ?? "";
    return pedida in ARRUMACOES ? (pedida as Arrumacao) : "marca";
  });
  const [pedido, setPedido] = useState("");
  // Onde a prateleira ficou, para voltar ao mesmo sítio
  const deixada = useRef({ altura: 0, slug: "" });

  useEffect(() => {
    const aoRecuar = () => setSlug(slugNoEndereco());
    addEventListener("popstate", aoRecuar);
    return () => removeEventListener("popstate", aoRecuar);
  }, []);

  const vai: Vai = (destino, movimento) => {
    if (movimento === "abrir") deixada.current.altura = scrollY;
    history.pushState(null, "", destino);
    startTransition(() => {
      addTransitionType(movimento);
      setSlug(slugNoEndereco());
    });
  };

  const mudaArrumacao = (nova: Arrumacao) => {
    const endereco = new URL(location.href);
    if (nova === "marca") endereco.searchParams.delete("por");
    else endereco.searchParams.set("por", nova);
    history.replaceState(null, "", endereco);
    startTransition(() => {
      addTransitionType("arrumar");
      setPor(nova);
    });
  };

  const grupos = arruma(filtra(latas, pedido), por, latas);
  if (!slug) {
    return (
      <Estante
        latas={latas}
        grupos={grupos}
        por={por}
        mudaPor={mudaArrumacao}
        pedido={pedido}
        mudaPedido={setPedido}
        vai={vai}
        deixada={deixada}
      />
    );
  }

  const lata = latas.find((l) => l.slug === slug);
  if (!lata) {
    return (
      <main className={e.aviso}>
        <h1>Esta lata não está na coleção</h1>
        <p>O endereço pode ter mudado.</p>
        <Liga vai={vai} movimento="fechar" href={CASA} className={e.botao}>
          Ver a coleção
        </Liga>
      </main>
    );
  }
  // As vizinhas são as da prateleira, na ordem em que ela está arrumada
  const fila = grupos.flatMap((g) => g.latas);
  const ordem = fila.includes(lata) ? fila : arruma(latas, por).flatMap((g) => g.latas);
  const i = ordem.indexOf(lata);
  return (
    <UmaLata
      lata={lata}
      anterior={ordem[i - 1]}
      seguinte={ordem[i + 1]}
      vai={vai}
      aoAbrir={() => {
        deixada.current.slug = lata.slug;
      }}
    />
  );
}
