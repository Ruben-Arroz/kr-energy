"use client";

import { useEffect, useState } from "react";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro, Subtitulo, Titulo } from "@/components/admin/pecas";
import { apagaCopia } from "@/lib/catalogo";
import { descarregaCopia, esqueceCopia, listaCopias } from "@/lib/copias";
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
          <li key={nome} className="flex min-h-16 items-center justify-between gap-4 border-b border-tinta/15 py-2">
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
          </li>
        ))}
      </ul>
      <p className="text-[15px] text-tinta/75">Fotos guardadas: {guardado.fotos.length}</p>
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
