/* Turnero por pasos, configurable: servicio → (profesional) → día y hora → datos → confirmar (WhatsApp + .ics).
   Con `preparar()` / `elegirProfesional()` otros módulos lo dejan listo (configuradores, tarjetas del equipo). */
import { gsap } from 'gsap';
import { DIAS, MES, pad, hh } from './tiempo.js';

const D = document;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * cfg: { T, WA, negocio, lugar, equipo:{rotulo,titulo,ayuda,sin}, tituloServicio, campos:[{id,label,tipo,opciones,req,err,placeholder}],
 *        mensaje(est,ctx)=>string, notaDemo, tituloApp }
 */
export function crearTurnero(cfg) {
  const T = cfg.T, hayEq = T.EQUIPO.length > 0;
  const PASOS = hayEq ? ['Servicio', cfg.equipo.rotulo || 'Profesional', 'Fecha y hora', 'Tus datos', 'Confirmar'] : ['Servicio', 'Fecha y hora', 'Tus datos', 'Confirmar'];
  const K = hayEq ? { serv: 0, eq: 1, fecha: 2, datos: 3, conf: 4 } : { serv: 0, fecha: 1, datos: 2, conf: 3 };
  const ULT = PASOS.length - 1;
  const est = { paso: 0, serv: null, barbero: 'cualquiera', asig: null, sug: null, dia: null, hora: null, nombre: '', nota: '', campos: {} };
  let cuerpo, pasada;

  function el(tag, attrs, kids) {
    const n = D.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'on') for (const ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach((c) => { if (c) n.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
    return n;
  }
  const cabecera = () => el('ol', { class: 'pasos', 'aria-label': 'Pasos de la reserva' }, PASOS.map((t, i) => {
    const li = el('li', { class: i < est.paso ? 'hecho' : i === est.paso ? 'actual' : '' }, [el('span', { text: t })]);
    if (i === est.paso) li.setAttribute('aria-current', 'step');
    li.insertBefore(D.createTextNode((i + 1) + ' '), li.firstChild);
    return li;
  }));
  function opcion(grupo, id, valor, titulo, detalle, marcado, deshabilitado, onChange) {
    const inp = el('input', { type: 'radio', name: grupo, id, value: valor });
    if (marcado) inp.checked = true;
    if (deshabilitado) inp.disabled = true;
    inp.addEventListener('change', onChange);
    return el('div', { class: 'opcion' }, [inp, el('label', { for: id }, [titulo ? el('b', { text: titulo }) : null, el('span', { text: detalle })])]);
  }
  const volver = () => el('button', { type: 'button', class: 'golpe golpe--fantasma', text: 'Volver', on: { click: () => ir(est.paso - 1) } });
  const servicio = () => T.servPorId(est.serv);
  const iniciales = (n) => n.split(' ').map((x) => x[0]).join('').slice(0, 2);
  const avatar = (b) => el('span', { class: 'avatar', style: '--tono:' + (b ? b.tono : '#EFE9DC'), 'aria-hidden': 'true', text: b ? iniciales(b.n) : '+' });
  const asignado = () => T.barberoPorId(est.asig);
  const quien = () => { const b = asignado(); return b ? b.n + (est.barbero === 'cualquiera' ? ' (sin preferencia)' : '') : 'Sin preferencia'; };

  function pasoServicio() {
    const fs = el('fieldset', { class: 'opciones' }, [el('legend', { class: 'sr-solo', text: 'Servicio' })]);
    const sig = el('button', { type: 'button', class: 'golpe', text: hayEq ? 'Elegir ' + (cfg.equipo.rotulo || 'profesional').toLowerCase() : 'Elegir fecha y hora', on: { click: () => { if (est.serv) ir(1); } } });
    if (!est.serv) sig.disabled = true;
    T.SERV.forEach((s) => fs.appendChild(opcion('serv', 'serv-' + s.id, s.id, s.n, T.precio(s) + ' · ' + s.d, est.serv === s.id, false, () => {
      est.serv = s.id; est.dia = null; est.hora = null; est.asig = null; sig.disabled = false;
    })));
    return el('div', { class: 'paso' }, [
      el('h3', { text: cfg.tituloServicio || 'Elegí el servicio', tabindex: '-1', id: 'paso-titulo' }),
      est.nota && est.nota.indexOf(cfg.prefijoNota || 'Armado') === 0 ? el('p', { class: 'paso__ayuda paso__ayuda--vivo', text: '✓ ' + est.nota }) : el('p', { class: 'paso__ayuda', text: 'Ves el precio y cuánto dura antes de elegir horario.' }),
      fs, el('div', { class: 'acciones' }, [sig]),
    ]);
  }
  function pasoEquipo() {
    const s = servicio();
    const fs = el('fieldset', { class: 'opciones opciones--barberos' }, [el('legend', { class: 'sr-solo', text: cfg.equipo.rotulo })]);
    const sig = el('button', { type: 'button', class: 'golpe', text: 'Elegir fecha y hora', on: { click: () => ir(K.fecha) } });
    const una = (id, b, detalle, prox) => {
      const inp = el('input', { type: 'radio', name: 'barbero', id: 'barb-' + id, value: id });
      if (est.barbero === id) inp.checked = true;
      inp.addEventListener('change', () => { est.barbero = id; est.dia = null; est.hora = null; est.asig = null; });
      return el('div', { class: 'opcion opcion--barbero' }, [inp, el('label', { for: 'barb-' + id }, [
        avatar(b),
        el('span', { class: 'barbero__txt' }, [
          el('b', { text: b ? b.n : 'Sin preferencia' }), el('span', { text: detalle }),
          prox ? el('em', { text: 'Próximo turno: ' + prox.cuando + ' ' + prox.hora }) : el('em', { text: 'Sin lugar en estos días' }),
        ]),
        est.sug === id ? el('i', { class: 'barbero__marca', text: cfg.equipo.recomendado || 'Recomendado' }) : null,
      ])]);
    };
    fs.appendChild(una('cualquiera', null, cfg.equipo.sin || 'El turno más próximo, con quien esté libre.', T.proximoDe('cualquiera', s)));
    T.EQUIPO.forEach((b) => fs.appendChild(una(b.id, b, b.rol, T.proximoDe(b.id, s))));
    return el('div', { class: 'paso' }, [
      el('h3', { text: cfg.equipo.titulo || 'Elegí con quién', tabindex: '-1', id: 'paso-titulo' }),
      el('p', { class: 'paso__ayuda', text: s.n + ' · ' + T.precio(s) + ' · ' + s.d + '. ' + (cfg.equipo.ayuda || 'Si no tenés preferencia, te damos el primer lugar libre.') }),
      fs, el('div', { class: 'acciones' }, [volver(), sig]),
    ]);
  }
  function pasoFecha() {
    const s = servicio(), dias = T.listarDias(s, 8, est.barbero), bq = T.barberoPorId(est.barbero);
    const horasBox = el('div', { class: 'horas', role: 'radiogroup', 'aria-label': 'Horarios disponibles' });
    const sig = el('button', { type: 'button', class: 'golpe', text: 'Seguir', on: { click: () => { if (est.dia && est.hora != null) ir(K.datos); } } });
    if (est.hora == null) sig.disabled = true;
    const pintarHoras = () => {
      horasBox.innerHTML = '';
      const d = dias.find((x) => x.iso === est.dia);
      if (!d) { horasBox.appendChild(el('p', { class: 'paso__ayuda', text: 'Elegí un día para ver los horarios.' })); return; }
      T.listarHoras(d, s, est.barbero).forEach((h) => horasBox.appendChild(opcion('hora', 'hora-' + h.min, String(h.min), '', hh(h.min), est.hora === h.min, h.ocupado, () => {
        est.hora = h.min; est.asig = est.barbero === 'cualquiera' ? h.barbero : est.barbero; sig.disabled = false;
      })));
      if (!quieto) gsap.from(horasBox.children, { opacity: 0, y: 10, duration: .45, stagger: .02, ease: 'power3.out' });
    };
    const diasBox = el('div', { class: 'dias' });
    dias.forEach((d) => diasBox.appendChild(opcion('dia', 'dia-' + d.iso, d.iso, DIAS[d.dow].slice(0, 3), d.d + ' ' + MES[d.m - 1], est.dia === d.iso, false, () => {
      est.dia = d.iso; est.hora = null; sig.disabled = true; pintarHoras();
    })));
    pintarHoras();
    return el('div', { class: 'paso' }, [
      el('h3', { text: cfg.tituloFecha || 'Día y horario', tabindex: '-1', id: 'paso-titulo' }),
      el('p', { class: 'paso__ayuda', text: s.n + ' · ' + T.precio(s) + ' · ' + s.d + (hayEq ? ' · ' + (bq ? 'con ' + bq.corto : 'sin preferencia') : '') }),
      el('fieldset', null, [el('legend', { class: 'paso__ayuda', text: 'Día' }), diasBox]),
      el('fieldset', null, [el('legend', { class: 'paso__ayuda', text: 'Horario' }), horasBox]),
      el('div', { class: 'acciones' }, [volver(), sig]),
      el('p', { class: 'nota', text: 'Disponibilidad de ejemplo: en tu web real se conecta con tu agenda.' }),
    ]);
  }
  function pasoDatos() {
    const inN = el('input', { type: 'text', id: 'f-nombre', name: 'nombre', autocomplete: 'name', required: '', 'aria-describedby': 'f-nombre-err', value: est.nombre });
    const err = el('p', { class: 'error', id: 'f-nombre-err', role: 'alert' });
    const inT = el('textarea', { id: 'f-nota', name: 'nota', rows: '3', maxlength: '240' });
    inT.value = est.nota;
    if (cfg.placeholderNota) inT.setAttribute('placeholder', cfg.placeholderNota);
    const extras = (cfg.campos || []).map((c) => {
      const id = 'f-' + c.id;
      let inp;
      if (c.tipo === 'select') {
        inp = el('select', { id, name: c.id }, [el('option', { value: '', text: c.placeholder || 'Elegí una opción' })].concat(c.opciones.map((o) => el('option', { value: o, text: o }))));
      } else inp = el('input', { type: c.tipo || 'text', id, name: c.id, autocomplete: c.auto || 'off', placeholder: c.placeholder || '' });
      inp.value = est.campos[c.id] || '';
      const e = el('p', { class: 'error', id: id + '-err', role: 'alert' });
      inp.addEventListener('input', () => { inp.removeAttribute('aria-invalid'); e.textContent = ''; });
      return { c, inp, e, nodo: el('div', { class: 'campo' }, [el('label', { for: id, text: c.label }), inp, e]) };
    });
    const form = el('form', { novalidate: '', on: { submit: (ev) => {
      ev.preventDefault();
      const v = inN.value.replace(/\s+/g, ' ').trim();
      if (v.length < 2) { inN.setAttribute('aria-invalid', 'true'); err.textContent = 'Escribí tu nombre para que sepamos a quién esperar.'; inN.focus(); return; }
      for (const x of extras) {
        const val = x.inp.value.trim();
        if (x.c.req && !val) { x.inp.setAttribute('aria-invalid', 'true'); x.e.textContent = x.c.err || 'Completá este dato.'; x.inp.focus(); return; }
        est.campos[x.c.id] = val;
      }
      est.nombre = v; est.nota = inT.value.trim(); ir(K.conf);
    } } }, [
      el('div', { class: 'campo' }, [el('label', { for: 'f-nombre', text: 'Tu nombre' }), inN, err]),
    ].concat(extras.map((x) => x.nodo)).concat([
      el('div', { class: 'campo' }, [el('label', { for: 'f-nota', text: cfg.etiquetaNota || 'Algo que debamos saber (opcional)' }), inT]),
      el('div', { class: 'acciones' }, [volver(), el('button', { type: 'submit', class: 'golpe', text: 'Revisar y confirmar' })]),
    ]));
    inN.addEventListener('input', () => { inN.removeAttribute('aria-invalid'); err.textContent = ''; });
    return el('div', { class: 'paso' }, [el('h3', { text: 'Tus datos', tabindex: '-1', id: 'paso-titulo' }), el('p', { class: 'paso__ayuda', text: 'Sólo lo necesario. No guardamos nada en esta demo.' }), form]);
  }
  function fechaLarga() {
    const p = est.dia.split('-'), f = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return DIAS[f.getUTCDay()] + ' ' + (+p[2]) + ' de ' + MES[+p[1] - 1];
  }
  const ctx = () => ({ servicio: servicio(), cuando: fechaLarga() + ' a las ' + hh(est.hora), pro: asignado() });
  const mensajeWA = () => {
    if (cfg.mensaje) return cfg.mensaje(est, ctx());
    const c = ctx();
    return 'Hola, soy ' + est.nombre + '. Quiero reservar ' + c.servicio.n + (c.pro ? ' con ' + c.pro.corto : '') + ' el ' + fechaLarga() + ' a las ' + hh(est.hora) + '.' + (est.nota ? ' ' + est.nota : '');
  };
  function bajarICS() {
    const s = servicio(), p = est.dia.split('-').map(Number);
    const z = (min) => { const f = new Date(Date.UTC(p[0], p[1] - 1, p[2], 0, min + 180));
      return f.getUTCFullYear() + pad(f.getUTCMonth() + 1) + pad(f.getUTCDate()) + 'T' + pad(f.getUTCHours()) + pad(f.getUTCMinutes()) + '00Z'; };
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + cfg.negocio + '//Demo//ES', 'BEGIN:VEVENT',
      'UID:' + est.dia + '-' + est.hora + '@demo.local', 'DTSTAMP:' + z(0).slice(0, 8) + 'T000000Z',
      'DTSTART:' + z(est.hora), 'DTEND:' + z(est.hora + (s.m || 30)), 'SUMMARY:' + s.n + (asignado() ? ' con ' + asignado().corto : '') + ' en ' + cfg.negocio,
      'LOCATION:' + cfg.lugar, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = el('a', { href: url, download: 'turno.ics' });
    D.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function pasoConfirmar() {
    const s = servicio();
    const filas = [['Servicio', s.n]];
    if (hayEq) filas.push([cfg.equipo.rotulo || 'Profesional', quien()]);
    filas.push(['Cuándo', fechaLarga() + ', ' + hh(est.hora)], ['Duración', s.d], ['Precio', T.precio(s)], ['A nombre de', est.nombre]);
    (cfg.campos || []).forEach((c) => { if (est.campos[c.id]) filas.push([c.label, est.campos[c.id]]); });
    if (est.nota) filas.push(['Nota', est.nota]);
    const dl = el('dl', { class: 'resumen' }, filas.map(([t, v]) => el('div', null, [el('dt', { text: t }), el('dd', { text: v })])));
    const wa = el('a', { class: 'golpe', href: 'https://wa.me/' + cfg.WA + '?text=' + encodeURIComponent(mensajeWA()), target: '_blank', rel: 'noopener', text: 'Confirmar por WhatsApp' });
    const ics = el('button', { type: 'button', class: 'golpe golpe--fantasma', text: 'Agregar al calendario', on: { click: bajarICS } });
    return el('div', { class: 'paso' }, [
      el('h3', { text: 'Último paso', tabindex: '-1', id: 'paso-titulo' }),
      el('p', { class: 'paso__ayuda', text: 'Revisá y mandá el turno. Lo confirmamos por WhatsApp.' }),
      dl, el('div', { class: 'acciones' }, [volver(), wa, ics]),
      el('p', { class: 'nota', text: cfg.notaDemo || 'Demo: el turno no queda registrado hasta que lo confirme el negocio.' }),
    ]);
  }
  const PASOS_FN = hayEq ? [pasoServicio, pasoEquipo, pasoFecha, pasoDatos, pasoConfirmar] : [pasoServicio, pasoFecha, pasoDatos, pasoConfirmar];
  function render() { cuerpo.innerHTML = ''; cuerpo.appendChild(cabecera()); cuerpo.appendChild(PASOS_FN[est.paso]()); }
  function enfocar() { const t = cuerpo.querySelector('#paso-titulo'); if (t) t.focus({ preventScroll: true }); }
  function ir(n, sinFoco) {
    n = Math.max(0, Math.min(ULT, n));
    if (n > 0 && !est.serv) n = 0;
    const cambio = () => { est.paso = n; render(); if (!sinFoco) enfocar(); };
    if (quieto) { cambio(); return; }
    pasada.classList.remove('corre'); void pasada.offsetWidth; pasada.classList.add('corre');
    setTimeout(cambio, 240);
  }
  return {
    preparar(servId, nota, sugerido) {
      if (!T.servPorId(servId)) return;
      if (est.serv !== servId) { est.serv = servId; est.dia = null; est.hora = null; est.asig = null; }
      if (nota != null) est.nota = nota;
      est.sug = sugerido || null;
      est.paso = 1; render();
    },
    elegirProfesional(id) {
      if (!T.barberoPorId(id)) return;
      est.barbero = id; est.dia = null; est.hora = null; est.asig = null;
      est.paso = est.serv ? K.fecha : 0; render();
    },
    campo(id, valor) { est.campos[id] = valor; },
    iniciar() {
      const app = D.getElementById('turnero-app');
      if (!app) return;
      const cont = el('div', { class: 'turnero__ui' });
      pasada = el('div', { class: 'pasada', 'aria-hidden': 'true' });
      cuerpo = el('div', { class: 'turnero__cuerpo' });
      cont.appendChild(cuerpo); cont.appendChild(pasada);
      app.innerHTML = ''; app.appendChild(cont);
      render();
      D.querySelectorAll('[data-barbero]').forEach((a) => a.addEventListener('click', () => this.elegirProfesional(a.getAttribute('data-barbero'))));
      D.querySelectorAll('[data-servicio]').forEach((a) => a.addEventListener('click', () => this.preparar(a.getAttribute('data-servicio'))));
    },
  };
}
