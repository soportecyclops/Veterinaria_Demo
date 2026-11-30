import { crearTiempo } from './motor/tiempo.js';
import { crearTurnero } from './motor/turnero.js';

export const T = crearTiempo({
  paso: 30, abre: 540, cierra: 1200, abierto: (d) => d >= 1 && d <= 6,
  textoAbierto: 'Atendiendo ahora', verbo: 'cerramos',
  servicios: [
    { id: 'consulta', n: 'Consulta clínica', p: 0, m: 30, d: '30 min' },
    { id: 'vacunas', n: 'Control y vacunación', p: 0, m: 20, d: '20 min' },
    { id: 'lab', n: 'Hemograma y bioquímica', p: 0, m: 30, d: '30 min, resultado en 15' },
    { id: 'riesgo', n: 'Riesgo quirúrgico previo', p: 0, m: 45, d: '45 min' },
  ],
  equipo: [
    { id: 'marina', n: 'Dra. Marina Quiroga', corto: 'Dra. Quiroga', rol: 'Clínica médica y felinos', esp: 'Consultorio cat-friendly y protocolo fear-free.', libres: [0, 3], desde: 540, tono: '#FFB454' },
    { id: 'federico', n: 'Dr. Federico Salas', corto: 'Dr. Salas', rol: 'Cirugía y traumatología', esp: 'Tejidos blandos y traumatología, con anestesista exclusivo.', libres: [0, 2], desde: 600, tono: '#5FD9B0' },
    { id: 'julieta', n: 'Dra. Julieta Ferrari', corto: 'Dra. Ferrari', rol: 'Laboratorio e imágenes', esp: 'Hemograma, bioquímica y diagnóstico por imágenes.', libres: [0, 4], desde: 540, tono: '#8FB4FF' },
  ],
});
export const turnero = crearTurnero({
  T, WA: '5491112345678', negocio: 'Centro Veterinario Pampa', lugar: 'Av. Santa Fe 3200\\, Palermo\\, CABA',
  equipo: { rotulo: 'Veterinario', titulo: 'Elegí quién lo atiende', recomendado: 'Sugerido para su caso', sin: 'El primer horario con lugar, con quien esté.' },
  tituloServicio: 'Elegí qué necesita', prefijoNota: 'Armado',
  campos: [
    { id: 'mascota', label: 'Nombre de la mascota', tipo: 'text', req: true, err: 'Decinos cómo se llama para anotarlo.' },
    { id: 'tel', label: 'Teléfono (WhatsApp)', tipo: 'tel', auto: 'tel', req: true, err: 'Dejanos un teléfono para confirmarte el turno.' },
  ],
  etiquetaNota: '¿Algo que debamos saber?', placeholderNota: 'Edad, síntomas, medicación, alergias o si se estresa en la sala de espera.',
  mensaje: (est, c) => 'Hola, soy ' + est.nombre + '. Quiero reservar «' + c.servicio.n + '» para ' + (est.campos.mascota || 'mi mascota') + (c.pro ? ' con ' + c.pro.corto : '') + ' el ' + c.cuando + '. Mi teléfono: ' + (est.campos.tel || '-') + '.' + (est.nota ? ' ' + est.nota : ''),
  notaDemo: 'Demo: el turno no queda registrado hasta que lo confirme el centro. Las urgencias fuera de horario se derivan a la red de guardia.',
});
