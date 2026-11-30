/* Centro Veterinario Pampa: una huella 3D sobre la mesa del quirófano. Laboratorio (anillo de escaneo),
   monitoreo (pulso ECG y ondas), cirugía (lámpara cenital) y alta (la huella se enciende cálida). */
import { EscenaBase, THREE, brillo, particulas } from './motor/base3d.js';

function almohadilla(mat, x, y, z, sx, sy, sz, rz) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz || 0; return m;
}

export class Escena extends EscenaBase {
  constructor(canvas, o = {}) {
    super(canvas, { ...o, fondo: 0x0a1424, bloomBase: 0.25, exposicion: 0.85, fov: 30, envInt: 0.9, extraS: { scan: 0, pulso: 0, luz: 0, calor: 0.2, brillo: 0.3, gira: 0 } });
  }
  construir(scene, grupo) {
    scene.fog = new THREE.FogExp2(0x0a1424, 0.02);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xc98f63, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.2, sheenColor: new THREE.Color(0xffb87a), envMapIntensity: 0.35, emissive: 0x000000 });
    this.mat = mat;
    const huella = (this.huella = new THREE.Group()); grupo.add(huella);
    huella.add(almohadilla(mat, 0, -0.55, 0, 1.75, 1.15, 1.1));
    [[-2.05, 0.7, 0.45, -0.5], [-0.72, 1.55, 0.8, -0.14], [0.72, 1.55, 0.8, 0.14], [2.05, 0.7, 0.45, 0.5]].forEach(([x, y, , r]) => huella.add(almohadilla(mat, x, y, 0, 0.5, 0.7, 0.5, r)));
    huella.position.y = 0.3; huella.rotation.x = -0.55;
    // mesa de quirófano
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.3, 80), new THREE.MeshStandardMaterial({ color: 0x1b2d4d, roughness: 0.35, metalness: 0.5, envMapIntensity: 0.9 }));
    mesa.position.y = -2.6; grupo.add(mesa);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.03, 8, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.9, 0.4) }));
    aro.rotation.x = Math.PI / 2; aro.position.y = -2.44; grupo.add(aro);
    // anillo de laboratorio
    this.anillo = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.02, 8, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true }));
    this.anillo.rotation.x = Math.PI / 2; grupo.add(this.anillo);
    this.disco = new THREE.Mesh(new THREE.CircleGeometry(2.8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    this.disco.rotation.x = Math.PI / 2; grupo.add(this.disco);
    // ECG: línea con tubo que se revela
    const pts = []; const N = 120;
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = -5 + t * 10; let y = 0; const c = (t * 3) % 1;
      if (c > 0.35 && c < 0.42) y = (c - 0.35) / 0.07 * 0.5; else if (c >= 0.42 && c < 0.48) y = 0.5 - (c - 0.42) / 0.06 * 1.9; else if (c >= 0.48 && c < 0.54) y = -1.4 + (c - 0.48) / 0.06 * 2.3; else if (c >= 0.54 && c < 0.6) y = 0.9 - (c - 0.54) / 0.06 * 0.9;
      pts.push(new THREE.Vector3(x, y * 0.9, 0));
    }
    this.ecgMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true });
    this.ecg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.03, 6, false), this.ecgMat);
    this.ecg.position.set(0, -0.2, -2.2); grupo.add(this.ecg); this.ecgN = 400 * 6 * 6;
    this.ondas = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.015, 8, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.y = -2.4; grupo.add(m); return m; });
    // lámpara cenital
    const lam = (this.lampara = new THREE.Group()); grupo.add(lam);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.35, 48), new THREE.MeshStandardMaterial({ color: 0xc9d4e6, metalness: 0.9, roughness: 0.25, envMapIntensity: 1.4 }));
    lam.add(cab);
    this.cono = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 3.1, 7.2, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.cono.position.y = -3.7; lam.add(this.cono);
    lam.position.y = 6.5;
    // luces
    scene.add(new THREE.AmbientLight(0x7f9fd0, 0.3));
    this.key = new THREE.SpotLight(0xfff0dc, 10, 40, 0.55, 0.6, 1.4); this.key.position.set(-5, 9, 8); this.key.target.position.set(0, 0.5, 0); scene.add(this.key, this.key.target);
    this.rim = new THREE.PointLight(0xffb454, 18, 20, 1.6); this.rim.position.set(6, 2, -4); scene.add(this.rim);
    this.halo = brillo(scene, '255,180,84', 0, 1, -6, 20, 0);
    this.polvo = particulas({ n: this.movil ? 50 : 140, caja: [14, 10, 10], color: [1, 0.78, 0.45], alfa: 0.35, sube: 0.08, tam: [1.2, 2.4], px: this.renderer.getPixelRatio() });
    this.polvo.position.y = 1; scene.add(this.polvo);
  }
  puntosPx() { return [this.polvo]; }
  actualizar(u, dt, S) {
    const ig = S.ignite;
    this.huella.rotation.y = S.gira + u * 0.08;
    this.key.intensity = 10 * ig; this.rim.intensity = 18 * ig * (0.5 + S.brillo);
    this.halo.opacity = (0.05 + S.brillo * 0.1 + S.calor * 0.05) * ig;
    const c = S.calor * 0.35; this.mat.emissive.setRGB(c * 0.9, c * 0.45, c * 0.1);
    // laboratorio: anillo que sube y baja
    const y = -2.3 + S.scan * 5.2, vis = S.scan > 0.001 && S.scan < 0.999 ? 1 : 0;
    this.anillo.position.y = y; this.disco.position.y = y;
    this.anillo.material.opacity = vis; this.anillo.material.color.setRGB(1 * 2.2 * ig, 0.7 * 2.2 * ig, 0.33 * 2.2 * ig);
    this.disco.material.opacity = 0.1 * vis; this.disco.material.color.setRGB(1 * 1.8 * ig, 0.7 * 1.8 * ig, 0.33 * 1.8 * ig);
    // monitoreo: ECG y ondas
    this.ecg.visible = S.pulso > 0.01; this.ecgMat.opacity = Math.min(1, S.pulso * 1.4);
    this.ecgMat.color.setRGB(0.37 * 2.4 * ig, 0.85 * 2.4 * ig, 0.69 * 2.4 * ig);
    this.ecg.position.x = Math.sin(u * 0.9) * 0.4;
    const lat = (Math.sin(u * 5) > 0.7 ? 1.06 : 1);
    this.huella.scale.setScalar(lat);
    this.ondas.forEach((o, i) => {
      const f = (u * 0.5 + i / 3) % 1; o.scale.setScalar(1.5 + f * 2.4); o.material.opacity = S.pulso * (1 - f) * 0.6;
      o.material.color.setRGB(0.37 * 2.2 * ig, 0.85 * 2.2 * ig, 0.69 * 2.2 * ig);
    });
    // cirugía: lámpara y cono de luz
    this.lampara.position.y = 9 - S.luz * 2.5; this.lampara.visible = S.luz > 0.01;
    this.cono.material.opacity = S.luz * 0.12 * ig; this.cono.material.color.setRGB(1.2 * ig, 1.05 * ig, 0.8 * ig);
    this.polvo.material.uniforms.uT.value = u;
  }
}
