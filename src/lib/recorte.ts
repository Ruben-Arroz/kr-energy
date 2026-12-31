/**
 * Tira o fundo branco de uma foto de loja. Uma lata em pé é sempre um só bloco, tanto em cada linha
 * como em cada coluna: basta saber onde começa e onde acaba. Isso resolve as latas brancas, onde
 * procurar só "o que não é branco" deixava buracos.
 */

type Bordas = { de: Float32Array; ate: Float32Array };

const mediana = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];

/** Alisa as bordas: um valor muito longe dos vizinhos é sujidade ou um reflexo branco na lata. */
function alisa(v: Float32Array, de: number, ate: number, raio: number, desvio: number) {
  const certo = v.slice();
  for (let i = de; i <= ate; i++) {
    const vizinhos: number[] = [];
    for (let k = Math.max(de, i - raio); k <= Math.min(ate, i + raio); k++) vizinhos.push(v[k]);
    const m = mediana(vizinhos);
    if (Math.abs(v[i] - m) > desvio) certo[i] = m;
  }
  for (let i = de; i <= ate; i++) {
    let soma = 0;
    let n = 0;
    for (let k = Math.max(de, i - 2); k <= Math.min(ate, i + 2); k++, n++) soma += certo[k];
    v[i] = soma / n;
  }
}

/**
 * Muda a transparência dos pontos no próprio lugar. Devolve false, sem mexer em nada, se a foto não
 * tiver fundo branco ou se o que sobra não parecer uma lata.
 */
export function recorta(d: Uint8ClampedArray, w: number, h: number): boolean {
  const pontas = [0, w - 1, (h - 1) * w, h * w - 1].map((i) => i * 4);
  // Já vinha recortada
  if (pontas.every((o) => d[o + 3] === 0)) return true;
  // Quanto falta a cada ponto para ser branco. O JPEG suja um pouco o branco à volta da lata.
  const claro = new Uint8Array(w * h);
  for (let i = 0, o = 0; i < w * h; i++, o += 4) claro[i] = 255 - Math.min(d[o], d[o + 1], d[o + 2]);
  if (pontas.some((o) => claro[o / 4] > 8 || d[o + 3] < 255)) return false;

  const SUJO = 14;
  const linhas: Bordas = { de: new Float32Array(h).fill(w), ate: new Float32Array(h).fill(-1) };
  const colunas: Bordas = { de: new Float32Array(w).fill(h), ate: new Float32Array(w).fill(-1) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (claro[y * w + x] <= SUJO) continue;
      linhas.de[y] = Math.min(linhas.de[y], x);
      linhas.ate[y] = Math.max(linhas.ate[y], x);
      colunas.de[x] = Math.min(colunas.de[x], y);
      colunas.ate[x] = Math.max(colunas.ate[x], y);
    }
  }
  const limites = (b: Bordas, n: number, minimo: number) => {
    let a = 0;
    let z = n - 1;
    while (a < z && b.ate[a] - b.de[a] < minimo) a++;
    while (z > a && b.ate[z] - b.de[z] < minimo) z--;
    return [a, z];
  };
  const [cima, baixo] = limites(linhas, h, w * 0.04);
  const [esq, dir] = limites(colunas, w, h * 0.04);
  const [largura, altura] = [dir - esq + 1, baixo - cima + 1];
  // Uma lata é entre 1,5 e 4 vezes mais alta do que larga, e a direito na maior parte da altura
  if (altura < h * 0.3 || altura / largura < 1.5 || altura / largura > 4) return false;
  let direitas = 0;
  for (let y = cima; y <= baixo; y++) direitas += Number(linhas.ate[y] - linhas.de[y] > largura * 0.94);
  if (direitas < altura * 0.7) return false;

  // O corpo da lata é a direito: aí, uma borda fora do sítio é um reflexo branco
  const raio = Math.max(4, Math.round(altura * 0.03));
  alisa(linhas.de, cima, baixo, raio, 2.5);
  alisa(linhas.ate, cima, baixo, raio, 2.5);
  const lado = Math.max(4, Math.round(largura * 0.04));
  alisa(colunas.de, esq, dir, lado, 4);
  alisa(colunas.ate, esq, dir, lado, 4);

  // Um ponto e meio para dentro, para não ficar um fio branco à volta
  const APERTA = 1.5;
  const dentro = (v: number, b: Bordas, i: number) =>
    Math.min(1, Math.max(0, Math.min(v - b.de[i] - APERTA, b.ate[i] - APERTA - v) + 0.5));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fora = y < cima || y > baixo || x < esq || x > dir;
      d[(y * w + x) * 4 + 3] = fora ? 0 : Math.round(255 * dentro(x, linhas, y) * dentro(y, colunas, x));
    }
  }
  return true;
}

/** O retângulo com a lata, depois de recortada. */
export function limitesDaLata(d: Uint8ClampedArray, w: number, h: number) {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] < 24) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, l: x1 + 1 - x0, a: y1 + 1 - y0 };
}

const TONS = 36;

/**
 * A cor por que se reconhece a lata, em #rrggbb. Uma lata preta com desenho verde é verde: o preto,
 * o branco e o alumínio só contam quando não há mais nada.
 */
export function corDaLata(d: Uint8ClampedArray): string {
  // Por cada fatia de tom: peso, pontos, vermelho, verde e azul
  const tons = Array.from({ length: TONS }, () => [0, 0, 0, 0, 0]);
  const neutro = [0, 0, 0, 0];
  let pontos = 0;
  for (let o = 0; o < d.length; o += 12) {
    if (d[o + 3] < 200) continue;
    const [r, g, b] = [d[o], d[o + 1], d[o + 2]];
    const maior = Math.max(r, g, b);
    const viva = maior - Math.min(r, g, b);
    pontos++;
    [1, r, g, b].forEach((v, i) => (neutro[i] += v));
    if (viva < 60) continue;
    const sexto =
      maior === r ? (g - b) / viva : maior === g ? 2 + (b - r) / viva : 4 + (r - g) / viva;
    const tom = tons[Math.floor(((sexto + 6) % 6) * (TONS / 6)) % TONS];
    const peso = viva / 255;
    [peso, 1, r * peso, g * peso, b * peso].forEach((v, i) => (tom[i] += v));
  }
  if (!pontos) return "#c9cdcb";
  // Cada fatia com as duas do lado, para um tom não ficar dividido a meio
  const juntas = tons.map((_, i) =>
    [0, 1, 2, 3, 4].map((k) => [-1, 0, 1].reduce((s, v) => s + tons[(i + v + TONS) % TONS][k], 0)),
  );
  const [peso, quantos, ...rgb] = juntas.reduce((a, b) => (b[0] > a[0] ? b : a));
  const cor = quantos > pontos * 0.04 ? rgb.map((v) => v / peso) : neutro.slice(1).map((v) => v / neutro[0]);
  return `#${cor.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}
