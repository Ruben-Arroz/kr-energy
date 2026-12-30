"use client";

import { usePainel } from "@/components/admin/painel";
import { Botao, Subtitulo, Titulo } from "@/components/admin/pecas";
import { apagaCopia } from "@/lib/catalogo";
import { supabase } from "@/lib/supabase";

export default function Conta() {
  const { dono, email, tabelas, atualizado } = usePainel();

  function descarrega() {
    const ficheiro = new Blob([JSON.stringify(tabelas, null, 2)], { type: "application/json" });
    const ligacao = document.createElement("a");
    ligacao.href = URL.createObjectURL(ficheiro);
    ligacao.download = `kr-energy-${new Date().toISOString().slice(0, 10)}.json`;
    ligacao.click();
    URL.revokeObjectURL(ligacao.href);
  }

  async function sai() {
    apagaCopia(dono);
    await supabase().auth.signOut({ scope: "local" });
  }

  return (
    <main className="grid gap-9">
      <div className="grid gap-2">
        <Titulo>Conta</Titulo>
        <p className="break-all text-tinta/75">{email}</p>
      </div>
      <section className="grid gap-3">
        <Subtitulo>Cópia de segurança</Subtitulo>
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
