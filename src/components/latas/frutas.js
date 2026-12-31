// Frutas desenhadas por código, com perto de 240 pontos de altura e o centro em (0, 0).
// f: { cor, folha, traco, luz }. folha é a segunda cor: folhas, casca ou miolo, conforme a fruta.
import { mistura, sorte } from "./tinta";

const T = Math.PI * 2;

// Contorno por fora, tinta por cima
function pinta(g, f, cor, esp = 16) {
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = f.traco;
  g.lineWidth = esp;
  g.stroke();
  g.fillStyle = cor;
  g.fill();
}
function risca(g, cor, esp, traca) {
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = cor;
  g.lineWidth = esp;
  g.beginPath();
  traca();
  g.stroke();
}
const bola = (g, x, y, r) => {
  g.beginPath();
  g.arc(x, y, r, 0, T);
};
/** Folha com a nervura do meio, a nascer em (x, y), virada para a e com l de comprimento. */
function folha(g, f, x, y, a, l) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(l * 0.25, -l * 0.42, l * 0.75, -l * 0.34, l, 0);
  g.bezierCurveTo(l * 0.72, l * 0.26, l * 0.3, l * 0.3, 0, 0);
  g.closePath();
  pinta(g, f, f.folha);
  risca(g, f.traco, 5, () => {
    g.moveTo(l * 0.1, 0);
    g.quadraticCurveTo(l * 0.5, -l * 0.07, l * 0.78, -l * 0.01);
  });
  g.restore();
}
const pe = (g, f, traca) => {
  risca(g, f.traco, 26, traca);
  risca(g, f.folha, 11, traca);
};
const brilho = (g, f, x, y, r, a = 3.4, b = 4.5) => risca(g, f.luz, 10, () => g.arc(x, y, r, a, b));

// Rodela de limão, lima ou laranja, com a folha por trás
function rodela(g, f) {
  folha(g, f, 58, -84, -0.62, 104);
  bola(g, 0, 8, 110);
  pinta(g, f, f.cor);
  bola(g, 0, 8, 97);
  g.fillStyle = mistura(f.cor, "#ffffff", 0.82);
  g.fill();
  g.fillStyle = f.cor;
  for (let i = 0; i < 10; i++) {
    g.save();
    g.translate(0, 8);
    g.rotate((i / 10) * T + 0.15);
    g.beginPath();
    g.moveTo(12, 0);
    g.lineTo(80, -21);
    g.quadraticCurveTo(93, 0, 80, 21);
    g.closePath();
    g.fill();
    g.restore();
  }
}

// Framboesa ou amora: bagos pequenos, mais estreita em baixo
function bagos(g, f) {
  const b = [];
  for (const [y, n, l] of [
    [-34, 4, 47],
    [2, 5, 41],
    [38, 4, 44],
    [72, 3, 40],
    [100, 1, 0],
  ])
    for (let i = 0; i < n; i++) b.push([(i - (n - 1) / 2) * l, y]);
  g.fillStyle = g.strokeStyle = f.traco;
  for (const [x, y] of b) {
    bola(g, x, y, 39);
    g.fill();
  }
  b.forEach(([x, y], i) => {
    bola(g, x, y, 27);
    g.fillStyle = mistura(f.cor, "#000000", (i % 3) * 0.09);
    g.fill();
    bola(g, x - 8, y - 9, 6);
    g.fillStyle = mistura(f.cor, "#ffffff", 0.62);
    g.fill();
  });
  for (const a of [-2.75, -2.15, -1.57, -0.99, -0.39]) folha(g, f, 0, -58, a, 74);
}

/** Cada fruta desenha-se na origem. */
export const FRUTA = {
  ginja(g, f) {
    g.lineCap = "round";
    g.strokeStyle = f.traco;
    g.lineWidth = 20;
    const pes = () => {
      g.beginPath();
      g.moveTo(-52, 40);
      g.quadraticCurveTo(-30, -60, 40, -118);
      g.quadraticCurveTo(50, -40, 62, 30);
      g.stroke();
    };
    pes();
    g.strokeStyle = f.folha;
    g.lineWidth = 9;
    pes();
    g.fillStyle = f.folha;
    g.strokeStyle = f.traco;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(40, -118);
    g.quadraticCurveTo(100, -180, 168, -128);
    g.quadraticCurveTo(110, -84, 40, -118);
    g.fill();
    g.stroke();
    for (const [a, b] of [
      [-52, 72],
      [64, 62],
    ]) {
      g.fillStyle = f.cor;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(a, b, 56, 0, T);
      g.fill();
      g.stroke();
      g.strokeStyle = f.luz;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(a, b, 36, 3.4, 4.5);
      g.stroke();
      g.strokeStyle = f.traco;
    }
  },

  malagueta(g, f) {
    g.lineJoin = "round";
    g.strokeStyle = f.traco;
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(-44, -110);
    g.bezierCurveTo(-70, 10, -20, 130, 96, 196);
    g.bezierCurveTo(60, 90, 62, 0, 44, -110);
    g.closePath();
    g.stroke();
    g.fillStyle = f.cor;
    g.fill();
    g.strokeStyle = f.luz;
    g.lineWidth = 11;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-22, -70);
    g.bezierCurveTo(-34, 10, -8, 70, 26, 112);
    g.stroke();
    g.strokeStyle = f.traco;
    g.lineWidth = 16;
    g.fillStyle = f.folha;
    g.beginPath();
    g.moveTo(-54, -100);
    g.quadraticCurveTo(-40, -146, -8, -146);
    g.quadraticCurveTo(0, -190, 34, -206);
    g.lineTo(46, -190);
    g.quadraticCurveTo(22, -170, 18, -144);
    g.quadraticCurveTo(50, -140, 56, -98);
    g.quadraticCurveTo(0, -126, -54, -100);
    g.closePath();
    g.stroke();
    g.fill();
  },

  limao: rodela,
  lima: rodela,
  laranja: rodela,
  framboesa: bagos,
  amora: bagos,

  maca(g, f) {
    pe(g, f, () => {
      g.moveTo(0, -58);
      g.quadraticCurveTo(2, -98, 22, -122);
    });
    folha(g, f, 12, -84, -0.42, 98);
    g.beginPath();
    g.moveTo(0, -60);
    g.bezierCurveTo(-34, -92, -112, -78, -112, 8);
    g.bezierCurveTo(-112, 78, -62, 124, -28, 118);
    g.quadraticCurveTo(0, 108, 28, 118);
    g.bezierCurveTo(62, 124, 112, 78, 112, 8);
    g.bezierCurveTo(112, -78, 34, -92, 0, -60);
    g.closePath();
    pinta(g, f, f.cor);
    risca(g, f.traco, 7, () => {
      g.moveTo(-26, -52);
      g.quadraticCurveTo(0, -34, 26, -52);
    });
    brilho(g, f, -28, 14, 58, 3.05, 4.2);
  },

  pessego(g, f) {
    folha(g, f, 6, -78, -0.5, 112);
    folha(g, f, -2, -80, -2.55, 76);
    bola(g, 0, 18, 104);
    pinta(g, f, f.cor);
    g.save();
    g.clip();
    // A face que apanhou sol
    bola(g, 92, 62, 112);
    g.fillStyle = mistura(f.cor, "#d3203a", 0.4);
    g.fill();
    g.restore();
    risca(g, f.traco, 7, () => {
      g.moveTo(4, -84);
      g.quadraticCurveTo(-52, -6, -10, 92);
    });
    brilho(g, f, -8, 20, 74, 3.2, 3.95);
  },

  manga(g, f) {
    g.save();
    g.rotate(0.5);
    folha(g, f, 2, -112, -0.35, 100);
    pe(g, f, () => {
      g.moveTo(0, -104);
      g.lineTo(-2, -128);
    });
    g.beginPath();
    g.moveTo(-8, -112);
    g.bezierCurveTo(62, -122, 112, -40, 88, 42);
    g.bezierCurveTo(70, 108, 2, 136, -48, 102);
    g.bezierCurveTo(-104, 62, -92, -92, -8, -112);
    g.closePath();
    pinta(g, f, f.cor);
    g.save();
    g.clip();
    bola(g, 82, -70, 104);
    g.fillStyle = mistura(f.cor, "#d8232f", 0.62);
    g.fill();
    bola(g, 96, -84, 72);
    g.fillStyle = mistura(f.cor, "#d8232f", 0.86);
    g.fill();
    g.restore();
    brilho(g, f, -8, 6, 60, 2.75, 3.7);
    g.restore();
  },

  ananas(g, f) {
    for (const [a, l] of [
      [-2.5, 78],
      [-0.64, 78],
      [-2.15, 100],
      [-0.99, 100],
      [-1.57, 118],
    ])
      folha(g, f, 0, -26, a, l);
    g.beginPath();
    g.ellipse(0, 46, 66, 86, 0, 0, T);
    pinta(g, f, f.cor);
    g.save();
    g.clip();
    risca(g, mistura(f.cor, f.traco, 0.62), 7, () => {
      for (let i = -6; i < 7; i++) {
        g.moveTo(i * 32 - 90, -60);
        g.lineTo(i * 32 + 90, 150);
        g.moveTo(i * 32 + 90, -60);
        g.lineTo(i * 32 - 90, 150);
      }
    });
    g.restore();
    brilho(g, f, 0, 46, 52, 2.7, 3.5);
  },

  melancia(g, f) {
    g.save();
    g.rotate(-0.32);
    const fatia = (r) => {
      g.beginPath();
      g.arc(0, -52, r, 0.08, Math.PI - 0.08);
      g.closePath();
    };
    fatia(134);
    pinta(g, f, f.folha);
    fatia(114);
    g.fillStyle = mistura(f.folha, "#ffffff", 0.78);
    g.fill();
    fatia(102);
    g.fillStyle = f.cor;
    g.fill();
    g.fillStyle = f.traco;
    for (const [x, y, a] of [
      [-56, -16, 0.5],
      [-20, -20, 0.2],
      [20, -20, -0.2],
      [56, -16, -0.5],
      [-34, 16, 0.4],
      [2, 20, 0],
      [36, 14, -0.4],
    ]) {
      g.beginPath();
      g.ellipse(x, y, 6.5, 11, a, 0, T);
      g.fill();
    }
    g.restore();
  },

  morango(g, f) {
    g.beginPath();
    g.moveTo(0, 122);
    g.bezierCurveTo(-40, 104, -104, 26, -94, -30);
    g.bezierCurveTo(-84, -76, -30, -74, 0, -58);
    g.bezierCurveTo(30, -74, 84, -76, 94, -30);
    g.bezierCurveTo(104, 26, 40, 104, 0, 122);
    g.closePath();
    pinta(g, f, f.cor);
    g.fillStyle = f.luz;
    for (const [x, y] of [
      [-56, -18],
      [-20, -14],
      [20, -14],
      [56, -18],
      [-40, 18],
      [0, 22],
      [40, 18],
      [-22, 54],
      [22, 54],
      [0, 84],
    ]) {
      g.beginPath();
      g.ellipse(x, y, 5, 9, 0, 0, T);
      g.fill();
    }
    for (const a of [0.42, 2.72, -0.35, -2.79, -1.05, -2.09]) folha(g, f, 0, -62, a, 72);
  },

  mirtilo(g, f) {
    folha(g, f, 26, -72, -0.55, 112);
    [
      [0, -42],
      [-60, 46],
      [60, 50],
    ].forEach(([x, y], i) => {
      bola(g, x, y, 62);
      pinta(g, f, mistura(f.cor, "#ffffff", i * 0.07));
      // A coroa
      g.fillStyle = mistura(f.cor, "#000000", 0.5);
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * T + 0.3,
          r = k % 2 ? 11 : 26;
        g.lineTo(x + 8 + Math.cos(a) * r, y - 6 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      brilho(g, f, x, y, 44, 2.9, 3.9);
    });
  },

  uva(g, f) {
    pe(g, f, () => {
      g.moveTo(0, -70);
      g.quadraticCurveTo(0, -104, 16, -126);
    });
    folha(g, f, 6, -92, -0.25, 108);
    for (const [y, n] of [
      [-48, 4],
      [-2, 3],
      [44, 2],
      [88, 1],
    ])
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 54;
        bola(g, x, y, 32);
        pinta(g, f, mistura(f.cor, "#000000", ((i + n) % 2) * 0.14), 13);
        bola(g, x - 10, y - 11, 7);
        g.fillStyle = mistura(f.cor, "#ffffff", 0.65);
        g.fill();
      }
  },

  maracuja(g, f) {
    bola(g, 0, 0, 112);
    pinta(g, f, f.folha);
    bola(g, 0, 0, 94);
    g.fillStyle = mistura(f.folha, "#ffffff", 0.84);
    g.fill();
    bola(g, 0, 0, 78);
    g.fillStyle = f.cor;
    g.fill();
    const r = sorte(3);
    for (let i = 0; i < 17; i++) {
      const fora = i < 11,
        a = (fora ? i / 11 : (i - 11) / 6) * T + r() * 0.3,
        q = fora ? 58 : 26;
      g.save();
      g.translate(Math.cos(a) * q, Math.sin(a) * q);
      g.rotate(a);
      g.beginPath();
      g.ellipse(0, 0, 14, 9, 0, 0, T);
      g.fillStyle = f.traco;
      g.fill();
      g.beginPath();
      g.ellipse(-4, -3, 4, 2.4, 0, 0, T);
      g.fillStyle = f.luz;
      g.fill();
      g.restore();
    }
    brilho(g, f, 0, 0, 103, 3.5, 4.3);
  },

  figo(g, f) {
    const forma = (k) => {
      const e = 92 * k;
      g.beginPath();
      g.moveTo(0, -e * 1.3);
      g.bezierCurveTo(e * 0.22, -e * 0.8, e, -e * 0.45, e * 0.98, e * 0.25);
      g.bezierCurveTo(e * 0.88, e * 1.08, -e * 0.88, e * 1.08, -e * 0.98, e * 0.25);
      g.bezierCurveTo(-e, -e * 0.45, -e * 0.22, -e * 0.8, 0, -e * 1.3);
    };
    forma(1.12);
    pinta(g, f, f.folha);
    forma(0.95);
    g.fillStyle = mistura(f.cor, "#fff3dc", 0.82);
    g.fill();
    forma(0.78);
    g.fillStyle = f.cor;
    g.fill();
    const r = sorte(12);
    g.fillStyle = mistura(f.cor, "#fff3dc", 0.82);
    for (let i = 0; i < 60; i++) {
      const a = r() * T,
        q = (0.32 + r() * 0.58) * 60;
      g.beginPath();
      g.ellipse(Math.cos(a) * q, Math.sin(a) * q + 12, 4.4, 2.2, a, 0, T);
      g.fill();
    }
    g.fillStyle = mistura(f.cor, f.traco, 0.55);
    g.beginPath();
    g.ellipse(0, 12, 9, 19, 0, 0, T);
    g.fill();
  },

  coco(g, f) {
    bola(g, 0, 0, 114);
    pinta(g, f, f.cor);
    const r = sorte(6);
    risca(g, mistura(f.cor, f.traco, 0.55), 4, () => {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * T + r() * 0.1;
        g.moveTo(Math.cos(a) * 98, Math.sin(a) * 98);
        g.lineTo(Math.cos(a + 0.05) * (106 + r() * 8), Math.sin(a + 0.05) * (106 + r() * 8));
      }
    });
    bola(g, 0, 0, 94);
    g.fillStyle = f.folha;
    g.fill();
    bola(g, 0, 0, 62);
    g.fillStyle = mistura(f.folha, f.cor, 0.24);
    g.fill();
    bola(g, 10, 12, 50);
    g.fillStyle = mistura(f.folha, f.cor, 0.1);
    g.fill();
  },

  hortela(g, f) {
    pe(g, f, () => {
      g.moveTo(0, 124);
      g.quadraticCurveTo(8, 40, 0, -20);
    });
    const verde = { ...f, folha: f.cor };
    for (const [x, y, a, l] of [
      [2, 70, 0.1, 96],
      [2, 70, 3.04, 96],
      [2, 14, -0.42, 112],
      [2, 14, -2.72, 112],
      [0, -26, -1.05, 92],
      [0, -26, -2.09, 92],
    ])
      folha(g, verde, x, y, a, l);
  },
};
