"use client";

import { useState, type SubmitEvent } from "react";
import { mensagemErro, TIPOS, type Lata } from "@/lib/catalogo";
import { codigo, numero, texto, volume } from "@/lib/formulario";
import { supabase } from "@/lib/supabase";
import { CampoSugestoes } from "./campo-sugestoes";
import { CampoVolume, ERRO_VOLUME } from "./campo-volume";
import { usePainel } from "./painel";
import { Botao, Campo, CampoTexto, Erro, Escolha } from "./pecas";

const PRECISAO = { "": "Não sei", aproximado: "Ano aproximado", ano: "Ano certo", mes: "Mês", dia: "Dia" };

function lancamento(dados: FormData, precisao: string) {
  const valor = texto(dados, "lancamento");
  if (!precisao || !valor) return { lancamento: null, lancamento_precisao: null };
  const completa = precisao === "dia" ? valor : precisao === "mes" ? `${valor}-01` : `${valor}-01-01`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(completa) || Number.isNaN(Date.parse(completa))) return undefined;
  return { lancamento: completa, lancamento_precisao: precisao };
}

export function DadosLata({ lata, feito }: { lata: Lata; feito: () => void }) {
  const { latas, tabelas, recarrega } = usePainel();
  const [marca, setMarca] = useState(lata.marca);
  const [produto, setProduto] = useState(lata.produto);
  const [todas, setTodas] = useState(false);
  const [precisao, setPrecisao] = useState<string>(lata.lancamento_precisao ?? "");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  // Quantas outras latas levam o mesmo nome, para perguntar se a correção é para todas.
  const mudouMarca = marca.trim() !== lata.marca;
  const mudouProduto = produto.trim() !== lata.produto;
  const outras = latas.filter(
    (l) =>
      l.id !== lata.id &&
      ((mudouMarca && l.marca === lata.marca) || (mudouProduto && l.produto_id === lata.produto_id)),
  ).length;

  async function guarda(ev: SubmitEvent<HTMLFormElement>) {
    ev.preventDefault();
    const dados = new FormData(ev.currentTarget);
    const barras = codigo(dados, "codigo");
    const avaliacao = numero(dados, "avaliacao");
    const quando = lancamento(dados, precisao);
    const ml = volume(dados, "volume");
    if (barras === undefined) return setErro("O código de barras tem entre 8 e 14 algarismos.");
    if (ml === undefined) return setErro(ERRO_VOLUME);
    if (avaliacao === undefined || (avaliacao ?? 0) > 5) return setErro("A avaliação vai de 0 a 5.");
    if (!quando) return setErro("A data de lançamento não está completa.");
    setErro("");
    setOcupado(true);

    const nome = texto(dados, "nome") ?? "Original";
    const sabor = texto(dados, "sabor");
    let error: unknown = null;
    if (mudouMarca || mudouProduto || nome !== lata.nome || sabor !== lata.sabor) {
      ({ error } = await supabase().rpc("mudar_nomes", {
        p_variante: lata.id,
        p_marca: marca,
        p_produto: produto,
        p_nome: nome,
        p_sabor: sabor,
        p_todas: todas && outras > 0,
      }));
    }
    if (!error) {
      ({ error } = await supabase()
        .from("variantes")
        .update({
          tipo: texto(dados, "tipo"),
          codigo_barras: barras,
          descricao: texto(dados, "descricao"),
          curiosidades: texto(dados, "curiosidades"),
          avaliacao,
          volume_ml: ml,
          ...quando,
        })
        .eq("id", lata.id));
    }
    if (error) {
      setErro(mensagemErro(error));
      return setOcupado(false);
    }
    await recarrega();
    feito();
  }

  const data = lata.lancamento ?? "";
  return (
    <form onSubmit={guarda} className="grid gap-5">
      <CampoSugestoes rotulo="Marca" valor={marca} muda={setMarca} opcoes={tabelas.marcas.map((m) => m.nome).toSorted()} required />
      <CampoSugestoes
        rotulo="Nome"
        valor={produto}
        muda={setProduto}
        opcoes={[...new Set(latas.filter((l) => l.marca === marca).map((l) => l.produto))]}
        required
      />
      {outras > 0 && (
        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-aluminio/50 px-4 py-3">
          <input type="checkbox" className="size-6 shrink-0 accent-tinta" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
          <span>
            Mudar também {outras === 1 ? "na outra lata que tem" : `nas outras ${outras} latas que têm`} o nome antigo
          </span>
        </label>
      )}
      <Campo rotulo="Edição" name="nome" defaultValue={lata.nome} ajuda="Original, se for a lata normal." />
      <Escolha rotulo="Tipo" name="tipo" opcoes={TIPOS} defaultValue={lata.tipo} />
      <Campo rotulo="Sabor" name="sabor" defaultValue={lata.sabor ?? ""} ajuda="É igual em todas as edições deste nome." />
      <CampoVolume inicial={lata.volume_ml} />
      <Campo rotulo="Código de barras" name="codigo" inputMode="numeric" defaultValue={lata.codigo_barras ?? ""} />
      <div className="grid grid-cols-2 items-end gap-3">
        <Escolha rotulo="Lançamento" opcoes={PRECISAO} value={precisao} onChange={(e) => setPrecisao(e.target.value)} />
        {precisao === "dia" && <Campo rotulo="Dia" name="lancamento" type="date" defaultValue={data} required />}
        {precisao === "mes" && (
          <Campo rotulo="Mês" name="lancamento" type="month" placeholder="2024-05" defaultValue={data.slice(0, 7)} required />
        )}
        {(precisao === "ano" || precisao === "aproximado") && (
          <Campo rotulo="Ano" name="lancamento" type="number" inputMode="numeric" min={1900} max={2100} defaultValue={data.slice(0, 4)} required />
        )}
      </div>
      <CampoTexto rotulo="Descrição" name="descricao" defaultValue={lata.descricao ?? ""} />
      <CampoTexto rotulo="Curiosidades" name="curiosidades" defaultValue={lata.curiosidades ?? ""} />
      <Campo
        rotulo="Avaliação média, de 0 a 5"
        name="avaliacao"
        inputMode="decimal"
        defaultValue={lata.avaliacao === null ? "" : String(lata.avaliacao).replace(".", ",")}
      />
      <Erro>{erro}</Erro>
      <Botao type="submit" disabled={ocupado}>
        {ocupado ? "A guardar" : "Guardar dados"}
      </Botao>
    </form>
  );
}
