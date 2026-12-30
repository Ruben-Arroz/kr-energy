// Cena 3D: a lata, o cenário e a troca de rótulo durante a volta.
import * as THREE from "three";
import { LATAS } from "./latas";
import { rotulo, cenario } from "./rotulos";

const N = LATAS.length,
  T = Math.PI * 2;
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => {
  v = limita(v);
  return v * v * (3 - 2 * v);
};
const mod = (a, n) => ((a % n) + n) % n;

// Medidas em centímetros de uma lata de 500 ml
const PERFIL = [
  [2.35, 0.25],
  [2.62, 0.42],
  [2.98, 0.86],
  [3.2, 1.22],
  [3.29, 1.6],
  [3.3, 2],
  [3.3, 14.1],
  [3.27, 14.4],
  [3.15, 14.85],
  [2.92, 15.4],
  [2.72, 15.86],
  [2.62, 16.15],
];
const Y0 = 1.0,
  Y1 = 15.5;

function corpo() {
  const v = PERFIL.map((p) => new THREE.Vector2(...p));
  const meio = new THREE.SplineCurve(v.slice(6)).getPoints(28),
    baixo = new THREE.SplineCurve(v.slice(0, 6)).getPoints(22);
  const g = new THREE.LatheGeometry([...baixo, ...meio], 160),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - Y0) / (Y1 - Y0));
  return g;
}
const gira = (pts, s = 120) =>
  new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(...p)),
    s,
  );

// Estúdio: painéis de luz compridos, para o metal ter reflexos altos e nítidos
function estudio(render) {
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
  painel(0, 11, 0, 11, 11, 4);
  painel(0, -10, 3, 12, 8, 0.7);
  painel(-6, 0, -9, 5, 14, 4);
  painel(8, 0, -8, 4, 14, 4);
  const pm = new THREE.PMREMGenerator(render),
    e = pm.fromScene(c, 0.012).texture;
  pm.dispose();
  return e;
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
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }),
    g = c.getContext("2d"),
    im = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = y * w + x,
        dx = a[y * w + mod(x + 1, w)] - a[y * w + mod(x - 1, w)],
        dy = a[mod(y + 1, h) * w + x] - a[mod(y - 1, h) * w + x],
        n = Math.hypot(dx, dy, 2);
      im.data.set(
        [((-dx / n) * 0.5 + 0.5) * 255, ((dy / n) * 0.5 + 0.5) * 255, ((2 / n) * 0.5 + 0.5) * 255, 255],
        o * 4,
      );
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Há telemóveis que recusam o pedido mais exigente e aceitam um mais simples
function abreWebGL(canvas) {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return new THREE.WebGLRenderer({ canvas });
  }
}

// avaria: chamada se a placa gráfica deixar de responder ou não aceitar os materiais
export function cria(tela, avaria) {
  const render = abreWebGL(tela);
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
  tela.addEventListener("webglcontextlost", perdeu);
  render.toneMapping = THREE.NeutralToneMapping;
  render.toneMappingExposure = 1.05;
  const cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(24, 1, 0.5, 200);
  cena.environment = estudio(render);
  const luz = new THREE.DirectionalLight(0xffffff, 0.9);
  luz.position.set(-4, 8, 12);
  cena.add(luz);

  const textura = (c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = render.capabilities.getMaxAnisotropy();
    return t;
  };
  const pequeno = matchMedia("(max-width: 700px)").matches,
    rot = [],
    fun = [];
  const prepara = (i) => {
    rot[i] ||= textura(rotulo(LATAS[i], pequeno ? 1536 : 2048));
    fun[i] ||= textura(cenario(LATAS[i], pequeno ? 1024 : 1600));
    render.initTexture(rot[i]);
    render.initTexture(fun[i]);
  };

  // ---------- lata ----------
  const rel = gotas(),
    geo = corpo();
  const aluminio = new THREE.MeshPhysicalMaterial({ color: 0xd6dad8, metalness: 1, roughness: 0.24 });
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
        "uniform sampler2D uB;uniform float uVolta;\n" +
        s.fragmentShader.replace(
          "#include <map_fragment>",
          `
        // O rótulo novo entra pela parte de trás da lata enquanto ela roda
        vec4 a = texture2D(map, vMapUv), b = texture2D(uB, vMapUv);
        diffuseColor *= mix(a, b, step(1.0 - uVolta, vMapUv.x));`,
        );
    };
    return m;
  }
  const tampa = gira([
    [0, 16.05],
    [1.9, 16.05],
    [2.06, 15.98],
    [2.16, 15.86],
    [2.26, 15.98],
    [2.36, 16.5],
    [2.42, 16.62],
    [2.55, 16.66],
    [2.68, 16.6],
    [2.7, 16.46],
    [2.62, 16.36],
    [2.62, 16.1],
  ]);
  const fundo = gira([
    [0, 0.95],
    [1.2, 0.8],
    [1.9, 0.42],
    [2.18, 0.12],
    [2.3, 0.1],
    [2.38, 0.28],
  ]);
  const f = new THREE.Shape();
  f.absellipse(0, 0, 0.62, 0.98, 0, T);
  const furo = new THREE.Path();
  furo.absellipse(0, 0.42, 0.36, 0.32, 0, T);
  f.holes.push(furo);
  const anilha = new THREE.ExtrudeGeometry(f, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.04,
    bevelSegments: 3,
    curveSegments: 32,
  });
  anilha.rotateX(-Math.PI / 2);
  anilha.translate(0, 16.13, 0);
  const boca = new THREE.RingGeometry(0.78, 0.82, 48);
  boca.scale(1, 0.85, 1);
  boca.rotateX(-Math.PI / 2);
  boca.translate(0, 16.07, 1.05);
  const escuro = new THREE.MeshStandardMaterial({ color: 0x777c7a, metalness: 1, roughness: 0.4 });
  function lata() {
    const g = new THREE.Group(),
      d = new THREE.Group(),
      m = tinta(),
      c = new THREE.Mesh(geo, m);
    d.add(
      c,
      new THREE.Mesh(tampa, aluminio),
      new THREE.Mesh(fundo, aluminio),
      new THREE.Mesh(anilha, aluminio),
      new THREE.Mesh(boca, escuro),
    );
    d.position.y = -8.3;
    g.add(d);
    g.userData = { m, d };
    return g;
  }
  const poe = (l, a, b, t) => {
    const { m, d } = l.userData;
    m.map = rot[a] || rot[b];
    m.userData.uB.value = rot[b] || rot[a];
    m.userData.uVolta.value = t;
    m.metalness = LATAS[a].metal + (LATAS[b].metal - LATAS[a].metal) * t;
    d.rotation.y = Math.PI + t * T;
  };

  const heroi = lata();
  cena.add(heroi);
  const fila = LATAS.map((_, i) => {
    const l = lata();
    l.visible = false;
    l.userData.i = i;
    cena.add(l);
    return l;
  });

  // ---------- cenário ----------
  const uf = {
    a: { value: null },
    b: { value: null },
    corte: { value: -1 },
    desvio: { value: new THREE.Vector2() },
    escala: { value: new THREE.Vector2(1, 1) },
    zoom: { value: 1 },
    escuro: { value: 0 },
    cor: { value: new THREE.Color() },
  };
  const ceu = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: uf,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float corte,zoom,escuro;uniform vec2 desvio,escala;uniform vec3 cor;
      void main(){vec2 p=(v-.5)*escala/zoom;p*=1.+.35*dot(v-.5,v-.5);p+=.5+desvio;vec3 c=mix(texture2D(a,p).rgb,texture2D(b,p).rgb,step(v.x,corte));
      float d=length((v-.5)*vec2(1.5,1.1));c*=1.08-smoothstep(.15,1.05,d)*.62;c=mix(c,cor*.5,escuro);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
    }),
  );
  ceu.frustumCulled = false;
  ceu.renderOrder = -1;
  cena.add(ceu);
  // Sombra mole por baixo da lata
  const cs = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }),
    gs = cs.getContext("2d"),
    gr = gs.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, "rgba(0,0,0,.75)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  gs.fillStyle = gr;
  gs.fillRect(0, 0, 256, 256);
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 2.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }),
  );
  cena.add(sombra);

  let W = 1,
    H = 1,
    alto = 1;
  const mede = () => {
    W = tela.clientWidth;
    H = tela.clientHeight;
    render.setPixelRatio(Math.min(devicePixelRatio, 2));
    render.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    const k = W / H,
      q = 2048 / 1456;
    uf.escala.value.set(k > q ? 0.92 : (0.92 * k) / q, k > q ? (0.92 * q) / k : 0.92);
    alto = 2 * Math.tan((cam.fov * Math.PI) / 360);
  };
  mede();
  addEventListener("resize", mede);

  const raio = new THREE.Raycaster();
  return {
    prepara,
    fecha() {
      removeEventListener("resize", mede);
      tela.removeEventListener("webglcontextlost", perdeu);
      clearTimeout(espera);
      [...rot, ...fun].forEach((t) => t?.dispose());
      render.dispose();
    },
    emCima(x, y) {
      raio.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam);
      const r = raio.intersectObjects(
        fila.filter((l) => l.visible),
        true,
      )[0];
      if (!r) return -1;
      let o = r.object;
      while (o && o.userData.i === undefined) o = o.parent;
      return o ? o.userData.i : -1;
    },
    // e: { pos, abre 0-1, final 0-1, rx, ry, giro, sobre }
    desenha(e) {
      const i = Math.floor(e.pos),
        r = e.pos - i,
        a = mod(i, N),
        b = mod(i + 1, N),
        estreito = W / H < 0.9;
      poe(heroi, a, b, r);
      const d0 = heroi.userData.d;
      d0.rotation.y += e.giro;
      // De tão perto que só se vêem as letras, até à lata inteira
      const p = suave(e.abre),
        q = suave(e.final),
        perto = 12.6 / alto + 3.3,
        longe = (estreito ? 28.5 : 20.5) / alto;
      const z = perto + (longe - perto) * p;
      cam.position.set(0, 0, z);
      heroi.position.set(0, (estreito ? 2.7 : 0) * p + 0.1 * (1 - p), 0);
      heroi.rotation.set(e.ry * 0.22 + 0.05 * p, e.rx * 0.38, 0.07 * p * Math.sin(e.pos * T * 0.5 + 0.6));
      // Final: a lata do centro dá lugar às seis lado a lado
      const largo = alto * z * cam.aspect,
        passo = estreito ? largo / 3.15 : Math.min(8.2, largo / 6.5),
        esc = Math.min(estreito ? 0.52 : 0.62, (passo * 0.86) / 6.6);
      heroi.visible = q < 0.999;
      heroi.scale.setScalar(1 - q * (1 - esc));
      heroi.position.y += q * 22;
      fila.forEach((l, k) => {
        const m = suave(e.final * 1.9 - k * 0.15);
        l.visible = m > 0.001;
        if (!l.visible) return;
        poe(l, k, k, 0);
        const c = estreito ? (k % 3) - 1 : k - 2.5,
          li = estreito ? (k < 3 ? 1 : -1) : 0,
          so = (l.userData.so = (l.userData.so || 0) + ((e.sobre === k ? 1 : 0) - (l.userData.so || 0)) * 0.12);
        l.position.set(c * passo, li * 16.6 * esc * 0.6 - (estreito ? 1.3 : 1.4) - (1 - m) * 24 + so * 0.9, so * 1.6);
        l.scale.setScalar(esc * (1 + so * 0.06));
        l.userData.d.rotation.y = Math.PI + (1 - m) * 3 + so * 0.5 + e.rx * 0.25;
        l.rotation.set(0.04 + e.ry * 0.1, 0, 0);
      });
      sombra.visible = p > 0.3 && q < 0.5;
      sombra.position.set(0, heroi.position.y - 8.7, 0);
      sombra.material.opacity = p * (1 - q);
      // O corte do cenário acompanha a costura que passa à frente da lata
      uf.a.value = fun[a] || fun[b];
      uf.b.value = fun[b] || fun[a];
      uf.corte.value = r <= 0 ? -1 : suave((r - 0.2) / 0.6) * 1.02 - 0.01;
      uf.zoom.value = 1.35 - 0.3 * p;
      uf.desvio.value.set(e.rx * -0.025 - e.pos * 0.12, e.ry * 0.02);
      uf.escuro.value = q * 0.55;
      uf.cor.value.set(LATAS[r > 0.5 ? b : a].base);
      render.render(cena, cam);
    },
  };
}
