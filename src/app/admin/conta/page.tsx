"use client";

import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro, LigacaoBotao, Subtitulo, Titulo } from "@/components/admin/pecas";
import { apagaCopia, mensagemErro } from "@/lib/catalogo";
import { descarregaCopia, esqueceCopia, listaCopias, repoeCopia } from "@/lib/copias";
import { supabase } from "@/lib/supabase";

const DATA = new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeStyle: "short" });
const A_VISTA = 10;

function guardaFicheiro(ficheiro: Blob, dia: string) {
  const ligacao = document.createElement("a");
  ligacao.href = URL.createObjectURL(ficheiro);
  ligacao.download = `kr-energy-${dia}.json`;
  ligacao.click();
  setTimeout(() => URL.revokeObjectURL(ligacao.href), 10_000);
}

/** Volta a pôr o que falta. Pede confirmação, mas não estraga nada: só junta. */
function Repor({ dia, data }: { dia: string; data: string }) {
  const { dono, recarrega } = usePainel();
  const [passo, setPasso] = useState<"parado" | "confirma" | "corre">("parado");
  const [conversa, setConversa] = useState("");
  const [erro, setErro] = useState("");

  async function corre() {
    setPasso("corre");
    setErro("");
    setConversa("A comparar com a cópia");
    try {
      const r = await repoeCopia(dono, dia, (n, de) => setConversa(`A repor fotos: ${n + 1} de ${de}`));
      await recarrega();
      const conta = (n: number, uma: string, varias: string) => n > 0 && `${n} ${n === 1 ? uma : varias}`;
      const partes = [
        conta(r.latas, "lata", "latas"),
        conta(r.unidades, "unidade", "unidades"),
        conta(r.fotos, "foto", "fotos"),
        conta(r.desenhos, "desenho", "desenhos"),
      ].filter((p) => p !== false);
      setConversa(
        [
          partes.length ? `Voltaram: ${new Intl.ListFormat("pt").format(partes)}.` : "Não faltava nada desta cópia.",
          r.repetidas > 0 && `${r.repetidas} já tinhas registado outra vez, e não mexi.`,
          r.desenhos > 0 && "Confirma no Estúdio o que está no site.",
        ]
          .filter(Boolean)
          .join(" "),
      );
      if (r.falhas) setErro(`Ficaram ${r.falhas} fotos por repor. Tenta outra vez.`);
    } catch (e) {
      setConversa("");
      setErro(mensagemErro(e));
    }
    setPasso("parado");
  }

  return (
    <div className="grid gap-2">
      {passo === "confirma" ? (
        <>
          <p>Junta o que estava nesta cópia e já não está cá. O que tens agora não muda.</p>
          <div className="grid grid-cols-2 gap-3">
            <Botao onClick={corre}>Repor</Botao>
            <Botao estilo="leve" onClick={() => setPasso("parado")}>
              Cancelar
            </Botao>
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={passo === "corre"}
          aria-label={`Repor o que falta da cópia de ${data}`}
          className="min-h-11 cursor-pointer justify-self-start underline underline-offset-4 disabled:opacity-50"
          onClick={() => setPasso("confirma")}
        >
          Repor o que falta
        </button>
      )}
      {conversa && <p role="status">{conversa}</p>}
      <Erro>{erro}</Erro>
    </div>
  );
}

function Automaticas() {
  const [guardado, setGuardado] = useState<Awaited<ReturnType<typeof listaCopias>>>();
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    listaCopias().then(
      (g) => ativo && setGuardado(g),
      () => ativo && setErro("Não deu para ver as cópias automáticas. Confirma a ligação."),
    );
    return () => {
      ativo = false;
    };
  }, []);

  if (erro) return <Erro>{erro}</Erro>;
  if (!guardado) return <p role="status">A ver as cópias guardadas</p>;
  if (!guardado.dados.length) return <p>Ainda não há nenhuma. A primeira é feita quando registares uma lata.</p>;

  const recentes = guardado.dados.toReversed().slice(0, A_VISTA);
  return (
    <>
      <ul className="border-t border-tinta/15">
        {recentes.map(({ nome, dados }) => (
          <li key={nome} className="border-b border-tinta/15 py-2">
            <div className="flex min-h-14 items-center justify-between gap-4">
              <span>
                <span className="block font-semibold">{DATA.format(new Date(dados.em))}</span>
                <span className="block text-[15px] text-tinta/75">{dados.latas === 1 ? "1 lata" : `${dados.latas} latas`}</span>
              </span>
              <button
                type="button"
                aria-label={`Descarregar a cópia de ${DATA.format(new Date(dados.em))}`}
                className="min-h-11 cursor-pointer underline underline-offset-4"
                onClick={() =>
                  descarregaCopia(nome).then(
                    (f) => guardaFicheiro(f, nome),
                    () => setErro("Não deu para descarregar essa cópia."),
                  )
                }
              >
                Descarregar
              </button>
            </div>
            <Repor dia={nome} data={DATA.format(new Date(dados.em))} />
          </li>
        ))}
      </ul>
      <p className="text-[15px] text-tinta/75">Fotos guardadas: {guardado.fotos.length}</p>
      {guardado.pulso && (
        <p className="text-[15px] text-tinta/75">
          Última leitura automática da base de dados: {DATA.format(new Date(guardado.pulso.em))}
          {guardado.pulso.ok ? "." : ", e falhou. Se amanhã continuar assim, abre o projeto na Supabase e confirma que não está em pausa."}
        </p>
      )}
    </>
  );
}

export default function Conta() {
  const { dono, email, tabelas, atualizado } = usePainel();

  const descarrega = () =>
    guardaFicheiro(
      new Blob([JSON.stringify(tabelas, null, 2)], { type: "application/json" }),
      new Date().toISOString().slice(0, 10),
    );

  async function sai() {
    apagaCopia(dono);
    esqueceCopia(dono);
    await supabase().auth.signOut({ scope: "local" });
  }

  return (
    <main className="grid gap-9">
      <div className="grid gap-2">
        <Titulo>Conta</Titulo>
        <p className="break-all text-tinta/75">{email}</p>
      </div>
      <LigacaoBotao href="/admin/guia" estilo="leve">
        <BookOpen aria-hidden size={22} /> Como usar o painel
      </LigacaoBotao>
      <section className="grid gap-3">
        <Subtitulo>Cópias automáticas</Subtitulo>
        <p>Sempre que mudas alguma coisa, os dados e as fotos são copiados para fora da base de dados. Fica uma cópia por dia.</p>
        <Automaticas />
      </section>
      <section className="grid gap-3">
        <Subtitulo>Cópia neste aparelho</Subtitulo>
        <p>Descarrega todos os dados das latas num ficheiro, incluindo preços e notas. As fotos não vão lá dentro.</p>
        <Botao estilo="leve" onClick={descarrega} disabled={!atualizado}>
          Descarregar cópia
        </Botao>
      </section>
      <section className="grid gap-3">
        <Subtitulo>Sair</Subtitulo>
        <p>Termina a sessão só neste aparelho e apaga a cópia da coleção que ele guardava.</p>
        <Botao estilo="leve" onClick={sai}>
          Terminar sessão
        </Botao>
      </section>
    </main>
  );
}
