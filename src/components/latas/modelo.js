// A lata em 3D: corpo, gola, tampa com recravação, linha de abertura, rebite, anilha e fundo.
import * as THREE from "three";
import { LOGO } from "@/components/ui/logo-paths";
import { CORES_METAL, FORMATOS, faixa, perfil } from "./medidas";

const T = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;
const suave = (a, b, v) => {
  v = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
// Do centro para fora, a face visível é a de baixo. virado: a de cima.
const torno = (pts, s = 144, virado = false) =>
  new THREE.LatheGeometry(
    (virado ? pts.toReversed() : pts).map((p) => new THREE.Vector2(...p)),
    s,
  );
const telaDe = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// Estúdio: painéis de luz compridos, para o metal ter reflexos altos e nítidos. Por cima, duas
// faixas com escuro no meio: um teto todo branco apagava o relevo da tampa.
export function estudio(render) {
  const c = new THREE.Scene();
  c.background = new THREE.Color(0x15171a);
  const painel = (x, y, z, w, h, i, cor = 0xffffff) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    c.add(m);
  };
  painel(-9, 1, 5, 3.6, 17, 7);
  painel(9.5, 0, 3, 1.5, 17, 12);
  painel(3.5, 2, 11, 5, 12, 1);
  painel(-3, 0, 11, 7, 16, 0.75);
  painel(-7.5, 9, -2, 4.2, 15, 5.5);
  painel(7, 9, -5, 2.2, 15, 7);
  painel(0, 12, 0, 7, 7, 0.55);
  painel(1, 11, 7, 9, 3, 1.6);
  painel(0, -10, 3, 12, 8, 0.7);
  painel(-6, 0, -9, 5, 14, 4);
  painel(8, 0, -8, 4, 14, 4);
  const pm = new THREE.PMREMGenerator(render),
    e = pm.fromScene(c, 0.02).texture;
  pm.dispose();
  return e;
}

// De um mapa de alturas para um mapa de normais
function relevo(a, w, h, forca, volta = false) {
  const c = telaDe(w, h),
    g = c.getContext("2d"),
    im = g.createImageData(w, h),
    X = volta ? (x) => mod(x, w) : (x) => Math.min(w - 1, Math.max(0, x)),
    Y = volta ? (y) => mod(y, h) : (y) => Math.min(h - 1, Math.max(0, y));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (a[y * w + X(x + 1)] - a[y * w + X(x - 1)]) * forca,
        dy = (a[Y(y + 1) * w + x] - a[Y(y - 1) * w + x]) * forca,
        n = Math.hypot(dx, dy, 2),
        o = (y * w + x) * 4;
      im.data[o] = ((-dx / n) * 0.5 + 0.5) * 255;
      im.data[o + 1] = ((dy / n) * 0.5 + 0.5) * 255;
      im.data[o + 2] = ((2 / n) * 0.5 + 0.5) * 255;
      im.data[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return c;
}

// Condensação: gotas pequenas em relevo
function gotas() {
  const w = 1024,
    h = 720,
    a = new Float32Array(w * h);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const q = 1.2 + Math.pow(r(), 5) * 8,
      x = r() * w,
      y = r() * h,
      e = 1 + r() * 0.35;
    for (let j = -Math.ceil(q * e); j <= q * e; j++)
      for (let k = -Math.ceil(q); k <= q; k++) {
        const d = (k * k) / (q * q) + (j * j) / (q * q * e * e);
        if (d < 1) {
          const o = mod((y + j) | 0, h) * w + mod((x + k) | 0, w);
          a[o] = Math.max(a[o], Math.sqrt(1 - d) * q);
        }
      }
  }
  const t = new THREE.CanvasTexture(relevo(a, w, h, 1, true));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---------- tampa ----------
// Contas feitas para uma tampa com 2,72 cm de raio. x: para a direita. z: para o lado da abertura.
const CHAO = 2.02; // raio da parte plana
const elipse = (x, z, cx, cz, rx, rz) => {
  // distância aproximada a uma elipse: negativa por dentro
  const a = Math.hypot((x - cx) / rx, (z - cz) / rz);
  return ((a - 1) * Math.min(rx, rz) * 2 * Math.max(rx, rz)) / (rx + rz);
};
/** Contorno da anilha, visto de cima. aperta: para dentro, em centímetros. */
function contornoAnilha(aperta = 0) {
  const p = new THREE.Shape(),
    l = 0.8 - aperta,
    n = 0.66 - aperta,
    c = -1.82 + aperta;
  p.moveTo(0, n);
  p.bezierCurveTo(l * 0.62, n, l * 0.96, n - 0.26, l, -0.02);
  p.bezierCurveTo(l * 1.02, -0.5, l * 0.98, -0.95, l * 0.9, -1.25);
  p.bezierCurveTo(l * 0.8, c + 0.16, l * 0.45, c, 0, c);
  p.bezierCurveTo(-l * 0.45, c, -l * 0.8, c + 0.16, -l * 0.9, -1.25);
  p.bezierCurveTo(-l * 0.98, -0.95, -l * 1.02, -0.5, -l, -0.02);
  p.bezierCurveTo(-l * 0.96, n - 0.26, -l * 0.62, n, 0, n);
  return p;
}

function alturaTampa(x, z) {
  let h = 0;
  // Rebaixo em gota onde assentam a anilha e a abertura
  const t = Math.min(1, Math.max(0, (z + 1.05) / 1.85)),
    gota = Math.hypot(x, z + 1.05 - 1.85 * t) - (0.92 + 0.36 * t);
  h -= 0.05 * (1 - suave(-0.07, 0.05, gota));
  h += 0.018 * Math.exp(-((gota - 0.09) ** 2) / 0.0016);
  // Abertura: linha de corte, com a charneira por cortar do lado esquerdo, e a linha de alívio
  const boca = elipse(x, z, 0, 0.99, 1.04, 0.8),
    charneira = suave(0.25, 0.5, Math.hypot(x + 0.62, z - 0.36));
  h -= 0.05 * Math.exp(-((boca / 0.022) ** 2)) * charneira;
  h -= 0.02 * Math.exp(-(((boca + 0.075) / 0.022) ** 2)) * charneira;
  // Reforço em relevo no meio da abertura
  const reforco = elipse(x, z, 0, 1.13, 0.62, 0.36);
  h += 0.034 * Math.exp(-((reforco / 0.075) ** 2));
  // Covinha para o dedo, por baixo da ponta da anilha
  h -= 0.07 * (1 - suave(-0.2, 0.06, elipse(x, z, 0, -1.72, 0.52, 0.24)));
  // Pequenos batentes de cada lado
  for (const l of [-1, 1]) h += 0.03 * Math.exp(-(((x - l * 1.02) ** 2 + (z + 0.35) ** 2) / 0.004));
  return h;
}

/** Relevo e sombras de contacto da tampa, iguais em todos os formatos. */
function mapasTampa(lado) {
  const a = new Float32Array(lado * lado),
    passo = (2 * CHAO) / lado,
    g = telaDe(lado, lado).getContext("2d", { willReadFrequently: true });
  // KR gravado de cada lado da abertura
  g.fillStyle = "#fff";
  const kr = new Path2D(LOGO.icone.d),
    [, , largo, alto] = LOGO.icone.viewBox.split(" ").map(Number);
  for (const l of [-1, 1]) {
    g.save();
    g.translate(lado / 2 + (l * 1.42) / passo, lado / 2 - 0.55 / passo);
    g.scale(0.62 / alto / passo, 0.62 / alto / passo);
    g.translate(-largo / 2, -alto / 2);
    g.fill(kr, "evenodd");
    g.restore();
  }
  const letras = g.getImageData(0, 0, lado, lado).data;
  for (let j = 0; j < lado; j++)
    for (let i = 0; i < lado; i++) {
      const x = (i + 0.5) * passo - CHAO,
        z = (j + 0.5) * passo - CHAO;
      a[j * lado + i] = Math.hypot(x, z) < CHAO + 0.02 ? alturaTampa(x, z) - (letras[(j * lado + i) * 4 + 3] / 255) * 0.03 : 0;
    }
  const normais = new THREE.CanvasTexture(relevo(a, lado, lado, 1 / passo));

  // Sombras: o que está fundo e o que fica por baixo da anilha
  const s = telaDe(lado, lado),
    c = s.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, lado, lado);
  c.save();
  c.translate(lado / 2, lado / 2);
  c.scale(1 / passo, 1 / passo);
  c.filter = `blur(${0.09 / passo}px)`;
  c.fillStyle = "rgba(0,0,0,.85)";
  c.beginPath();
  contornoAnilha(0.02)
    .getPoints(24)
    .forEach((p) => c.lineTo(p.x, p.y + 0.03));
  c.fill();
  c.lineWidth = 0.05;
  c.strokeStyle = "rgba(0,0,0,.7)";
  c.filter = `blur(${0.012 / passo}px)`;
  c.beginPath();
  c.ellipse(0, 0.99, 1.04, 0.8, 0, -2.2, 3.5);
  c.stroke();
  c.restore();
  const borda = c.createRadialGradient(lado / 2, lado / 2, lado * 0.44, lado / 2, lado / 2, lado / 2);
  borda.addColorStop(0, "rgba(0,0,0,0)");
  borda.addColorStop(1, "rgba(0,0,0,.45)");
  c.fillStyle = borda;
  c.fillRect(0, 0, lado, lado);
  return { normais, sombras: new THREE.CanvasTexture(s) };
}

// Alumínio laminado: riscos finos, todos no mesmo sentido
function escovado() {
  const w = 512,
    c = telaDe(w, w),
    g = c.getContext("2d");
  g.fillStyle = "#9a9a9a";
  g.fillRect(0, 0, w, w);
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "40,40,40"},${0.05 + r() * 0.16})`;
    g.fillRect(r() * w - 80, r() * w, 60 + r() * 420, 0.6 + r());
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const uvDeCima = (geo, raio) => {
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / raio / 2 + 0.5, 0.5 - p.getZ(i) / raio / 2);
  return geo;
};

function geometriaTampa(f) {
  const k = f.borda / 2.72,
    y = f.A,
    c = (pts) => pts.map(([r, v]) => [r * k, y + v]);
  const chao = y - 0.46;
  // Do bordo da parte plana à rampa, à recravação (a dobra que fecha a lata) e à gola
  const anel = uvDeCima(
    torno(
      c([
        [2.02, -0.46],
        [2.055, -0.468],
        [2.08, -0.5],
        [2.095, -0.58],
        [2.115, -0.665],
        [2.15, -0.7],
        [2.19, -0.705],
        [2.225, -0.68],
        [2.25, -0.6],
        [2.3, -0.44],
        [2.41, -0.15],
        [2.44, -0.075],
        [2.485, -0.02],
        [2.56, 0],
        [2.64, -0.008],
        [2.695, -0.045],
        [2.72, -0.1],
        [2.72, -0.19],
        [2.705, -0.25],
        [2.67, -0.285],
        [2.6, -0.29],
      ]),
      144,
      true,
    ),
    f.borda,
  );
  const disco = new THREE.CircleGeometry(CHAO * k, 96);
  disco.rotateX(-Math.PI / 2);
  uvDeCima(disco, CHAO * k);
  disco.translate(0, chao, 0);

  // Anilha: aro dobrado por fora, chapa mais fina por dentro, com o buraco do dedo e a língua do rebite
  const roda = (g, alto) => {
    g.rotateX(Math.PI / 2);
    g.scale(k, 1, k);
    g.translate(0, chao + alto, 0);
    return uvDeCima(g, CHAO * k);
  };
  const aro = contornoAnilha(0.05);
  aro.holes.push(new THREE.Path(contornoAnilha(0.17).getPoints(20).reverse()));
  const aroGeo = roda(
    new THREE.ExtrudeGeometry(aro, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.045,
      bevelSegments: 5,
      curveSegments: 20,
    }),
    0.115,
  );
  const chapa = contornoAnilha(0.14);
  const dedo = new THREE.Path();
  dedo.absellipse(0, -1.06, 0.45, 0.4, 0, T, true);
  const lingua = new THREE.Path();
  lingua.absarc(0, 0, 0.47, -0.5, Math.PI + 0.5, false);
  lingua.absarc(0, 0, 0.39, Math.PI + 0.5, -0.5, true);
  lingua.closePath();
  chapa.holes.push(dedo, lingua);
  const chapaGeo = roda(
    new THREE.ExtrudeGeometry(chapa, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.02,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    0.085,
  );
  // O buraco do dedo também tem a chapa dobrada à volta
  const doDedo = new THREE.TorusGeometry(0.46, 0.05, 10, 48);
  doDedo.scale(1, 0.89, 0.8);
  doDedo.translate(0, -1.06, 0);
  const dedoGeo = roda(doDedo, 0.09);
  const rebite = torno(
    [
      [0, 0.115],
      [0.07, 0.115],
      [0.1, 0.13],
      [0.2, 0.13],
      [0.25, 0.115],
      [0.27, 0.085],
      [0.27, -0.02],
    ],
    40,
    true,
  );
  rebite.scale(k, 1, k);
  rebite.translate(0, chao, 0);
  uvDeCima(rebite, CHAO * k);
  // A abertura fica do lado da frente do rótulo
  for (const g of [disco, aroGeo, chapaGeo, dedoGeo, rebite]) g.rotateY(Math.PI);
  return { anel, disco, anilha: [aroGeo, chapaGeo, dedoGeo], rebite };
}

/** Fundo em cúpula, com o lote gravado a jato de tinta. */
function geometriaFundo(f) {
  const a = f.R * 0.72,
    k = a / 2.38;
  return uvDeCima(
    torno(
      [
        [0, 1.02],
        [0.5, 1],
        [1, 0.92],
        [1.45, 0.77],
        [1.8, 0.55],
        [2.02, 0.32],
        [2.12, 0.14],
        [2.2, 0.03],
        [2.29, -0.005],
        [2.38, 0],
      ].map(([r, y]) => [r * k, y * k]),
    ),
    a,
  );
}
function lote() {
  const c = telaDe(512, 512),
    g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 512, 512);
  // Vista por baixo, a imagem fica ao espelho
  g.translate(256, 256);
  g.scale(1, -1);
  g.fillStyle = "#2a2c2c";
  g.font = "600 40px ui-monospace, Consolas, monospace";
  g.textAlign = "center";
  g.fillText("KR 000", 0, -14);
  g.fillText("EXEMPLO", 0, 36);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function geometriaCorpo(f) {
  const v = perfil(f).map((p) => new THREE.Vector2(...p));
  const fundo = new THREE.SplineCurve(v.slice(0, 9)).getPoints(26),
    gola = new THREE.SplineCurve(v.slice(9)).getPoints(44);
  const g = new THREE.LatheGeometry([...fundo, ...gola], 168),
    p = g.attributes.position,
    uv = g.attributes.uv,
    [de, ate] = faixa(f);
  for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - de) / (ate - de));
  return g;
}

/** Peças partilhadas por todas as latas de uma cena. */
export function oficina(render, pequeno = false) {
  const formas = {},
    metais = {},
    feitas = [];
  const guarda = (x) => (feitas.push(x), x);
  const rel = guarda(gotas()),
    risco = guarda(escovado()),
    fundoLote = guarda(lote()),
    { normais, sombras } = mapasTampa(pequeno ? 640 : 1024);
  guarda(normais);
  guarda(sombras);
  normais.anisotropy = sombras.anisotropy = render.capabilities.getMaxAnisotropy();

  const forma = (id) =>
    (formas[id] ??= {
      f: FORMATOS[id],
      corpo: geometriaCorpo(FORMATOS[id]),
      fundo: geometriaFundo(FORMATOS[id]),
      ...geometriaTampa(FORMATOS[id]),
    });
  const metal = (cor, tipo) =>
    (metais[cor + tipo] ??= new THREE.MeshPhysicalMaterial({
      color: CORES_METAL[cor]?.cor ?? CORES_METAL.prata.cor,
      // O branco é tinta, não é metal polido
      metalness: cor === "branco" ? 0.35 : 1,
      roughness: tipo === "anilha" ? 0.3 : 0.42,
      ...(tipo !== "anilha" && { roughnessMap: risco, anisotropy: 0.55 }),
      ...(tipo === "chao" && {
        normalMap: normais,
        normalScale: new THREE.Vector2(1, 1),
        aoMap: sombras,
        aoMapIntensity: 1,
      }),
      ...(tipo === "fundo" && { map: fundoLote }),
    }));

  // O rótulo é tinta sobre alumínio. Fora da faixa impressa vê-se o metal.
  function tinta() {
    const u = { uB: { value: null }, uVolta: { value: 0 } };
    const m = new THREE.MeshPhysicalMaterial({
      metalness: 0.7,
      roughness: 0.3,
      normalMap: rel,
      normalScale: new THREE.Vector2(0.55, 0.55),
      clearcoat: 0.55,
      clearcoatRoughness: 0.12,
    });
    m.userData = u;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.fragmentShader =
        "uniform sampler2D uB;uniform float uVolta;float nua;\n" +
        s.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
        nua = max(smoothstep(1.036, 1.039, vMapUv.y), smoothstep(-0.027, -0.03, vMapUv.y));
        // Um pouco para lá do rótulo, a arte continua ao espelho
        vec2 q = vec2(vMapUv.x, vMapUv.y > 1.0 ? 2.0 - vMapUv.y : abs(vMapUv.y));
        // O rótulo novo entra pela parte de trás da lata enquanto ela roda
        vec4 a = texture2D(map, q), b = texture2D(uB, q);
        diffuseColor *= mix(mix(a, b, step(1.0 - uVolta, vMapUv.x)), vec4(0.69, 0.72, 0.71, 1.0), nua);`,
          )
          .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1.0, nua);")
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, nua);");
    };
    return m;
  }

  function lata() {
    const g = new THREE.Group(),
      d = new THREE.Group(),
      m = tinta(),
      peca = (nome) => {
        const p = new THREE.Mesh();
        p.name = nome;
        d.add(p);
        return p;
      };
    const p = {
      corpo: peca("corpo"),
      fundo: peca("fundo"),
      anel: peca("anel"),
      disco: peca("disco"),
      rebite: peca("rebite"),
      a0: peca("anilha"),
      a1: peca("anilha"),
      a2: peca("anilha"),
    };
    p.corpo.material = m;
    g.add(d);
    g.userData = { m, d, p, feitio: "" };
    veste(g, {});
    return g;
  }

  /** Formato, cor da tampa e da anilha, e acabamento. Só troca o que mudou. */
  function veste(g, { formato = "lata500", tampa = "prata", anilha = "prata", brilho = 0.7, gotas: molhada = true }) {
    const u = g.userData,
      feitio = [formato, tampa, anilha].join();
    u.m.roughness = 0.62 - 0.46 * brilho;
    u.m.clearcoat = brilho * 0.8;
    u.m.normalScale.setScalar(molhada ? 0.55 : 0);
    if (u.feitio === feitio) return;
    u.feitio = feitio;
    const s = forma(FORMATOS[formato] ? formato : "lata500"),
      p = u.p;
    u.f = s.f;
    u.d.position.y = -s.f.A / 2;
    p.corpo.geometry = s.corpo;
    p.fundo.geometry = s.fundo;
    p.anel.geometry = s.anel;
    p.disco.geometry = s.disco;
    p.rebite.geometry = s.rebite;
    [p.a0, p.a1, p.a2].forEach((q, i) => {
      q.geometry = s.anilha[i];
      q.material = metal(anilha, "anilha");
    });
    p.fundo.material = metal("prata", "fundo");
    p.anel.material = metal(tampa, "anel");
    p.disco.material = metal(tampa, "chao");
    p.rebite.material = metal(tampa, "anilha");
  }

  return {
    lata,
    veste,
    textura(c) {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = render.capabilities.getMaxAnisotropy();
      return t;
    },
    fecha() {
      for (const x of feitas) x.dispose();
      for (const m of Object.values(metais)) m.dispose();
      for (const s of Object.values(formas))
        [s.corpo, s.fundo, s.anel, s.disco, s.rebite, ...s.anilha].forEach((g) => g.dispose());
    },
  };
}

// Há telemóveis que recusam o pedido mais exigente e aceitam um mais simples
export function abreWebGL(canvas, avaria, opcoes = {}) {
  let render;
  try {
    render = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", ...opcoes });
  } catch {
    render = new THREE.WebGLRenderer({ canvas, ...opcoes });
  }
  render.debug.onShaderError = (gl, programa) =>
    avaria(new Error(`materiais recusados: ${gl.getProgramInfoLog(programa) ?? ""}`));
  // O sistema pode tirar a placa gráfica à página. Quase sempre a devolve logo a seguir.
  let espera = 0;
  const perdeu = () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (document.hidden) perdeu();
      else if (render.getContext().isContextLost()) avaria(new Error("placa gráfica perdida"));
    }, 2500);
  };
  canvas.addEventListener("webglcontextlost", perdeu);
  render.toneMapping = THREE.NeutralToneMapping;
  render.toneMappingExposure = 1.05;
  return {
    render,
    fecha() {
      canvas.removeEventListener("webglcontextlost", perdeu);
      clearTimeout(espera);
      render.dispose();
    },
  };
}
