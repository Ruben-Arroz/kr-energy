// Cena 3D: a lata, o cenário e a troca de rótulo durante a volta.
import * as THREE from "three";
import { arruma } from "./medidas";
import { abreWebGL, estudio, oficina } from "./modelo";
import { rotulo, cenario } from "./rotulos";

const T = Math.PI * 2;
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => {
  v = limita(v);
  return v * v * (3 - 2 * v);
};
const mod = (a, n) => ((a % n) + n) % n;

// avaria: chamada se a placa gráfica deixar de responder ou não aceitar os materiais
export function cria(tela, avaria, latas) {
  const N = latas.length,
    placa = abreWebGL(tela, avaria),
    { render } = placa;
  const cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(24, 1, 0.5, 200);
  cena.environment = estudio(render);
  const luz = new THREE.DirectionalLight(0xffffff, 0.9);
  luz.position.set(-4, 8, 12);
  cena.add(luz);

  const pequeno = matchMedia("(max-width: 700px)").matches,
    pecas = oficina(render, pequeno),
    { textura } = pecas,
    rot = [],
    fun = [];
  const prepara = (i) => {
    rot[i] ||= textura(rotulo(latas[i], pequeno ? 1536 : 2048));
    fun[i] ||= textura(cenario(latas[i], pequeno ? 1024 : 1600));
    render.initTexture(rot[i]);
    render.initTexture(fun[i]);
  };

  const poe = (l, a, b, t) => {
    const { m, d } = l.userData;
    // A tampa e o formato trocam a meio da volta, quando se vêem as costas
    pecas.veste(l, latas[t > 0.5 ? b : a]);
    m.map = rot[a] || rot[b];
    m.userData.uB.value = rot[b] || rot[a];
    m.userData.uVolta.value = t;
    m.metalness = latas[a].metal + (latas[b].metal - latas[a].metal) * t;
    d.rotation.y = Math.PI + t * T;
  };

  const heroi = pecas.lata();
  cena.add(heroi);
  const fila = latas.map((_, i) => {
    const l = pecas.lata();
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
      [...rot, ...fun].forEach((t) => t?.dispose());
      pecas.fecha();
      placa.fecha();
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
      // A meio de cada volta inclina-se, para se ver a tampa
      heroi.rotation.set(e.ry * 0.22 + (0.05 + 0.5 * Math.sin(Math.PI * r) ** 2) * p, e.rx * 0.38, 0.07 * p * Math.sin(e.pos * T * 0.5 + 0.6));
      // Final: a lata do centro dá lugar às seis lado a lado
      const largo = alto * z * cam.aspect,
        { porLinha, lugar } = arruma(N, estreito),
        passo = Math.min(estreito ? 12 : 8.2, largo / (porLinha + (estreito ? 0.15 : 0.5))),
        esc = Math.min(estreito ? 0.52 : 0.62, (passo * 0.86) / 6.6);
      heroi.visible = q < 0.999;
      heroi.scale.setScalar(1 - q * (1 - esc));
      heroi.position.y += q * 22;
      fila.forEach((l, k) => {
        const m = suave(e.final * 1.9 - k * 0.15);
        l.visible = m > 0.001;
        if (!l.visible) return;
        poe(l, k, k, 0);
        const [c, li] = lugar(k),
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
      uf.cor.value.set(latas[r > 0.5 ? b : a].base);
      render.render(cena, cam);
    },
  };
}
