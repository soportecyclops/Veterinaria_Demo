/* Base común de las escenas 3D: renderer + bloom + cámara encuadrable + calidad adaptativa.
   Cada demo hereda de EscenaBase y sólo define su objeto (construir) y su animación (actualizar). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { THREE, RoomEnvironment };

export const rnd = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

export function textoBrillo(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.4)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function brillo(scene, rgb, x, y, z, esc, op = 0.5) {
  const m = new THREE.SpriteMaterial({ map: textoBrillo(rgb), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
  const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.setScalar(esc); scene.add(sp); return m;
}
/** n puntos en una caja con semillas por punto (aSemilla = [fase, azar, tamaño, azar2]) para shaders de partículas. */
export function puntos(n, caja, fn) {
  const pos = new Float32Array(n * 3), sem = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pos.set([(rnd() - 0.5) * caja[0], (rnd() - 0.5) * caja[1], (rnd() - 0.5) * caja[2]], i * 3);
    sem.set([rnd() * 6.283, rnd(), fn ? fn(i) : 2 + rnd() * 3, rnd()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSemilla', new THREE.BufferAttribute(sem, 4));
  return g;
}
/** Partículas genéricas: polvo/brasas/chispas con deriva vertical; uniforms uT, uPx, uColor, uSube, uAlfa */
const PART_VERT = /* glsl */`
  attribute vec4 aSemilla; uniform float uT; uniform float uPx; uniform float uSube; uniform vec3 uCaja;
  varying float vA;
  void main(){
    vec3 p = position;
    float t = uT * (0.05 + aSemilla.y * 0.12) * (1.0 + uSube);
    p.y = mod(p.y + uCaja.y * 0.5 + t * uCaja.y * (0.3 + uSube) + sin(uT*0.4 + aSemilla.x)*0.0, uCaja.y) - uCaja.y * 0.5;
    p.x += sin(uT * 0.3 + aSemilla.x * 3.0) * 0.5;
    p.z += cos(uT * 0.25 + aSemilla.x * 2.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSemilla.z * uPx * (14.0 / -mv.z);
    vA = 0.25 + 0.75 * (0.5 + 0.5 * sin(uT * (0.6 + aSemilla.w) + aSemilla.x));
  }`;
const PART_FRAG = /* glsl */`
  precision mediump float; uniform vec3 uColor; uniform float uAlfa; varying float vA;
  void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uColor, a * a * vA * uAlfa); }`;
export function particulas({ n, caja, color = [1, 0.8, 0.5], alfa = 0.6, sube = 0, tam = [1.5, 3.5], aditivo = true, px = 1 }) {
  const m = new THREE.ShaderMaterial({
    vertexShader: PART_VERT, fragmentShader: PART_FRAG, transparent: true, depthWrite: false,
    blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, uPx: { value: px }, uSube: { value: sube }, uAlfa: { value: alfa }, uColor: { value: new THREE.Color(...color) }, uCaja: { value: new THREE.Vector3(...caja) } },
  });
  const p = new THREE.Points(puntos(n, caja, () => tam[0] + rnd() * (tam[1] - tam[0])), m);
  p.frustumCulled = false; return p;
}

export class EscenaBase {
  /** Estado animable desde afuera (GSAP). Las subclases suman los suyos con `extraS`. */
  S = { ignite: 0, bloom: 1, camZ: 19, camY: 0, orbita: 0, lookY: 0, offX: -0.24, offY: 0, tilt: 0, sacudida: 0, alza: 0 };
  mouse = new THREE.Vector2();
  vel = 0; running = true; frozen = false; visible = true;
  #t = 0; #sm = new THREE.Vector2(); #ema = 0.016; #lento = 0; #nivel = 0;
  auto = !location.search.includes('calidad=alta');

  constructor(canvas, { reducido = false, fondo = 0x070a12, exposicion = 1.0, bloomBase = 0.65, bloomUmbral = 1.0, fov = 30, envInt = 0.55, extraS = {} } = {}) {
    Object.assign(this.S, extraS);
    this.canvas = canvas; this.bloomBase = bloomBase; this.bloomUmbral = bloomUmbral;
    this.movil = matchMedia('(max-width: 820px)').matches || 'ontouchstart' in window;
    this.frozen = reducido;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, this.movil ? 1.5 : 2));
    r.setClearColor(fondo, 1);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposicion;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 120);
    this.camera.position.set(0, 0, 14);
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = envInt; pm.dispose();
    this.grupo = new THREE.Group(); this.scene.add(this.grupo);
    this.construir(this.scene, this.grupo);
    this.#post(); this.resize();
    addEventListener('resize', () => this.resize());
  }
  construir() {}
  actualizar() {}
  /** las subclases devuelven los Points con uPx para la calidad adaptativa */
  puntosPx() { return []; }

  #post() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.movil ? 0 : 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (!this.movil) { this.bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 1.0); this.composer.addPass(this.bloomPass); }
    this.composer.addPass(new OutputPass());
  }
  resize() {
    const c = this.canvas, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    this.camera.aspect = w / h; this.angosto = w / h < 0.9;
    this.camera.updateProjectionMatrix();
    if (this.frozen) this.dibujar(0);
  }
  encuadre() {
    const S = this.S; let z = S.camZ, ox = S.offX, oy = S.offY;
    if (this.angosto) {
      const k = Math.min(1, Math.max(0, (S.camZ - 9) / 10));
      z = (S.camZ * 1.55 + 8) * (1 - k) + S.camZ * 2.05 * k; ox = S.offX * 0.35; oy = S.offY + 0.22 * k;
    }
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, Wc = Math.min(this.w, 90 * rem);
    this.camera.setViewOffset(this.w, this.h, ox * Wc, oy * this.h, this.w, this.h);
    return z;
  }
  dibujar(dt) {
    const S = this.S, u = this.#t += dt;
    this.#sm.lerp(this.mouse, 1 - Math.pow(0.001, dt || 0.016));
    this.actualizar(u, dt, S, this.#sm);
    const g = this.grupo;
    g.rotation.z = S.tilt + this.#sm.x * 0.04; g.rotation.x = -this.#sm.y * 0.05;
    g.position.y = Math.sin(u * 0.7) * 0.05 + S.alza;
    const z = this.encuadre(), ang = S.orbita + this.#sm.x * 0.16, sh = S.sacudida;
    this.camera.position.set(Math.sin(ang) * z + (sh ? Math.sin(u * 63) * sh : 0), S.camY + this.#sm.y * 0.35 + (sh ? Math.sin(u * 51) * sh : 0), Math.cos(ang) * z);
    this.camera.lookAt(0, S.lookY, 0);
    if (this.bloomPass) { this.bloomPass.strength = this.bloomBase * S.bloom * (0.4 + 0.6 * S.ignite); this.bloomPass.radius = 0.5; this.bloomPass.threshold = this.bloomUmbral; }
    this.composer.render(dt);
  }
  tick(dt) {
    if (this.frozen || !this.running || !this.visible) return;
    if (this.auto && dt > 0) {
      this.#ema = this.#ema * 0.92 + dt * 0.08;
      this.#lento = this.#ema > 0.036 ? this.#lento + 1 : Math.max(0, this.#lento - 2);
      if (this.#lento > 100 && this.#nivel < 2) { this.#nivel++; this.#lento = 0; this.#ema = 0.016; this.#bajar(this.#nivel); }
    }
    this.dibujar(Math.min(dt, 0.05));
  }
  #bajar(n) {
    if (n === 1) { this.renderer.setPixelRatio(1); for (const o of this.puntosPx()) o.material.uniforms.uPx.value = 1; this.resize(); }
    else if (this.bloomPass) this.bloomPass.enabled = false;
  }
  destruir() { this.renderer.dispose(); }
}
