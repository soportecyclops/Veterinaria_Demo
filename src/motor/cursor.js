/* Cursor de navaja: un anillo que sigue al puntero y se transforma sobre lo clicable,
   más una estela de "tajo" (cinta fina que se afina y se apaga) y recortes de pelo al hacer clic.
   Sólo con puntero fino y sin movimiento reducido. */
export function iniciarCursor(canvas, anillo) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); addEventListener('resize', fit);

  const pts = [];            // estela
  const flecas = [];         // recortes al hacer clic
  const m = { x: -100, y: -100, rx: -100, ry: -100, ok: false };
  let sobre = false, texto = '';

  addEventListener('pointermove', (e) => {
    m.x = e.clientX; m.y = e.clientY;
    if (!m.ok) { m.ok = true; m.rx = m.x; m.ry = m.y; anillo.classList.add('on'); }
    pts.push({ x: m.x, y: m.y, t: performance.now() });
    if (pts.length > 28) pts.shift();
    const t = e.target.closest ? e.target.closest('a,button,summary,label,input,textarea,[data-cursor]') : null;
    sobre = !!t;
    const nuevo = t && t.dataset ? (t.dataset.cursor || '') : '';
    if (nuevo !== texto) { texto = nuevo; anillo.dataset.t = texto; }
    anillo.classList.toggle('sobre', sobre);
    anillo.classList.toggle('con-texto', !!texto);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { m.ok = false; anillo.classList.remove('on'); });
  addEventListener('pointerdown', (e) => {
    anillo.classList.add('abajo');
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.283, v = 1.2 + Math.random() * 3.2;
      flecas.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: a, vr: (Math.random() - .5) * .4, l: 1 });
    }
  });
  addEventListener('pointerup', () => anillo.classList.remove('abajo'));

  const loop = () => {
    requestAnimationFrame(loop);
    const ahora = performance.now();
    m.rx += (m.x - m.rx) * 0.2; m.ry += (m.y - m.ry) * 0.2;
    anillo.style.transform = `translate3d(${m.rx}px,${m.ry}px,0)`;

    ctx.clearRect(0, 0, innerWidth, innerHeight);
    while (pts.length && ahora - pts[0].t > 420) pts.shift();
    if (pts.length > 2) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], k = i / pts.length, vida = 1 - (ahora - b.t) / 420;
        ctx.strokeStyle = `rgba(${Math.round(239 - 49 * (1 - k))},${Math.round(233 - 135 * (1 - k))},${Math.round(220 - 140 * (1 - k))},${Math.max(0, vida) * 0.9})`;
        ctx.lineWidth = 0.6 + k * 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    for (let i = flecas.length - 1; i >= 0; i--) {
      const f = flecas[i];
      f.x += f.vx; f.y += f.vy; f.vy += 0.12; f.vx *= 0.97; f.r += f.vr; f.l -= 0.022;
      if (f.l <= 0) { flecas.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(239,233,220,${f.l})`; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x - Math.cos(f.r) * 5, f.y - Math.sin(f.r) * 5); ctx.lineTo(f.x + Math.cos(f.r) * 5, f.y + Math.sin(f.r) * 5); ctx.stroke();
    }
  };
  loop();
}
