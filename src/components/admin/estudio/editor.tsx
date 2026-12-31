"use client";

import { ArrowLeft, Copy, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePainel } from "@/components/admin/painel";
import { Botao, Campo, CampoTexto, Erro } from "@/components/admin/pecas";
import { ARTES, MAXIMO_NO_SITE, type Lata } from "@/components/latas/latas";
import { FORMATOS } from "@/components/latas/medidas";
import { mensagemErro, type Desenho } from "@/lib/catalogo";
import { apaga, cria, guardaPrevia, muda, OPINIOES, publica, rascunhoDe, situacao, SITUACOES } from "@/lib/estudio";
import { Cor, Escolhas, Grupo, Metais, Regra } from "./controlos";
import { Lata3D, RotuloAberto, type Fundo } from "./lata-3d";

const VISTAS = {
  tres: "Lata",
  frente: "Frente",
  lado: "Lado",
  costas: "Costas",
  tampa: "Tampa",
  cima: "De cima",
  gola: "Gola",
  fundo: "Fundo",
  aberto: "Rótulo aberto",
};
const FUNDOS: Record<Fundo, string> = { claro: "Claro", escuro: "Escuro", cenario: "Cenário" };
const PALCO: Record<Fundo, string> = {
  claro: "bg-[#e4e6e3] text-tinta",
  escuro: "bg-tinta text-papel",
  cenario: "bg-tinta text-papel",
};
const TAMANHOS = Object.fromEntries(Object.entries(FORMATOS).map(([id, f]) => [id, f.nome]));

type Guarda = "guardado" | "por guardar" | "falhou";

export function Editor({ d }: { d: Desenho }) {
  const router = useRouter();
  const { tabelas, recarrega } = usePainel();
  const [lata, setLata] = useState(() => rascunhoDe(d));
  const [opiniao, setOpiniao] = useState(d.opiniao);
  const [notas, setNotas] = useState(d.notas ?? "");
  const [vista, setVista] = useState({ nome: "tres", n: 0 });
  const [fundo, setFundo] = useState<Fundo>("claro");
  const [guarda, setGuarda] = useState<Guarda>("guardado");
  const [ocupado, setOcupado] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const [erro, setErro] = useState("");

  // Grava sozinho, um pouco depois da última mudança, e também ao sair da página.
  const porGravar = useRef<Partial<Omit<Desenho, "id">> | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const grava = () => {
    clearTimeout(espera.current);
    // Uma de cada vez, para um pedido atrasado não gravar por cima de um mais recente
    const minha = fila.current.then(gravaJa);
    fila.current = minha.catch(() => {});
    return minha;
  };
  const gravaJa = async () => {
    const campos = porGravar.current;
    if (!campos) return;
    porGravar.current = null;
    try {
      await muda(d.id, campos);
      if (!porGravar.current) setGuarda("guardado");
    } catch (e) {
      porGravar.current = { ...campos, ...((porGravar.current as Partial<Desenho> | null) ?? {}) };
      setGuarda("falhou");
      throw e;
    }
  };
  const agenda = (campos: Partial<Omit<Desenho, "id">>) => {
    porGravar.current = { ...porGravar.current, ...campos };
    setGuarda("por guardar");
    clearTimeout(espera.current);
    espera.current = setTimeout(() => grava().catch((e) => setErro(mensagemErro(e))), 700);
  };
  const aoSair = useRef(grava);
  useEffect(() => {
    aoSair.current = grava;
  });
  useEffect(() => {
    const sai = () => aoSair.current().catch(() => {});
    // No telemóvel, mudar de aplicação pode fechar a página sem mais avisos
    const esconde = () => document.hidden && void sai();
    document.addEventListener("visibilitychange", esconde);
    return () => {
      document.removeEventListener("visibilitychange", esconde);
      void sai().then(recarrega);
    };
  }, [recarrega]);

  const troca = (mudanca: Partial<Lata>) => {
    const nova = { ...lata, ...mudanca };
    setLata(nova);
    // Um nome vazio não serve de rótulo: até haver outro, guarda-se com o que tinha
    agenda({ rascunho: nova.nome.trim() ? nova : { ...nova, nome: rascunhoDe(d).nome } });
  };
  const trocaCor = (campo: "cores" | "fundo", i: number, cor: string) =>
    troca({ [campo]: lata[campo].map((c, k) => (k === i ? cor : c)) });

  const estado = situacao(d, lata);
  const publicadas = tabelas.desenhos.filter((x) => x.publicado).length;

  async function faz(tarefa: () => Promise<unknown>) {
    setErro("");
    setOcupado(true);
    try {
      await grava();
      await tarefa();
      await recarrega();
    } catch (e) {
      const { status } = (e ?? {}) as { status?: number };
      setErro(status ? "O site não atualizou e continua como estava. O rascunho está guardado. Tenta outra vez daqui a pouco." : mensagemErro(e));
      await recarrega();
    }
    setOcupado(false);
  }

  const poe = () => {
    if (!lata.nome.trim()) return setErro("Falta o nome.");
    if (estado === "fora" && publicadas >= MAXIMO_NO_SITE) {
      return setErro(`O site leva até ${MAXIMO_NO_SITE} latas. Tira uma antes de juntar esta.`);
    }
    void faz(() => publica(d, lata));
  };
  const tira = () => {
    if (publicadas < 2) return setErro("O site precisa de pelo menos uma lata. Publica outra antes de tirar esta.");
    void faz(() => publica(d, null));
  };
  const copia = () =>
    faz(async () => {
      const id = await cria({ ...lata, nome: `${lata.nome} 2`.slice(0, 24) }, tabelas.desenhos.length);
      await recarrega();
      router.push(`/admin/estudio/ver?id=${id}`);
    });
  const elimina = () =>
    faz(async () => {
      await apaga(d.id);
      router.replace("/admin/estudio");
    });

  return (
    <main className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="sticky top-0 z-5 -mx-4 -mt-5 self-start bg-papel lg:top-5 lg:mx-0 lg:mt-0">
        <div className={`relative h-[44svh] overflow-hidden lg:h-[calc(100dvh-15rem)] lg:min-h-96 lg:rounded-2xl ${PALCO[fundo]}`}>
          {vista.nome === "aberto" ? <RotuloAberto lata={lata} /> : <Lata3D lata={lata} vista={vista} fundo={fundo} />}
          <Link
            href="/admin/estudio"
            aria-label="Voltar ao estúdio"
            className="absolute top-3 left-3 grid size-12 place-items-center rounded-full bg-papel text-tinta"
          >
            <ArrowLeft aria-hidden size={24} />
          </Link>
        </div>
        <div className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-3 py-2 lg:flex-wrap lg:px-0" role="group" aria-label="Ponto de vista">
          {Object.entries(VISTAS).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={vista.nome === id}
              onClick={() => setVista((v) => ({ nome: id, n: v.n + 1 }))}
              className="min-h-11 shrink-0 cursor-pointer rounded-lg px-3 text-[16px] font-semibold text-tinta/75 aria-pressed:bg-tinta aria-pressed:text-papel"
            >
              {nome}
            </button>
          ))}
        </div>
      </div>

      <div className="grid content-start gap-6">
        <div className="grid gap-3">
          <div>
            <h1 className="font-titulo text-[30px] leading-none font-extrabold [font-stretch:115%] wrap-anywhere">{lata.nome || "Sem nome"}</h1>
            <p className="mt-2 text-tinta/75" role="status">
              {SITUACOES[estado]}.{" "}
              {!lata.nome.trim() && "Falta o nome. "}
              {guarda === "guardado" ? "Rascunho guardado." : guarda === "falhou" ? "O rascunho não ficou guardado." : "A guardar o rascunho."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {estado !== "igual" && (
              <Botao className="flex-1" onClick={poe} disabled={ocupado}>
                {ocupado ? "A tratar disso" : estado === "fora" ? "Pôr no site" : "Publicar mudanças"}
              </Botao>
            )}
            {estado !== "fora" && (
              <Botao estilo="leve" className="flex-1" onClick={tira} disabled={ocupado}>
                Tirar do site
              </Botao>
            )}
          </div>
          <Erro>{erro}</Erro>
          <a
            href="/?previa"
            target="_blank"
            rel="noopener"
            onClick={() => guardaPrevia([lata, ...tabelas.desenhos.filter((x) => x.publicado && x.id !== d.id).map(rascunhoDe)].slice(0, MAXIMO_NO_SITE))}
            className="inline-flex min-h-11 items-center gap-2 justify-self-start font-semibold underline underline-offset-4"
          >
            Ver como fica na página inicial <ExternalLink aria-hidden size={18} />
          </a>
        </div>

        <div className="border-t border-tinta/15">
          <Grupo titulo="A tua opinião" aberto>
            <Escolhas
              rotulo="Este desenho"
              opcoes={OPINIOES}
              valor={opiniao}
              muda={(v) => {
                setOpiniao(v);
                agenda({ opiniao: v });
              }}
            />
            <CampoTexto
              rotulo="O que mudavas"
              maxLength={2000}
              value={notas}
              onChange={(e) => {
                setNotas(e.target.value);
                agenda({ notas: e.target.value.trim() || null });
              }}
            />
          </Grupo>
          <Grupo titulo="Lata e tampa" aberto>
            <Escolhas rotulo="Formato" opcoes={TAMANHOS} valor={lata.formato} muda={(formato) => troca({ formato })} />
            <Metais rotulo="Tampa" valor={lata.tampa} muda={(tampa) => troca({ tampa })} />
            <Metais rotulo="Anilha" valor={lata.anilha} muda={(anilha) => troca({ anilha })} />
            <Regra rotulo="Verniz" de="Mate" ate="Brilhante" valor={lata.brilho} muda={(brilho) => troca({ brilho })} />
            <Regra rotulo="Tinta" de="Opaca" ate="Deixa ver o alumínio" valor={lata.metal} muda={(metal) => troca({ metal })} />
            <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" className="size-6 accent-tinta" checked={lata.gotas} onChange={(e) => troca({ gotas: e.target.checked })} />
              Gotas de água
            </label>
          </Grupo>
          <Grupo titulo="Nome e sabor">
            <Campo rotulo="Nome" maxLength={24} value={lata.nome} onChange={(e) => troca({ nome: e.target.value })} />
            <Campo rotulo="Sabor" maxLength={40} value={lata.sabor} onChange={(e) => troca({ sabor: e.target.value })} />
            <CampoTexto rotulo="Frase" rows={3} maxLength={180} value={lata.texto} onChange={(e) => troca({ texto: e.target.value })} />
          </Grupo>
          <Grupo titulo="Desenho e cores">
            <label className="block">
              <span className="mb-1.5 block font-semibold">Desenho de base</span>
              <select
                className="min-h-14 w-full rounded-xl border-2 border-tinta/20 bg-white px-4"
                value={lata.arte}
                onChange={(e) => {
                  // Cada desenho tem o seu número de cores, por isso traz as suas
                  const { arte, cores, fundo: tons, logo, contorno, tinta, base, metal } = ARTES[e.target.value];
                  troca({ arte, cores, fundo: tons, logo, contorno, tinta, base, metal });
                }}
              >
                {Object.entries(ARTES).map(([id, a]) => (
                  <option key={id} value={id}>
                    {a.nome}
                  </option>
                ))}
              </select>
              <span className="mt-1.5 block text-[15px] text-tinta/75">Trocar o desenho repõe as cores dele.</span>
            </label>
            <fieldset className="grid grid-cols-2 gap-x-4 gap-y-1">
              <legend className="mb-1.5 font-semibold">Na lata</legend>
              <Cor rotulo="Logo" valor={lata.logo} muda={(logo) => troca({ logo })} />
              {lata.contorno && <Cor rotulo="Contorno e etiquetas" valor={lata.contorno} muda={(contorno) => troca({ contorno })} />}
              {lata.cores.map((c, i) => (
                <Cor key={i} rotulo={`Cor ${i + 1} do desenho`} valor={c} muda={(v) => trocaCor("cores", i, v)} />
              ))}
            </fieldset>
            <fieldset className="grid grid-cols-2 gap-x-4 gap-y-1">
              <legend className="mb-1.5 font-semibold">Na página, atrás da lata</legend>
              <Cor rotulo="Letras" valor={lata.tinta} muda={(tinta) => troca({ tinta })} />
              <Cor rotulo="Fundo do texto" valor={lata.base} muda={(base) => troca({ base })} />
              {lata.fundo.map((c, i) => (
                <Cor key={i} rotulo={`Cenário ${i + 1}`} valor={c} muda={(v) => trocaCor("fundo", i, v)} />
              ))}
            </fieldset>
          </Grupo>
          <Grupo titulo="Mais">
            <Escolhas rotulo="Fundo do estúdio" opcoes={FUNDOS} valor={fundo} muda={setFundo} />
            <Botao estilo="leve" onClick={copia} disabled={ocupado}>
              <Copy aria-hidden size={20} /> Fazer uma cópia
            </Botao>
            {estado !== "fora" ? (
              <p className="text-tinta/75">Para apagar este desenho, tira-o primeiro do site.</p>
            ) : aApagar ? (
              <div className="grid gap-3">
                <p>Apagar “{lata.nome}” de vez? Não dá para voltar atrás aqui.</p>
                <div className="grid grid-cols-2 gap-3">
                  <Botao estilo="perigo" onClick={elimina} disabled={ocupado}>
                    Apagar
                  </Botao>
                  <Botao estilo="leve" onClick={() => setAApagar(false)}>
                    Não
                  </Botao>
                </div>
              </div>
            ) : (
              <Botao estilo="leve" onClick={() => setAApagar(true)}>
                <Trash2 aria-hidden size={20} /> Apagar desenho
              </Botao>
            )}
          </Grupo>
        </div>
      </div>
    </main>
  );
}
