/* Música opcional (archivo de dominio público o con licencia) + "clic" sintético. Apagada por defecto:
   sólo suena si la persona la activa, y el archivo recién se pide en ese momento. */
export function crearSonido({ archivo = null, vol = 0.5 } = {}) {
  let ctx = null, audio = null, maestro = null, activo = false, fade = 0;
  function armar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC(); maestro = ctx.createGain(); maestro.gain.value = 0;
      if (archivo) {
        audio = new Audio(archivo); audio.loop = true; audio.preload = 'auto'; audio.crossOrigin = 'anonymous';
        const f = ctx.createMediaElementSource(audio), calido = ctx.createBiquadFilter(); calido.type = 'lowpass'; calido.frequency.value = 7000;
        f.connect(calido).connect(maestro);
      }
      maestro.connect(ctx.destination); return true;
    } catch { ctx = null; audio = null; return false; }
  }
  function encender(on) {
    activo = on;
    if (on && !ctx && !armar()) { activo = false; return false; }
    if (!ctx) return activo;
    const t = ctx.currentTime; maestro.gain.cancelScheduledValues(t); clearTimeout(fade);
    if (on) { ctx.resume(); if (audio) audio.play().catch(() => { activo = false; }); maestro.gain.setValueAtTime(maestro.gain.value, t); maestro.gain.linearRampToValueAtTime(vol, t + 2.2); }
    else { maestro.gain.setValueAtTime(maestro.gain.value, t); maestro.gain.linearRampToValueAtTime(0, t + 0.9); fade = setTimeout(() => { if (!activo && audio) audio.pause(); }, 1000); }
    return activo;
  }
  const modular = (v) => { if (ctx && activo && audio) maestro.gain.setTargetAtTime(vol * (0.82 + 0.18 * v), ctx.currentTime, 0.4); };
  function clic() {
    if (!ctx || !activo) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.07);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.1);
  }
  return { encender, estaActivo: () => activo, modular, clic, hayArchivo: !!archivo };
}
