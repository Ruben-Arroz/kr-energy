"use client";

import { useState, type SubmitEvent } from "react";
import { ESTADOS, mensagemErro, type Unidade } from "@/lib/catalogo";
import { numero, texto } from "@/lib/formulario";
import { supabase } from "@/lib/supabase";
import { usePainel } from "./painel";
import { Botao, Campo, CampoTexto, Erro, Escolha } from "./pecas";

const dinheiro = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const data = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeZone: "UTC" });

export function LinhaUnidade({ unidade, ordem }: { unidade: Unidade; ordem: number }) {
  const { recarrega } = usePainel();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const resumo = [
    unidade.estado && ESTADOS[unidade.estado],
    unidade.preco !== null && dinheiro.format(unidade.preco),
    unidade.comprada_em && data.format(new Date(unidade.comprada_em)),
  ].filter(Boolean);

  async function grava(pedido: PromiseLike<{ error: unknown }>) {
    setErro("");
    setOcupado(true);
    const { error } = await pedido;
    if (error) setErro(mensagemErro(error));
    else {
      await recarrega();
      setAberta(false);
    }
    setOcupado(false);
  }

  function guarda(ev: SubmitEvent<HTMLFormElement>) {
    ev.preventDefault();
    const dados = new FormData(ev.currentTarget);
    const preco = numero(dados, "preco");
    if (preco === undefined) return setErro("O preço tem de ser um número, como 1,99.");
    void grava(
      supabase()
        .from("unidades")
        .update({
          localizacao: texto(dados, "localizacao"),
          estado: texto(dados, "estado"),
          preco,
          comprada_em: texto(dados, "comprada_em"),
          notas: texto(dados, "notas"),
        })
        .eq("id", unidade.id),
    );
  }

  return (
    <li className="border-b border-tinta/15">
      <details open={aberta} onToggle={(e) => setAberta(e.currentTarget.open)}>
        <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-3 py-2">
          <span>
            <span className="block font-semibold">{unidade.localizacao ?? `Unidade ${ordem}, sem lugar definido`}</span>
            {resumo.length > 0 && <span className="block text-[15px] text-tinta/70">{resumo.join(", ")}</span>}
          </span>
          <span className="underline underline-offset-4">{aberta ? "Fechar" : "Editar"}</span>
        </summary>
        <form key={unidade.atualizado_em} onSubmit={guarda} className="grid gap-4 pt-1 pb-6">
          <Campo rotulo="Onde fica" name="localizacao" defaultValue={unidade.localizacao ?? ""} />
          <div className="grid grid-cols-2 gap-3">
            <Escolha
              rotulo="Estado"
              name="estado"
              opcoes={{ "": "Não indicado", ...ESTADOS }}
              defaultValue={unidade.estado ?? ""}
            />
            <Campo
              rotulo="Preço em euros"
              name="preco"
              inputMode="decimal"
              defaultValue={unidade.preco === null ? "" : String(unidade.preco).replace(".", ",")}
            />
          </div>
          <Campo rotulo="Comprada em" name="comprada_em" type="date" defaultValue={unidade.comprada_em ?? ""} />
          <CampoTexto rotulo="Notas" name="notas" defaultValue={unidade.notas ?? ""} rows={2} />
          <Erro>{erro}</Erro>
          <Botao type="submit" disabled={ocupado}>
            Guardar unidade
          </Botao>
          {aApagar ? (
            <div className="grid grid-cols-2 gap-3">
              <Botao
                estilo="perigo"
                disabled={ocupado}
                onClick={() => grava(supabase().from("unidades").delete().eq("id", unidade.id))}
              >
                Sim, tirar
              </Botao>
              <Botao estilo="leve" onClick={() => setAApagar(false)}>
                Não
              </Botao>
            </div>
          ) : (
            <Botao estilo="leve" onClick={() => setAApagar(true)}>
              Tirar esta unidade
            </Botao>
          )}
        </form>
      </details>
    </li>
  );
}
