"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/ui/logo";
import { GOOGLE_CLIENT_ID, supabase } from "@/lib/supabase";
import { Erro, Titulo } from "./pecas";

type Google = {
  accounts: {
    id: {
      initialize: (o: {
        client_id: string;
        nonce: string;
        callback: (r: { credential: string }) => void;
      }) => void;
      renderButton: (onde: HTMLElement, o: Record<string, string | number>) => void;
    };
  };
};

let guiao: Promise<Google> | undefined;

/** Botão oficial da Google. Só é descarregado quando este ecrã aparece. */
function carregaGoogle() {
  guiao ??= new Promise<Google>((ok, falha) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => ok((window as unknown as { google: Google }).google);
    s.onerror = () => {
      s.remove();
      guiao = undefined;
      falha(new Error("sem google"));
    };
    document.head.append(s);
  });
  return guiao;
}

const hexadecimal = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** Número de uso único: a Google assina o resumo e a Supabase confirma-o com o original. */
async function criaNonce() {
  const nonce = hexadecimal(crypto.getRandomValues(new Uint8Array(32)));
  const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  return { nonce, resumo: hexadecimal(new Uint8Array(resumo)) };
}

export function Entrar() {
  const lugar = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function mostra() {
      const [google, { nonce, resumo }] = await Promise.all([carregaGoogle(), criaNonce()]);
      if (!ativo || !lugar.current) return;
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: resumo,
        callback: async ({ credential }) => {
          setErro("");
          setOcupado(true);
          const { error } = await supabase().auth.signInWithIdToken({ provider: "google", token: credential, nonce });
          if (error) setErro(`A Google confirmou a conta, mas a entrada falhou. ${error.message}`);
          setOcupado(false);
        },
      });
      google.accounts.id.renderButton(lugar.current, {
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "left",
        locale: "pt-PT",
        width: Math.min(400, lugar.current.clientWidth),
      });
    }
    mostra().catch(() => ativo && setErro("Não deu para carregar o botão da Google. Confirma a ligação e volta a abrir a página."));
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <div className="grid gap-5">
      <Logo variante="icone" className="h-16 w-auto justify-self-start" />
      <Titulo>Entrar</Titulo>
      <p>Usa a tua conta Google. Se for a primeira vez, a conta aqui é criada na mesma altura.</p>
      <div ref={lugar} className="min-h-11" />
      {ocupado && <p role="status">A entrar</p>}
      <Erro>{erro}</Erro>
      <p className="text-[15px] text-tinta/70">Só guardamos o teu nome, o e-mail e a foto de perfil que a Google nos envia.</p>
    </div>
  );
}
