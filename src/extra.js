/* "Armá la visita": especie + motivo + carácter → pulso SVG, estudios, tiempo, espacio y veterinario. */
const MOT = {
  control: { n: 'Control y vacunación', srv: 'vacunas', dur: '20 min', est: 'Examen clínico, vacunas al día y desparasitación.', pro: 'marina' },
  pasa: { n: 'Consulta por síntomas', srv: 'consulta', dur: '30 min', est: 'Examen clínico completo y, si hace falta, hemograma ahí mismo.', pro: 'marina' },
  lab: { n: 'Hemograma y bioquímica', srv: 'lab', dur: '30 min', est: 'Muestra procesada acá adentro: resultado en 15 minutos.', pro: 'julieta' },
  cirugia: { n: 'Cirugía programada', srv: 'riesgo', dur: '45 min', est: 'Riesgo quirúrgico previo obligatorio: análisis de sangre y electrocardiograma.', pro: 'federico' },
};
const ESP = { perro: ['Perro', '#FFB454'], gato: ['Gato', '#5FD9B0'], otro: ['Otro', '#8FB4FF'] };
const SVG = `
<svg class="vet-svg" viewBox="0 0 520 260" role="img" aria-labelledby="vt-t" focusable="false">
  <title id="vt-t">Huella y pulso de la mascota según lo que elegiste</title>
  <g id="v-huella" transform="translate(260 100)">
    <ellipse id="p0" cx="0" cy="26" rx="46" ry="38"/><ellipse id="p1" cx="-56" cy="-14" rx="16" ry="23" transform="rotate(-20 -56 -14)"/>
    <ellipse id="p2" cx="-20" cy="-42" rx="16" ry="24"/><ellipse id="p3" cx="20" cy="-42" rx="16" ry="24"/><ellipse id="p4" cx="56" cy="-14" rx="16" ry="23" transform="rotate(20 56 -14)"/>
  </g>
  <path id="v-ecg" d="M20 215H150l16-10 12 34 16-62 18 52 12-14H500" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <text id="v-t" x="260" y="252" text-anchor="middle" class="s-v"></text>
</svg>`;

export function iniciarVisita({ gsap: g, turnero, irA, quieto }) {
  const raiz = document.getElementById('armar'); if (!raiz) return;
  raiz.querySelector('.armar__escena').insertAdjacentHTML('afterbegin', SVG);
  const $ = (s) => raiz.querySelector(s);
  const sel = { esp: 'perro', mot: 'control', car: 'tranquilo' };
  const ecg = $('#v-ecg'); const len = ecg.getTotalLength ? ecg.getTotalLength() : 600;
  function pintar() {
    const m = MOT[sel.mot], e = ESP[sel.esp], estres = sel.car === 'estres';
    raiz.querySelectorAll('#v-huella ellipse').forEach((p) => p.setAttribute('fill', e[1]));
    ecg.setAttribute('stroke', e[1]); $('#v-t').textContent = m.n;
    if (!quieto) {
      g.fromTo('#v-huella', { scale: 0.92, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(2)' });
      ecg.style.strokeDasharray = len; g.fromTo(ecg, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.out' });
    }
    const felino = sel.esp === 'gato';
    const sala = felino || estres ? 'Consultorio felino aislado y sala de espera separada, con protocolo fear-free.' : 'Sala de espera general. Si se pone nervioso, avisanos y lo pasamos primero.';
    const pro = felino || estres ? (sel.mot === 'cirugia' ? 'federico' : sel.mot === 'lab' ? 'julieta' : 'marina') : m.pro;
    $('#armar-lectura').innerHTML =
      '<li><b>Visita</b><span>' + m.n + '. <em>' + m.est + '</em></span></li>' +
      '<li><b>Duración</b><span>' + m.dur + ' <em>en la clínica, sin derivar la muestra</em></span></li>' +
      '<li><b>Espacio</b><span>' + sala + '</span></li>' +
      '<li><b>Fuera de hora</b><span>Si se descompensa de noche, llamá igual: te derivamos a la red de guardia con su historia clínica.</span></li>';
    const b = $('#armar-reservar'); b.dataset.srv = m.srv; b.dataset.pro = pro;
    b.dataset.nota = 'Armado: ' + e[0].toLowerCase() + ' · ' + m.n + (estres ? ' · se estresa en la clínica' : '');
  }
  raiz.querySelectorAll('input[type=radio]').forEach((i) => i.addEventListener('change', () => { sel[i.name] = i.value; pintar(); }));
  $('#armar-reservar').addEventListener('click', (e) => { const d = e.currentTarget.dataset; turnero.preparar(d.srv, d.nota, d.pro); irA('#turnero'); });
  pintar();
}
