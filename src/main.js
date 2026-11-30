import { gsap } from 'gsap';
import './motor/motor.css';
import './tema.css';
import { iniciar } from './motor/motor.js';
import { crearSonido } from './motor/sonido.js';
import { T, turnero } from './config.js';
import { iniciarVisita } from './extra.js';

const PRE = {
  hero:  { camZ: 16, camY: 1.6, orbita: 0.3, lookY: 0.2, offX: -0.22, offY: 0, tilt: 0.1, scan: 0, pulso: 0, luz: 0, calor: 0.2, brillo: 0.3, gira: 0, bloom: 1 },
  t1:    { camZ: 13.5, camY: 1.2, orbita: -0.3, lookY: 0.1, offX: -0.22, offY: 0, tilt: 0.05, scan: 0.99, pulso: 0, luz: 0, calor: 0, brillo: 0.2, gira: 0.5, bloom: 1 },
  t2:    { camZ: 14.5, camY: 0.8, orbita: 0.4, lookY: 0, offX: -0.22, offY: 0, tilt: 0.03, scan: 0, pulso: 1, luz: 0, calor: 0, brillo: 0.25, gira: 1.0, bloom: 1 },
  t3:    { camZ: 13.5, camY: 3, orbita: 0.2, lookY: 0.2, offX: -0.22, offY: 0, tilt: 0.04, scan: 0, pulso: 0.4, luz: 1, calor: 0, brillo: 0.3, gira: 1.5, bloom: 1.05 },
  t4:    { camZ: 15.5, camY: 1.4, orbita: 0.6, lookY: 0.3, offX: -0.23, offY: 0, tilt: 0.05, scan: 0, pulso: 0, luz: 0, calor: 1, brillo: 1.1, gira: 2.1, bloom: 1.15 },
  fuera: { camZ: 22, camY: 1, orbita: 0.8, lookY: 0.4, offX: -0.3, offY: 0, tilt: 0.05, scan: 0, pulso: 0, luz: 0, calor: 0.6, brillo: 0.5, gira: 2.4, bloom: 0.8 },
};
const sonido = crearSonido({});
iniciar({
  clave: 'pampa', T, turnero, PRE, sonido,
  escena: () => import('./scene.js'),
  camEntrada: 30, volverA: 't4', apagarEn: '#oficio',
  fases: [['Laboratorio', '15 min'], ['Monitoreo', 'en vivo'], ['Quirófano', 'seguro'], ['Alta', 'con historia']],
  duraciones: [2.4, 1.8, 1.8, 2.2],
  encender(escena, g, quieto) {
    const S = escena.S;
    if (quieto) { S.ignite = 1; escena.dibujar(0); return g.timeline(); }
    return g.timeline().to(S, { ignite: 1, duration: 1.6, ease: 'power2.inOut' });
  },
  intro: {
    colores: ['#FFB454', '#5FD9B0'],
    html: `<div class="intro__caja">
      <svg class="intro__dibujo" viewBox="0 0 320 120" aria-hidden="true" focusable="false"><path class="d" d="M20 100H300"/><path class="d s r" d="M20 70H110l14-10 10 30 14-52 16 44 10-12H300"/></svg>
      <p class="intro__marca">Centro Pampa<small>Veterinaria especializada</small></p>
      <p class="intro__cuenta"><span id="intro-n">0</span>%</p>
      <button type="button" class="golpe intro__entrar" disabled>Entrar al centro</button>
    </div>`,
  },
  modulos: [iniciarVisita],
});
