export type Lata = {
  id: string;
  nome: string;
  sabor: string;
  texto: string;
  cores: string[];
  fundo: string[];
  logo: string;
  contorno: string | null;
  tinta: string;
  base: string;
  metal: number;
};

// cores: arte da lata. fundo: a mesma arte, em tons próximos, para o cenário.
export const LATAS: Lata[] = [
  {
    id: "original",
    nome: "Original",
    sabor: "Energético clássico",
    texto: "Alumínio à vista e letras pretas. É a lata de onde saem todas as outras.",
    cores: ["#d9dcda", "#ffffff", "#aeb4b1"],
    fundo: ["#1b1d1d", "#2b2e2e", "#0e0f0f"],
    logo: "#0c0d0d",
    contorno: null,
    tinta: "#f4f5f3",
    base: "#161717",
    metal: 0.95,
  },
  {
    id: "calcada",
    nome: "Calçada",
    sabor: "Ginja",
    texto: "As ondas da calçada portuguesa, pedra a pedra, com ginjas caídas no passeio.",
    cores: ["#f3efe6", "#1c1a1c", "#6f6a66", "#bdb5a8", "#c30f2f", "#2f6b3c"],
    fundo: ["#a30d28", "#7d0a20", "#5c0718", "#8f0b24", "#e8405a", "#5c0718"],
    logo: "#c30f2f",
    contorno: "#f3efe6",
    tinta: "#fff4ea",
    base: "#7d0a20",
    metal: 0.45,
  },
  {
    id: "mare",
    nome: "Maré",
    sabor: "Limão e flor de sal",
    texto: "O mar cortado em linhas, como numa gravura. O sol é uma rodela de limão.",
    cores: ["#bfe9e4", "#f6f3d2", "#2aa3b0", "#07364f", "#fbfdf6", "#ffd52e", "#fff6c4"],
    fundo: ["#1a8a9c", "#3aa9b3", "#147a8e", "#052c42", "#5cc0c6", "#ffd52e", "#fff0a0"],
    logo: "#07364f",
    contorno: "#fbfdf6",
    tinta: "#fbfdf6",
    base: "#0a4660",
    metal: 0.6,
  },
  {
    id: "brasa",
    nome: "Brasa",
    sabor: "Manga e malagueta",
    texto: "Lava em faixas, da cor da manga madura até ao vermelho da malagueta.",
    cores: ["#3a0713", "#ff8a1f", "#ffc233", "#f2501d", "#ffdf7a", "#d4122a", "#3f7a2c"],
    fundo: ["#b83210", "#d9480f", "#e55a12", "#c93c0e", "#f07a1c", "#a81420", "#7a2410"],
    logo: "#fff3d6",
    contorno: "#3a0713",
    tinta: "#fff3d6",
    base: "#a62c0c",
    metal: 0.75,
  },
  {
    id: "azulejo",
    nome: "Azulejo",
    sabor: "Mirtilo",
    texto: "Azulejos pintados à mão, nenhum igual ao outro, com mirtilos nos medalhões.",
    cores: ["#f7f8f4", "#dfe8f0", "#1d4fb8", "#12307f", "#f2b632", "#a9bfe0"],
    fundo: ["#1c49ad", "#1a43a0", "#2a5cc6", "#2454bb", "#3a6dd6", "#17398c"],
    logo: "#12307f",
    contorno: "#f7f8f4",
    tinta: "#f7f8f4",
    base: "#173a8f",
    metal: 0.35,
  },
  {
    id: "figueira",
    nome: "Figueira",
    sabor: "Figo e amora",
    texto: "Uma figueira numa noite de verão, com os figos abertos e a lua por trás.",
    cores: ["#1d0b33", "#4a1a5e", "#1f4a44", "#4f8a5b", "#5b2370", "#e2456f", "#a9d08a", "#ffe9c2"],
    fundo: ["#1d0b33", "#3c1650", "#2c1546", "#46205f", "#5b2370", "#93305f", "#6a3a80", "#8a5a92"],
    logo: "#ffe9c2",
    contorno: "#1d0b33",
    tinta: "#ffe9c2",
    base: "#2a1040",
    metal: 0.7,
  },
];
