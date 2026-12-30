import { caminhoMini, type FotoLata, type Lata } from "./catalogo";
import { supabase } from "./supabase";

const LADO = 1400;
const LADO_MINI = 320;
// O limite no servidor é 1 MB. Com esta folga cabem várias fotos por lata no plano grátis.
const PESO = 600_000;

function reduz(imagem: ImageBitmap, lado: number, tipo: string, qualidade: number) {
  const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(imagem.width * escala));
  tela.height = Math.max(1, Math.round(imagem.height * escala));
  const ctx = tela.getContext("2d")!;
  if (tipo === "image/jpeg") {
    // O JPEG não tem transparência: sem isto, o fundo ficava preto.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tela.width, tela.height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  return new Promise<{ ficheiro: Blob; largura: number; altura: number }>((ok, falha) =>
    tela.toBlob(
      (b) => (b ? ok({ ficheiro: b, largura: tela.width, altura: tela.height }) : falha(new Error("imagem inválida"))),
      tipo,
      qualidade,
    ),
  );
}

async function prepara(original: Blob) {
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(original);
  } catch {
    throw new Error("Este ficheiro não é uma imagem que o browser consiga abrir.");
  }
  // Sem suporte para WebP, o browser devolve PNG: nesse caso usa-se JPEG.
  const teste = await reduz(imagem, 8, "image/webp", 0.8);
  const tipo = teste.ficheiro.type === "image/webp" ? "image/webp" : "image/jpeg";
  let qualidade = 0.85;
  let grande = await reduz(imagem, LADO, tipo, qualidade);
  while (grande.ficheiro.size > PESO && qualidade > 0.4) {
    qualidade -= 0.15;
    grande = await reduz(imagem, LADO, tipo, qualidade);
  }
  const mini = await reduz(imagem, LADO_MINI, tipo, 0.8);
  imagem.close();
  return { tipo, grande, mini };
}

/** Reduz a imagem, envia as duas versões e liga-as à lata. */
export async function juntaFoto(lata: Lata, dono: string, original: Blob, origem: string | null) {
  const { tipo, grande, mini } = await prepara(original);
  const caminho = `${dono}/${crypto.randomUUID()}.${tipo === "image/webp" ? "webp" : "jpg"}`;
  const pasta = supabase().storage.from("latas");
  const opcoes = { contentType: tipo, cacheControl: "31536000" };
  const envios = await Promise.all([
    pasta.upload(caminho, grande.ficheiro, opcoes),
    pasta.upload(caminhoMini(caminho), mini.ficheiro, opcoes),
  ]);
  let erro: unknown = envios.find((e) => e.error)?.error;
  if (!erro) {
    ({ error: erro } = await supabase()
      .from("fotos")
      .insert({
        variante_id: lata.id,
        caminho,
        ordem: Math.max(-1, ...lata.fotos.map((f) => f.ordem)) + 1,
        largura: grande.largura,
        altura: grande.altura,
        origem_url: origem,
      }));
  }
  if (erro) {
    await apagaFicheiros([caminho]);
    throw erro;
  }
}

export async function apagaFoto(foto: FotoLata) {
  const { error } = await supabase().from("fotos").delete().eq("id", foto.id);
  if (error) throw error;
  await apagaFicheiros([foto.caminho]);
}

export async function apagaFicheiros(caminhos: string[]) {
  if (caminhos.length) await supabase().storage.from("latas").remove(caminhos.flatMap((c) => [c, caminhoMini(c)]));
}
