/* Hora y disponibilidad de ejemplo, configurables por negocio (en la web real viene de la agenda). */
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const pad = (n) => ('0' + n).slice(-2);
export const hh = (min) => pad(Math.floor(min / 60)) + ':' + pad(min % 60);
export const fmt = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * cfg: { tz, abre, cierra, paso=30, abierto:(dow)=>bool, servicios:[{id,n,p,m,d}], equipo:[{id,n,corto,rol,esp,libres,desde,tono}]|[] }
 */
export function crearTiempo(cfg) {
  const TZ = cfg.tz || 'America/Argentina/Buenos_Aires';
  const PASO = cfg.paso || 30, ABRE = cfg.abre, CIERRA = cfg.cierra;
  const SERV = cfg.servicios, EQUIPO = cfg.equipo || [];
  const abierto = cfg.abierto || ((d) => d >= 2 && d <= 6);
  const servPorId = (id) => SERV.find((s) => s.id === id) || null;
  const barberoPorId = (id) => EQUIPO.find((b) => b.id === id) || null;
  const trabaja = (b, dia) => !(b.libres || []).includes(dia);
  const precio = (s) => (s.p === 0 ? 'Gratis' : s.p ? fmt(s.p) : 'a cotizar');

  function ahoraBA() {
    const o = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
        .formatToParts(new Date()).forEach((x) => { o[x.type] = x.value; });
      return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute };
    } catch {
      const n = new Date();
      return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate(), h: n.getHours(), mi: n.getMinutes() };
    }
  }
  const dow = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

  function ocupado(iso, min, quien = '') {
    let h = 7; const c = iso + min + quien;
    for (let i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) >>> 0;
    return h % 4 === 0;
  }
  const libreEn = (b, d, t) => trabaja(b, d.dow) && t >= (b.desde || ABRE) && !ocupado(d.iso, t, b.id);
  const sinEquipo = !EQUIPO.length;

  function listarHoras(d, s, quien = 'cualquiera') {
    const a = ahoraBA(), hoy = d.y === a.y && d.m === a.m && d.d === a.d, out = [];
    const eq = sinEquipo ? null : (quien === 'cualquiera' ? EQUIPO : [barberoPorId(quien)]);
    const cierraEfectivo = cfg.cierraDia ? cfg.cierraDia(d.dow) : CIERRA;
    const abreEfectivo = cfg.abreDia ? cfg.abreDia(d.dow) : ABRE;
    const tiempos = [];
    if (cfg.slots) cfg.slots(d.dow).forEach((x) => tiempos.push(x));
    else for (let t = abreEfectivo; t + (s.m || PASO) <= cierraEfectivo; t += PASO) tiempos.push(t);
    for (const t of tiempos) {
      if (hoy && t < a.h * 60 + a.mi + 60) continue;
      if (sinEquipo) { out.push({ min: t, ocupado: ocupado(d.iso, t, s.id), barbero: null }); continue; }
      if (!eq.some((b) => trabaja(b, d.dow) && t >= (b.desde || ABRE))) continue;
      const libre = eq.find((b) => libreEn(b, d, t));
      out.push({ min: t, ocupado: !libre, barbero: libre ? libre.id : null });
    }
    return out;
  }
  function listarDias(s, cuantos = 8, quien = 'cualquiera') {
    const a = ahoraBA(), out = []; let k = 0;
    while (out.length < cuantos && k < 45) {
      const f = new Date(Date.UTC(a.y, a.m - 1, a.d + k));
      const d = { y: f.getUTCFullYear(), m: f.getUTCMonth() + 1, d: f.getUTCDate(), dow: f.getUTCDay() };
      d.iso = d.y + '-' + pad(d.m) + '-' + pad(d.d);
      if (abierto(d.dow) && listarHoras(d, s, quien).some((h) => !h.ocupado)) out.push(d);
      k++;
    }
    return out;
  }
  function proximoDe(quien = 'cualquiera', s = SERV[0]) {
    const a = ahoraBA();
    for (const d of listarDias(s, 6, quien)) {
      const libre = listarHoras(d, s, quien).find((h) => !h.ocupado);
      if (!libre) continue;
      const hoy = d.y === a.y && d.m === a.m && d.d === a.d;
      const manana = d.dow === new Date(Date.UTC(a.y, a.m - 1, a.d + 1)).getUTCDay();
      return { cuando: hoy ? 'hoy' : manana ? 'mañana' : DIAS[d.dow], hora: hh(libre.min), min: libre.min, barbero: libre.barbero, hoy };
    }
    return null;
  }
  function proximoLibre(s = SERV[0]) {
    const p = proximoDe('cualquiera', s);
    if (!p) return null;
    let libresHoy = 0;
    if (p.hoy) { const d = listarDias(s, 1)[0]; libresHoy = d ? listarHoras(d, s).filter((h) => !h.ocupado).length : 0; }
    return { cuando: p.cuando, hora: p.hora, libresHoy };
  }
  function estadoLocal() {
    const a = ahoraBA(), dia = dow(a.y, a.m, a.d), min = a.h * 60 + a.mi;
    if (cfg.estado) return cfg.estado({ dia, min, hh, DIAS });
    const ab = cfg.abreDia ? cfg.abreDia(dia) : ABRE, ci = cfg.cierraDia ? cfg.cierraDia(dia) : CIERRA;
    if (abierto(dia) && min >= ab && min < ci) return { on: true, txt: (cfg.textoAbierto || 'Abierto ahora') + ' · ' + (cfg.verbo || 'cerramos') + ' a las ' + hh(ci) };
    if (abierto(dia) && min < ab) return { on: false, txt: 'Cerrado · abrimos hoy a las ' + hh(ab) };
    let k = 1; while (!abierto((dia + k) % 7)) k++;
    const prox = (dia + k) % 7;
    return { on: false, txt: 'Cerrado · abrimos ' + (k === 1 ? 'mañana' : DIAS[prox]) + ' a las ' + hh(cfg.abreDia ? cfg.abreDia(prox) : ABRE) };
  }
  return { TZ, SERV, EQUIPO, servPorId, barberoPorId, trabaja, precio, ahoraBA, dow, ocupado, listarHoras, listarDias, proximoDe, proximoLibre, estadoLocal, ABRE, CIERRA };
}
