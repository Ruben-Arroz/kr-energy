"use client";

import type { Session } from "@supabase/supabase-js";
import { CircleUserRound, CupSoda, Library, Plus, ScanSearch } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { carregaTabelas, guardaCopia, juntaLatas, leCopia, type Desenho, type Lata, type Tabelas } from "@/lib/catalogo";
import { copiaSeMudou } from "@/lib/copias";
import { configurado, supabase } from "@/lib/supabase";
import { Entrar } from "./entrar";
import { Botao, Erro, Titulo } from "./pecas";

type Pedido = { texto: string; codigo: string };
type Contexto = {
  dono: string;
  email: string;
  tabelas: Tabelas;
  latas: Lata[];
  /** Falso quando se está a ver a cópia guardada no aparelho. */
  atualizado: boolean;
  recarrega: () => Promise<void>;
  /** Mostra já o que mudou num desenho. Não grava. */
  mudaDesenho: (id: number, campos: Partial<Desenho>) => void;
  /** Fica aqui para a pesquisa não se perder ao abrir uma lata e voltar. */
  pedido: Pedido;
  mudaPedido: (p: Pedido) => void;
};

const PainelContexto = createContext<Contexto | null>(null);

export function usePainel() {
  const c = use(PainelContexto);
  if (!c) throw new Error("usePainel fora do painel");
  return c;
}

const Centro = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto grid min-h-dvh max-w-md content-center gap-5 px-5 py-10">{children}</main>
);

/** Porta do painel: login, confirmação de acesso e só depois as páginas. */
export default function Painel({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>();

  useEffect(() => {
    if (!configurado) return;
    const { data } = supabase().auth.onAuthStateChange((_evento, nova) => setSessao(nova));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configurado) {
    return (
      <Centro>
        <Titulo>Painel por configurar</Titulo>
        <p>Falta preencher as variáveis públicas desta publicação. Estão listadas em .env.example.</p>
      </Centro>
    );
  }
  if (sessao === undefined) return <Centro>A abrir</Centro>;
  if (!sessao) {
    return (
      <Centro>
        <Entrar />
      </Centro>
    );
  }
  return (
    <Catalogo key={sessao.user.id} dono={sessao.user.id} email={sessao.user.email ?? ""}>
      {children}
    </Catalogo>
  );
}

function Catalogo({ dono, email, children }: { dono: string; email: string; children: ReactNode }) {
  // O estúdio e o guião aproveitam o ecrã do computador
  const largo = /^\/admin\/(estudio|guia)/.exec(usePathname())?.[1];
  const [tabelas, setTabelas] = useState(() => leCopia(dono));
  const [atualizado, setAtualizado] = useState(false);
  const [problema, setProblema] = useState<"acesso" | "ligacao" | null>(null);
  const [falhas, setFalhas] = useState(0);
  const [pedido, mudaPedido] = useState<Pedido>({ texto: "", codigo: "" });

  const recarrega = useCallback(async () => {
    // A biblioteca insiste durante uns segundos antes de desistir. O aviso não pode esperar por isso.
    const demora = setTimeout(() => leCopia(dono) && setProblema((p) => p ?? "ligacao"), 2500);
    try {
      const [novas, membro] = await Promise.all([carregaTabelas(dono), supabase().rpc("sou_membro")]);
      if (membro.error) throw membro.error;
      if (!membro.data) return setProblema("acesso");
      setTabelas(novas);
      guardaCopia(dono, novas);
      setAtualizado(true);
      setProblema(null);
    } catch {
      setAtualizado(false);
      setProblema("ligacao");
      setFalhas((n) => n + 1);
    } finally {
      clearTimeout(demora);
    }
  }, [dono]);

  const mudaDesenho = useCallback(
    (id: number, campos: Partial<Desenho>) =>
      setTabelas((t) => t && { ...t, desenhos: t.desenhos.map((d) => (d.id === id ? { ...d, ...campos } : d)) }),
    [],
  );

  useEffect(() => {
    // Ao voltar à app, apanha o que tenha sido mudado noutro aparelho.
    const aoVoltar = () => {
      if (document.visibilityState === "visible") void recarrega();
    };
    aoVoltar();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
    };
  }, [recarrega]);

  // Com pouca rede, o browser nem sempre avisa quando ela volta
  useEffect(() => {
    if (!falhas) return;
    const espera = setTimeout(recarrega, 10_000);
    return () => clearTimeout(espera);
  }, [falhas, recarrega]);

  // Cópia de segurança, uns segundos depois da última mudança. Se falhar, tenta na próxima.
  useEffect(() => {
    if (!tabelas || !atualizado) return;
    const espera = setTimeout(() => copiaSeMudou(dono, tabelas).catch((e) => console.warn(e)), 4000);
    return () => clearTimeout(espera);
  }, [dono, tabelas, atualizado]);

  const latas = useMemo(() => (tabelas ? juntaLatas(tabelas) : []), [tabelas]);
  const valor = useMemo(
    () => (tabelas ? { dono, email, tabelas, latas, atualizado, recarrega, mudaDesenho, pedido, mudaPedido } : null),
    [dono, email, tabelas, latas, atualizado, recarrega, mudaDesenho, pedido],
  );

  if (problema === "acesso") {
    return (
      <Centro>
        <Titulo>Conta criada</Titulo>
        <p>Entraste como {email}. Por agora, só o dono da coleção pode usar o painel.</p>
        <Botao onClick={() => supabase().auth.signOut({ scope: "local" })}>Entrar com outra conta</Botao>
      </Centro>
    );
  }
  if (!valor) {
    return (
      <Centro>
        {problema ? (
          <>
            <Erro>Não deu para carregar a coleção. Confirma a ligação à internet.</Erro>
            <Botao onClick={recarrega}>Tentar outra vez</Botao>
          </>
        ) : (
          "A carregar a coleção"
        )}
      </Centro>
    );
  }
  return (
    <PainelContexto value={valor}>
      <div className={`mx-auto px-4 pt-5 pb-32 ${largo === "estudio" ? "max-w-7xl" : largo ? "max-w-6xl" : "max-w-2xl"}`}>
        {problema && (
          <p role="status" className="mb-4 rounded-lg bg-aluminio px-3 py-2 text-[15px] font-semibold">
            Sem ligação ou com pouca rede. Estás a ver a última versão guardada neste aparelho.
          </p>
        )}
        {children}
      </div>
      <Navegacao />
    </PainelContexto>
  );
}

const PAGINAS = [
  { href: "/admin", nome: "Na loja", Icone: ScanSearch },
  { href: "/admin/latas", nome: "Latas", Icone: Library },
  { href: "/admin/latas/nova", nome: "Adicionar", Icone: Plus },
  { href: "/admin/estudio", nome: "Estúdio", Icone: CupSoda },
  { href: "/admin/conta", nome: "Conta", Icone: CircleUserRound },
];

function Navegacao() {
  const caminho = usePathname();
  const atual = caminho.replace(/\/ver$/, "");
  // No telemóvel, o editor do estúdio põe aqui os seus separadores
  const cedeLugar = caminho === "/admin/estudio/ver" ? "max-lg:hidden" : "";
  return (
    <nav
      aria-label="Painel"
      className={`fixed inset-x-0 bottom-0 z-10 border-t border-tinta/20 bg-papel pb-[env(safe-area-inset-bottom)] ${cedeLugar}`}
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {PAGINAS.map(({ href, nome, Icone }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === atual ? "page" : undefined}
              className="flex min-h-17 flex-col items-center justify-center gap-1 border-t-4 border-transparent text-[14px] font-semibold text-tinta/70 aria-[current=page]:border-tinta aria-[current=page]:text-tinta"
            >
              <Icone aria-hidden size={24} />
              {nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
