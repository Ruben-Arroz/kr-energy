import { usaLetras } from "./rotulos";

/** Os rótulos são desenhados com as letras do site, por isso têm de estar carregadas antes. */
export async function preparaLetras() {
  const estilo = getComputedStyle(document.body);
  const letras = {
    titulo: estilo.getPropertyValue("--letra-titulo").trim(),
    texto: estilo.getPropertyValue("--letra-texto").trim(),
  };
  // Sem as letras do site, os rótulos saem com as do sistema: não é razão para não haver latas
  await Promise.allSettled([
    document.fonts.load(`800 40px ${letras.titulo}`),
    document.fonts.load(`600 20px ${letras.texto}`),
  ]);
  usaLetras(letras);
}
