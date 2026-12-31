"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { CampoSugestoes } from "@/components/admin/campo-sugestoes";
import { CampoVolume, ERRO_VOLUME } from "@/components/admin/campo-volume";
import { usePainel } from "@/components/admin/painel";
import { Botao, Campo, Erro, Escolha, LinhaLata, Titulo } from "@/components/admin/pecas";
import { mensagemErro, TIPOS } from "@/lib/catalogo";
import { codigo, numero, texto, volume } from "@/lib/formulario";
import { mesmaLata, paraEndereco, referenciaDe, separaNome } from "@/lib/procura";
import { supabase } from "@/lib/supabase";

export default function Nova() {
  const router = useRouter();
  const params = useSearchParams();
  const { latas, tabelas, recarrega, mudaPedido } = usePainel();
  const marcas = tabelas.marcas.map((m) => m.nome);
  const [inicial] = useState(() => {
    const [marca, nome] = [params.get("marca"), params.get("nome") ?? ""];
    return marca ? { marca, produto: nome } : separaNome(nome, marcas);
  });
  const [marca, setMarca] = useState(inicial.marca);
  const [produto, setProduto] = useState(inicial.produto);
  const [edicao, setEdicao] = useState(params.get("edicao") ?? "Original");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // Se o código for de uma lata à venda cá, o tamanho já se sabe
  const mlConhecido = referenciaDe(params.get("codigo") ?? "")?.ml;

  const daMarca = latas.filter((l) => l.marca.toLowerCase() === marca.trim().toLowerCase());
  const lugares = [...new Set(tabelas.unidades.map((u) => u.localizacao).filter((x) => x !== null))].sort();
  const repetida = latas.find((l) => mesmaLata(l, marca, produto, edicao || "Original"));

  async function guarda(ev: SubmitEvent<HTMLFormElement>) {
    ev.preventDefault();
    const dados = new FormData(ev.currentTarget);
    const preco = numero(dados, "preco");
    const barras = codigo(dados, "codigo");
    const ml = volume(dados, "volume");
    if (ml === undefined) return setErro(ERRO_VOLUME);
    if (preco === undefined) return setErro("O preço tem de ser um número, como 1,99.");
    if (barras === undefined) return setErro("O código de barras tem entre 8 e 14 algarismos.");
    setErro("");
    setOcupado(true);
    const nome = edicao.trim() || "Original";
    const { data, error } = await supabase().rpc("adicionar_lata", {
      p_marca: marca,
      p_produto: produto,
      p_nome: nome,
      p_slug: paraEndereco(marca, produto, nome === "Original" ? "" : nome),
      p_sabor: texto(dados, "sabor"),
      p_tipo: texto(dados, "tipo"),
      p_codigo_barras: barras,
      p_localizacao: texto(dados, "localizacao"),
      p_preco: preco,
      p_volume_ml: ml,
    });
    if (error) {
      setErro(mensagemErro(error));
      return setOcupado(false);
    }
    mudaPedido({ texto: "", codigo: "" });
    await recarrega();
    router.replace(`/admin/latas/ver?id=${data}&nova=1`);
  }

  return (
    <main className="grid gap-5">
      <Titulo>Lata nova</Titulo>
      <form onSubmit={guarda} className="grid gap-5">
        <CampoSugestoes rotulo="Marca" valor={marca} muda={setMarca} opcoes={marcas.toSorted()} required />
        <CampoSugestoes
          rotulo="Nome"
          valor={produto}
          muda={setProduto}
          opcoes={[...new Set(daMarca.map((l) => l.produto))]}
          required
        />
        <Campo
          rotulo="Edição"
          value={edicao}
          onChange={(e) => setEdicao(e.target.value)}
          onFocus={(e) => e.target.select()}
          ajuda="Deixa Original se for a lata normal. Para as outras: Japão, Lando Norris, Natal."
        />
        {repetida && (
          <div role="status" className="rounded-xl bg-aluminio/50 px-4 pt-3">
            <p className="font-semibold">Já tens esta. Se for mais uma igual, abre-a e junta uma unidade.</p>
            <ul>
              <LinhaLata lata={repetida} resposta />
            </ul>
          </div>
        )}
        <CampoVolume inicial={mlConhecido} />
        <Campo rotulo="Código de barras" name="codigo" inputMode="numeric" defaultValue={params.get("codigo") ?? ""} />
        <details className="border-y border-tinta/15">
          <summary className="flex min-h-14 cursor-pointer items-center font-semibold">Mais dados, se quiseres</summary>
          <div className="grid gap-5 pt-1 pb-5">
            <Escolha rotulo="Tipo" name="tipo" opcoes={TIPOS} />
            <Campo rotulo="Sabor" name="sabor" />
            <Campo rotulo="Onde fica" name="localizacao" list="lugares" ajuda="Só tu vês. Por exemplo: prateleira 2." />
            <Campo rotulo="Preço em euros" name="preco" inputMode="decimal" ajuda="Só tu vês." />
          </div>
        </details>
        <datalist id="lugares">
          {lugares.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        <Erro>{erro}</Erro>
        <Botao type="submit" disabled={ocupado || Boolean(repetida)}>
          {ocupado ? "A guardar" : "Guardar lata"}
        </Botao>
      </form>
    </main>
  );
}
