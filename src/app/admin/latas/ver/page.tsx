"use client";

import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { DadosLata } from "@/components/admin/dados-lata";
import { Fotos } from "@/components/admin/fotos";
import { usePainel } from "@/components/admin/painel";
import { Botao, Erro, LigacaoBotao, PaginaPublica, Subtitulo, Titulo } from "@/components/admin/pecas";
import { LinhaUnidade } from "@/components/admin/unidades";
import { mensagemErro, nomeLata, numeroArquivo, TIPOS, urlFoto, type Lata } from "@/lib/catalogo";
import { apagaFicheiros } from "@/lib/foto";
import { supabase } from "@/lib/supabase";

export default function Ver() {
  const id = Number(useSearchParams().get("id"));
  const { latas } = usePainel();
  const lata = latas.find((l) => l.id === id);
  if (!lata) {
    return (
      <main className="grid gap-5">
        <Titulo>Lata não encontrada</Titulo>
        <LigacaoBotao href="/admin/latas">Ver todas</LigacaoBotao>
      </main>
    );
  }
  return <Ficha key={lata.id} lata={lata} />;
}

function Ficha({ lata }: { lata: Lata }) {
  const router = useRouter();
  const params = useSearchParams();
  const { recarrega, mudaPedido } = usePainel();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aEditar, setAEditar] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const codigoLido = params.get("codigo");
  const porAssociar = codigoLido && /^\d{8,14}$/.test(codigoLido) && codigoLido !== lata.codigo_barras ? codigoLido : null;
  const n = lata.unidades.length;
  const foto = lata.fotos[0];

  async function grava(pedido: PromiseLike<{ error: unknown }>) {
    setErro("");
    setOcupado(true);
    const { error } = await pedido;
    if (error) setErro(mensagemErro(error));
    else await recarrega();
    setOcupado(false);
    return !error;
  }

  async function associa() {
    const certo = await grava(supabase().from("variantes").update({ codigo_barras: porAssociar }).eq("id", lata.id));
    if (!certo) return;
    mudaPedido({ texto: "", codigo: "" });
    router.replace(`/admin/latas/ver?id=${lata.id}`);
  }

  async function apaga() {
    setErro("");
    setOcupado(true);
    const { data, error } = await supabase().rpc("apagar_lata", { p_variante: lata.id });
    if (error) {
      setErro(mensagemErro(error));
      return setOcupado(false);
    }
    await apagaFicheiros(data as string[]);
    router.replace("/admin/latas");
    await recarrega();
  }

  return (
    <main className="grid gap-9">
      <section className="grid gap-5">
        {params.get("nova") && (
          <p role="status" className="rounded-xl bg-tinta px-4 py-3 font-semibold text-papel">
            Guardada com o número {numeroArquivo(lata.numero)}. {!foto && "Podes juntar-lhe uma foto mais abaixo."}
          </p>
        )}
        {foto && (
          // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida
          <img src={urlFoto(foto.caminho)} alt="" className="h-80 w-full rounded-2xl bg-white object-contain p-3" />
        )}
        <div className="grid gap-1.5">
          <p className="text-tinta/75">
            {lata.marca} <span className="tabular-nums">{numeroArquivo(lata.numero)}</span>
          </p>
          <Titulo>{nomeLata(lata)}</Titulo>
          <p className="text-tinta/75">
            {[lata.sabor, lata.tipo !== "normal" && TIPOS[lata.tipo], !lata.publicada && "Escondida da coleção pública"]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        {porAssociar && (
          <div className="grid gap-3 rounded-xl bg-aluminio/50 p-4">
            <p>
              Leste o código <strong className="tabular-nums">{porAssociar}</strong>. É desta lata?
              {lata.codigo_barras && ` Substitui o atual, ${lata.codigo_barras}.`}
            </p>
            <Botao estilo="leve" disabled={ocupado} onClick={associa}>
              Guardar o código nesta lata
            </Botao>
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <Subtitulo>{n ? `Tens ${n}` : "Não tens nenhuma"}</Subtitulo>
        {n > 0 && (
          <ul className="border-t border-tinta/15">
            {lata.unidades.map((u, i) => (
              <LinhaUnidade key={u.id} unidade={u} ordem={i + 1} />
            ))}
          </ul>
        )}
        <Botao disabled={ocupado} onClick={() => grava(supabase().from("unidades").insert({ variante_id: lata.id }))}>
          <Plus aria-hidden size={22} /> {n ? "Juntar mais uma igual" : "Já tenho uma"}
        </Botao>
        <Erro>{erro}</Erro>
      </section>

      <section className="grid gap-3">
        <Subtitulo>Fotos</Subtitulo>
        <Fotos lata={lata} />
      </section>

      <section className="grid gap-3">
        <Subtitulo>Dados</Subtitulo>
        {aEditar ? (
          <DadosLata lata={lata} feito={() => setAEditar(false)} />
        ) : (
          <Botao estilo="leve" onClick={() => setAEditar(true)}>
            Editar dados
          </Botao>
        )}
        <label className="flex min-h-14 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-6 shrink-0 accent-tinta"
            checked={lata.publicada}
            disabled={ocupado}
            onChange={(e) => grava(supabase().from("variantes").update({ publicada: e.target.checked }).eq("id", lata.id))}
          />
          Mostrar na coleção pública
        </label>
        {lata.publicada && <PaginaPublica slug={lata.slug}>Ver na página pública</PaginaPublica>}
      </section>

      <section className="grid gap-3">
        <Subtitulo>Apagar</Subtitulo>
        {aApagar ? (
          <>
            <p>Apaga a lata, com as unidades, as notas e as fotos. Não dá para voltar atrás.</p>
            <div className="grid grid-cols-2 gap-3">
              <Botao estilo="perigo" disabled={ocupado} onClick={apaga}>
                Sim, apagar
              </Botao>
              <Botao estilo="leve" onClick={() => setAApagar(false)}>
                Não
              </Botao>
            </div>
          </>
        ) : (
          <Botao estilo="leve" onClick={() => setAApagar(true)}>
            Apagar esta lata
          </Botao>
        )}
      </section>
    </main>
  );
}
