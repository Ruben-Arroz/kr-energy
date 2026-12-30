import { comCofre, pede, vazio } from "@/lib/copias-servidor";

export const dynamic = "force-dynamic";

/** Copia uma foto da Supabase para o espaço das cópias. Só aceita ficheiros do próprio dono. */
export const POST = (pedido: Request) =>
  comCofre(pedido, async (cofre, dono) => {
    const nome = new URL(pedido.url).searchParams.get("nome") ?? "";
    if (!/^[0-9a-f-]{36}\.(webp|jpg|avif)$/.test(nome)) return vazio(400);
    const foto = await pede(`/storage/v1/object/public/latas/${dono}/${nome}`);
    if (!foto.ok) return vazio(404);
    await cofre.put(`fotos/${dono}/${nome}`, await foto.arrayBuffer());
    return vazio(204);
  });
