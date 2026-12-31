import { caminhoMini, type FotoLata, type Lata } from "./catalogo";
import { supabase } from "./supabase";

const LADO = 1400;
const LADO_MINI = 320;
// O limite no servidor é 1 MB. Com esta folga cabem várias fotos por lata no plano grátis.
const PESO = 600_000;

type Corte = { x: number; y: number; l: number; a: number };

/**
 * As fotos de loja trazem a lata pequena no meio de um fundo branco. Se as quatro pontas forem
 * brancas, devolve só a zona com lata e uma margem.
 */
function semMargens(imagem: ImageBitmap): Corte {
  const tudo = { x: 0, y: 0, l: imagem.width, a: imagem.height };
  const e = Math.min(1, 400 / Math.max(imagem.width, imagem.height));
  const [w, h] = [Math.max(1, Math.round(imagem.width * e)), Math.max(1, Math.round(imagem.height * e))];
  const tela = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = tela.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imagem, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const branco = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    return d[o] > 246 && d[o + 1] > 246 && d[o + 2] > 246;
  };
  if (![0, w - 1].every((x) => [0, h - 1].every((y) => branco(x, y)))) return tudo;
  // Uma linha só conta se tiver mais do que uns pontos soltos
  const cheia = (n: number, ponto: (i: number) => boolean) => {
    let k = 0;
    for (let i = 0; i < n; i++) if (ponto(i) && ++k > 2) return true;
    return false;
  };
  const linha = (y: number) => cheia(w, (x) => !branco(x, y));
  const coluna = (x: number) => cheia(h, (y) => !branco(x, y));
  let [cima, baixo, esq, dir] = [0, h - 1, 0, w - 1];
  while (cima < baixo && !linha(cima)) cima++;
  while (baixo > cima && !linha(baixo)) baixo--;
  while (esq < dir && !coluna(esq)) esq++;
  while (dir > esq && !coluna(dir)) dir--;
  if (dir - esq < w * 0.05 || baixo - cima < h * 0.05) return tudo;
  const margem = Math.round((baixo - cima) * 0.04);
  const x = Math.max(0, esq - margem) / e;
  const y = Math.max(0, cima - margem) / e;
  return {
    x,
    y,
    l: Math.min(imagem.width, (dir + 1 + margem) / e) - x,
    a: Math.min(imagem.height, (baixo + 1 + margem) / e) - y,
  };
}

function reduz(imagem: ImageBitmap, lado: number, tipo: string, qualidade: number, corte?: Corte) {
  const { x, y, l, a } = corte ?? { x: 0, y: 0, l: imagem.width, a: imagem.height };
  const escala = Math.min(1, lado / Math.max(l, a));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(l * escala));
  tela.height = Math.max(1, Math.round(a * escala));
  const ctx = tela.getContext("2d")!;
  if (tipo === "image/jpeg") {
    // O JPEG não tem transparência: sem isto, o fundo ficava preto.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tela.width, tela.height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagem, x, y, l, a, 0, 0, tela.width, tela.height);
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
  const corte = semMargens(imagem);
  let grande = await reduz(imagem, LADO, tipo, qualidade, corte);
  while (grande.ficheiro.size > PESO && qualidade > 0.4) {
    qualidade -= 0.15;
    grande = await reduz(imagem, LADO, tipo, qualidade, corte);
  }
  const mini = await reduz(imagem, LADO_MINI, tipo, 0.8, corte);
  imagem.close();
  return { tipo, grande, mini };
}

/** A versão pequena de uma foto já preparada. */
export async function miniDe(foto: Blob) {
  const imagem = await createImageBitmap(foto);
  const mini = await reduz(imagem, LADO_MINI, foto.type, 0.8);
  imagem.close();
  return mini.ficheiro;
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
