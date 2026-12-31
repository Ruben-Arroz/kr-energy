import { comCofre, pede, resposta, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

const NOME = /^[0-9a-f-]{36}\.(webp|jpg|avif)$/;
const nomeDe = (pedido: Request) => NOME.exec(new URL(pedido.url).searchParams.get("nome") ?? "");

/** Devolve uma foto guardada, para a repor na Supabase. */
export const GET = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const nome = nomeDe(pedido);
    const foto = nome && (await cofre.get(`fotos/${dono}/${nome[0]}`, "stream"));
    return foto ? resposta(foto, 200, { "Content-Type": nome[1] === "jpg" ? "image/jpeg" : `image/${nome[1]}` }) : vazio(404);
  });

/** Copia uma foto da Supabase para o espaço das cópias. Só aceita ficheiros do próprio dono. */
export const POST = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const nome = nomeDe(pedido)?.[0];
    if (!nome) return vazio(400);
    const foto = await pede(`/storage/v1/object/public/latas/${dono}/${nome}`);
    if (!foto.ok) return vazio(404);
    await cofre.put(`fotos/${dono}/${nome}`, await foto.arrayBuffer());
    return vazio(204);
  });
