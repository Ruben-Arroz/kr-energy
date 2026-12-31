// Ajudas partilhadas por quem desenha os rótulos.

/** Números aleatórios com semente: o rótulo sai sempre igual. */
export const sorte = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export const mistura = (a, b, t) => {
  const x = hex(a),
    y = hex(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};

/** Desenha também dos dois lados, para não haver costura. */
export const emVolta = (g, w, x, r, f) => {
  for (const d of [-w, 0, w])
    if (x + d > -r && x + d < w + r) {
      g.save();
      g.translate(x + d, 0);
      f();
      g.restore();
    }
};

/** Um campo suave, entre 0 e 1, que se repete a cada volta da lata. y não pode ser negativo. */
export const ruidoDe = (r) => {
  const P = Array.from({ length: 4096 }, r),
    v = (x, y, nx) => P[((((x % nx) + nx) % nx) * 73 + y * 179 + nx * 31) & 4095];
  return (x, y, nx) => {
    x *= nx;
    y *= nx * 0.45;
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j,
      s = a * a * (3 - 2 * a),
      t = b * b * (3 - 2 * b);
    return (
      (v(i, j, nx) * (1 - s) + v(i + 1, j, nx) * s) * (1 - t) +
      (v(i, j + 1, nx) * (1 - s) + v(i + 1, j + 1, nx) * s) * t
    );
  };
};
