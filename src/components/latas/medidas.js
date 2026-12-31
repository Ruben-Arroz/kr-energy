// Medidas reais das latas, em centímetros. Sem dependências: serve à cena 3D e à cena plana.

/** R: raio do corpo. A: altura total. gola: raio por baixo da tampa. borda: raio da recravação. */
export const FORMATOS = {
  lata500: { nome: "500 ml", ml: 500, R: 3.31, A: 16.8, gola: 2.61, borda: 2.72 },
  fina330: { nome: "330 ml fina", ml: 330, R: 2.87, A: 14.55, gola: 2.61, borda: 2.72 },
  fina250: { nome: "250 ml fina", ml: 250, R: 2.65, A: 13.4, gola: 2.41, borda: 2.52 },
};

// Proporção do rótulo planificado: é igual nos três formatos, por isso a mesma arte serve a todos
export const PROPORCAO = 2048 / 1456;

/** Alturas entre as quais fica o rótulo. */
export function faixa({ R }) {
  const de = 0.287 * R;
  return [de, de + (2 * Math.PI * R) / PROPORCAO];
}

/** Metade do corte da lata, do apoio até à gola: [raio, altura]. */
export function perfil({ R, A, gola }) {
  const apoio = R * 0.72,
    pontos = [];
  // Fundo: do anel de apoio até à parede
  for (const [r, y] of [
    [0, 0],
    [0.09, 0.02],
    [0.22, 0.1],
    [0.42, 0.29],
    [0.63, 0.55],
    [0.8, 0.85],
    [0.92, 1.16],
    [0.98, 1.48],
    [1, 1.85],
  ])
    pontos.push([apoio + (R - apoio) * r, y * (R / 3.31)]);
  // Gola: cone com as duas pontas arredondadas
  const alto = 0.85 + (R - gola) * 1.95,
    fim = A - 0.42;
  for (let i = 0; i <= 18; i++) {
    const t = i / 18,
      s = t - (Math.sin(t * Math.PI * 2) / (Math.PI * 2)) * 0.92;
    pontos.push([R - (R - gola) * s, fim - alto + alto * t]);
  }
  pontos.push([gola, A - 0.3], [gola + 0.03, A - 0.24]);
  return pontos;
}

export const CORES_METAL = {
  prata: { nome: "Prata", cor: "#d8dcda" },
  preto: { nome: "Preto", cor: "#1c1d1e" },
  branco: { nome: "Branco", cor: "#f1f2ef" },
  dourado: { nome: "Dourado", cor: "#d9a441" },
  vermelho: { nome: "Vermelho", cor: "#c3122c" },
  laranja: { nome: "Laranja", cor: "#e8641b" },
  verde: { nome: "Verde", cor: "#2f9a4a" },
  azul: { nome: "Azul", cor: "#1f56c4" },
  roxo: { nome: "Roxo", cor: "#6a2ba0" },
};

/** Lugar de cada lata na fila final: [coluna, linha], com o centro em 0. Em ecrãs estreitos são duas linhas. */
export function arruma(n, estreito) {
  const porLinha = estreito && n > 3 ? Math.ceil(n / 2) : n,
    linhas = Math.ceil(n / porLinha);
  return {
    porLinha,
    lugar(k) {
      const linha = Math.floor(k / porLinha),
        nesta = linha < linhas - 1 ? porLinha : n - porLinha * linha;
      return [(k % porLinha) - (nesta - 1) / 2, linhas === 1 ? 0 : linha ? -1 : 1];
    },
  };
}
