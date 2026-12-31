// Atualiza src/lib/referencias.json: energéticos à venda em Portugal, com nome, código de barras e foto.
// Lê só páginas que o robots.txt da loja permite (categoria e produto), uma de cada vez e com pausa.
// Uso: node scripts/referencias.mjs
import { writeFileSync } from "node:fs";

const LOJA = "https://www.auchan.pt";
const CATEGORIA = "/pt/bebidas-e-garrafeira/energeticas/";
const MARCAS = ["Red Bull", "Monster", "Burn", "Rockstar", "Prime", "Celsius", "Reign", "Nocco", "Auchan"];
// A loja abrevia. Aqui ficam os nomes que vêm na lata.
const NOMES = {
  "Monster|Energy Green": "Monster Energy",
  "Monster|Energy Rehab": "Rehab",
  "Monster|Absolute Y Zero": "Absolutely Zero",
  "Monster|Zero": "Monster Energy Zero Sugar",
  "Monster|Ultra White Zero": "Ultra White",
  "Monster|Ultra Gold Zero": "Ultra Gold",
  "Monster|Ultra Peachy": "Ultra Peachy Keen",
  "Monster|Ultra Fiesta": "Ultra Fiesta Mango",
  "Monster|Lando Norris Zero": "Lando Norris Zero Sugar",
  "Monster|Full Throttle Zero": "Full Throttle Zero Sugar",
  "Red Bull|Red": "Red Edition",
  "Red Bull|Tropical": "Yellow Edition",
  "Red Bull|Açái": "Açaí Edition",
  "Red Bull|Cherry Sakura": "Cherry Edition",
  "Red Bull|Summer": "Summer Edition",
  "Red Bull|Winter": "Winter Edition",
  "Nocco|Bcaa Mango": "BCAA Mango",
  "Nocco|Bcaa Miami Strawberrry": "BCAA Miami Strawberry",
  "Nocco|Bcaa+ Maçã": "BCAA+ Maçã",
};
const PEQUENAS = new Set(["de", "do", "da", "e", "com", "sem"]);

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const le = async (caminho) => {
  await pausa(1500);
  const r = await fetch(LOJA + caminho, { headers: { "User-Agent": "Mozilla/5.0 (compatible; catalogo-latas/1.0)" } });
  if (!r.ok) throw new Error(`${caminho}: ${r.status}`);
  return r.text();
};
const ACENTOS = { acute: "\u0301", tilde: "\u0303", cedil: "\u0327", grave: "\u0300", circ: "\u0302" };
const texto = (s) =>
  s
    .replace(/&(\w)(acute|tilde|cedil|grave|circ);/g, (_, l, a) => (l + ACENTOS[a]).normalize("NFC"))
    .replaceAll("&amp;", "&")
    .trim();
const maiuscula = (s) =>
  s
    .toLowerCase()
    .split(" ")
    .map((p, i) => (i && PEQUENAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
const nomeDe = (marca, nome) => (!nome || nome === "Original" ? `${marca} Original` : (NOMES[`${marca}|${nome}`] ?? nome));
const valido = (c) => {
  const d = [...c].map(Number);
  const controlo = d.pop();
  return (10 - (d.reverse().reduce((s, v, i) => s + v * (i % 2 ? 1 : 3), 0) % 10)) % 10 === controlo;
};

const ligacoes = new Set();
for (let inicio = 0; inicio < 240; inicio += 24) {
  const antes = ligacoes.size;
  const pagina = await le(`${CATEGORIA}?start=${inicio}&sz=24`);
  for (const [, l] of pagina.matchAll(/href="(\/pt\/bebidas-e-garrafeira\/energeticas\/[^"?]+\/\d+\.html)/g)) ligacoes.add(l);
  if (ligacoes.size === antes) break;
}

const lista = [];
for (const l of ligacoes) {
  const h = await le(l);
  const nome = texto(h.match(/<h1[^>]*>\s*([^<]+)/)?.[1] ?? "");
  // Só latas avulso
  if (!nome || /\d\s*x\s*\d/i.test(nome)) continue;
  const codigo = [...h.matchAll(/\b(\d{13}|\d{8})\b/g)].map((m) => m[1]).find(valido);
  const foto = h.match(/\/on\/demandware\.static\/[^"'\s?]+\/hi-res\/[^"'\s?]+\.(?:jpg|png)/)?.[0];
  const marca = MARCAS.find((m) => nome.toLowerCase().includes(m.toLowerCase()));
  if (!marca || !codigo) continue;
  const litros = nome.match(/(\d+[.,]\d+)\s*l\b/i)?.[1];
  const curto = nome
    .replace(/\(sdr\)/i, "")
    .replace(/bebidas?\s+energ[eé]ticas?/i, "")
    .replace(new RegExp(`\\b${marca}\\b`, "i"), "")
    .replace(/\d+[.,]\d+\s*l\b/i, "")
    .replace(/\blata\b/i, "")
    .replace(/\s+/g, " ")
    .trim();
  lista.push({
    marca,
    nome: nomeDe(marca, maiuscula(curto)),
    ml: litros ? Math.round(Number(litros.replace(",", ".")) * 1000) : null,
    codigo,
    foto: foto ? LOJA + foto : null,
    pagina: LOJA + l,
  });
}
lista.sort((a, b) => a.marca.localeCompare(b.marca, "pt") || a.nome.localeCompare(b.nome, "pt"));
if (lista.length < 10) throw new Error(`Só ${lista.length} latas: a página da loja deve ter mudado. Nada foi gravado.`);
writeFileSync(
  new URL("../src/lib/referencias.json", import.meta.url),
  JSON.stringify({ em: new Date().toISOString().slice(0, 10), latas: lista }, null, 1) + "\n",
);
console.log(`${lista.length} latas`);
