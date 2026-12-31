// Uma lata só, para ver de todos os lados no estúdio do painel.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FORMATOS, PROPORCAO } from "./medidas";
import { abreWebGL, estudio, oficina } from "./modelo";
import { rotulo, cenario } from "./rotulos";

const CIMA = Math.PI / 2;
// azimute, altura do olhar (radianos), distância e altura do alvo, em proporção da lata
export const VISTAS = {
  frente: { nome: "Frente", az: 0, el: 0.06, d: 3, y: 0 },
  tres: { nome: "Três quartos", az: 0.55, el: 0.42, d: 3, y: 0 },
  lado: { nome: "Lado", az: CIMA, el: 0.06, d: 3, y: 0 },
  costas: { nome: "Costas", az: Math.PI, el: 0.06, d: 3, y: 0 },
  tampa: { nome: "Tampa", az: 0.32, el: 0.95, d: 0.85, y: 0.47 },
  cima: { nome: "De cima", az: 0, el: CIMA - 0.002, d: 1.25, y: 0.47 },
  gola: { nome: "Gola", az: 0.4, el: 0.2, d: 0.9, y: 0.4 },
  fundo: { nome: "Fundo", az: 0.3, el: -0.8, d: 1.25, y: -0.44 },
};
const FUNDOS = { claro: 0xe4e6e3, escuro: 0x161717 };

export function cria(tela, avaria, { fixa = false } = {}) {
  const placa = abreWebGL(tela, avaria, { preserveDrawingBuffer: fixa, alpha: fixa }),
    { render } = placa,
    cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(22, 1, 0.3, 200),
    pecas = oficina(render),
    lata = pecas.lata();
  cena.environment = estudio(render);
  const luz = new THREE.DirectionalLight(0xffffff, 0.9);
  luz.position.set(-4, 8, 12);
  cena.add(luz, lata);
  lata.userData.d.rotation.y = Math.PI;

  const cs = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }),
    g = cs.getContext("2d"),
    gr = g.createRadialGradient(128, 128, 40, 128, 128, 128);
  gr.addColorStop(0, "rgba(0,0,0,.62)");
  gr.addColorStop(0.45, "rgba(0,0,0,.2)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }),
  );
  sombra.rotation.x = -CIMA;
  cena.add(sombra);

  const olha = new OrbitControls(cam, tela);
  Object.assign(olha, { enablePan: false, enableDamping: true, dampingFactor: 0.09, minDistance: 7, maxDistance: 90 });
  olha.enabled = !fixa;

  let f = FORMATOS.lata500,
    vista = "tres",
    viagem = null,
    ultimo = "",
    fundo = "claro",
    quadro = 0,
    parada = false;
  // Num ecrã mais alto do que largo, a lata tem de ficar mais longe para caber
  const destino = (n) => {
    const v = VISTAS[n],
      falta = Math.max(1, 0.72 / cam.aspect),
      d = v.d * f.A * (v.d > 2 ? Math.max(1, falta * 0.62) : falta);
    return { az: v.az, el: v.el, d, y: v.y * f.A };
  };
  const poe = ({ az, el, d, y }) => {
    olha.target.set(0, y, 0);
    cam.position.set(Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
    cam.lookAt(olha.target);
  };
  const onde = () => {
    const v = cam.position.clone().sub(olha.target),
      d = v.length();
    return { az: Math.atan2(v.x, v.z), el: Math.asin(v.y / d), d, y: olha.target.y };
  };
  const tamanho = (w, h, densidade = Math.min(devicePixelRatio, 2)) => {
    render.setPixelRatio(densidade);
    render.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    // O cenário enche o ecrã sem esticar
    const c = cena.background;
    if (c?.isTexture) {
      const k = cam.aspect / PROPORCAO;
      c.repeat.set(Math.min(1, k), Math.min(1, 1 / k));
      c.offset.set((1 - c.repeat.x) / 2, (1 - c.repeat.y) / 2);
    }
  };
  const mede = () => {
    if (tela.clientWidth && tela.clientHeight) tamanho(tela.clientWidth, tela.clientHeight);
  };
  const poeFundo = (n, l) => {
    cena.background?.dispose?.();
    cena.background = n === "cenario" ? pecas.textura(cenario(l, 1024)) : new THREE.Color(FUNDOS[n]);
    sombra.visible = n !== "cenario";
    mede();
  };
  const vigia = new ResizeObserver(mede);
  mede();
  poe(destino(vista));
  olha.addEventListener("start", () => (viagem = null));

  const desenha = (t) => {
    if (viagem) {
      viagem.de ??= t;
      const k = Math.min(1, (t - viagem.de) / viagem.dura),
        s = 1 - Math.pow(1 - k, 4),
        m = (a, b) => a + (b - a) * s;
      poe({
        az: m(viagem.a.az, viagem.b.az),
        el: m(viagem.a.el, viagem.b.el),
        d: m(viagem.a.d, viagem.b.d),
        y: m(viagem.a.y, viagem.b.y),
      });
      if (k === 1) viagem = null;
    } else olha.update();
    render.render(cena, cam);
  };
  const ciclo = (t) => {
    if (parada) return;
    desenha(t);
    quadro = requestAnimationFrame(ciclo);
  };
  if (!fixa) {
    vigia.observe(tela);
    quadro = requestAnimationFrame(ciclo);
  }

  const muda = (l) => {
    const { m } = lata.userData,
      arte = JSON.stringify([l.arte, l.fruta, l.variacao, l.nome, l.sabor, l.texto, l.cores, l.logo, l.contorno, l.formato]);
    pecas.veste(lata, l);
    m.metalness = l.metal;
    if (arte !== ultimo) {
      ultimo = arte;
      m.map?.dispose();
      m.map = m.userData.uB.value = pecas.textura(rotulo(l, fixa ? 1024 : 2048, { volta: true }));
    }
    f = FORMATOS[l.formato];
    sombra.position.y = -f.A / 2 - 0.01;
    sombra.scale.setScalar(f.R * 4.2);
    if (fundo === "cenario") poeFundo(fundo, l);
  };
  return {
    muda,
    vista(n, calmo = false) {
      vista = n;
      const a = onde(),
        b = destino(n);
      // Pelo caminho mais curto
      while (b.az - a.az > Math.PI) b.az -= Math.PI * 2;
      while (b.az - a.az < -Math.PI) b.az += Math.PI * 2;
      if (calmo) {
        viagem = null;
        poe(b);
      } else viagem = { a, b, dura: 700 };
    },
    fundo(n, l) {
      fundo = n;
      poeFundo(n, l);
    },
    /** Roda sozinha, como num expositor. */
    roda(sim) {
      olha.autoRotate = sim;
      olha.autoRotateSpeed = 2.4;
    },
    /** O que se vê agora, em grande. Sem o símbolo Volta, porque uma imagem pode sair do estúdio. */
    imagem(l, w = 1600, h = 2000) {
      const { m } = lata.userData,
        { map } = m,
        limpa = pecas.textura(rotulo(l));
      m.map = m.userData.uB.value = limpa;
      tamanho(w, h, 1);
      render.render(cena, cam);
      const foto = new Promise((pronta) => tela.toBlob(pronta, "image/png"));
      m.map = m.userData.uB.value = map;
      limpa.dispose();
      mede();
      render.render(cena, cam);
      return foto;
    },
    /** Fotografia sem fundo. prateleira: de frente, todas à mesma escala e assentes na mesma linha. */
    retrato(l, { w = 150, h = 200, prateleira = false } = {}) {
      muda(l);
      tamanho(w, h);
      const v = destino(prateleira ? "frente" : "tres");
      if (prateleira) Object.assign(v, { el: 0.03, d: 45.6, y: (FORMATOS.lata500.A - f.A) / 2 });
      poe(v);
      sombra.visible = !prateleira;
      cena.background = null;
      render.setClearColor(0, 0);
      render.render(cena, cam);
      return tela;
    },
    fecha() {
      parada = true;
      cancelAnimationFrame(quadro);
      vigia.disconnect();
      olha.dispose();
      lata.userData.m.map?.dispose();
      cena.background?.dispose?.();
      pecas.fecha();
      placa.fecha();
    },
  };
}
