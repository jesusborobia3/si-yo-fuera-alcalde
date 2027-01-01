// Textos y formato: funciones puras, sin DOM.
import { PROYECTOS, IBI, DEUDA_TOPE } from './juego.mjs';

const normal = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

let cache = null, cacheDe = null;
const claves = (filas) => {
  if (cacheDe !== filas) { cache = filas.map(([, n, p]) => [normal(n), normal(p)]); cacheDe = filas; }
  return cache;
};

// filas: [id, nombre, provincia]. Primero lo que empieza igual; los repetidos salen todos, con su provincia.
export function buscar(filas, consulta, max = 8) {
  const q = normal(consulta);
  if (q.length < 2) return [];
  const hallados = [];
  claves(filas).forEach(([n, p], i) => {
    const rango = n === q ? 0 : n.startsWith(q) ? 1 : ` ${n}`.includes(` ${q}`) ? 2 : n.includes(q) ? 3 : `${n} ${p}`.startsWith(q) ? 1 : -1;
    if (rango >= 0) hallados.push([rango, n.length, i]);
  });
  return hallados.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, max).map(([, , i]) => filas[i]);
}

// A mano: no todos los navegadores ponen punto en los miles de cuatro cifras.
const num = (v, d = 0) => {
  const [entero, decimales] = Math.abs(v).toFixed(d).split('.');
  const t = entero.replace(/\B(?=(\d{3})+$)/g, '.') + (decimales ? `,${decimales}` : '');
  return v < 0 && /[1-9]/.test(t) ? `−${t}` : t;
};
export const numero = num;

// Dinero de todo el municipio, redondeado para leerlo de un vistazo.
export function dinero(v) {
  const a = Math.abs(v), signo = v < 0 ? '−' : '';
  if (a >= 9.95e6) return `${signo}${num(a / 1e6)} millones €`;
  if (a >= 1e6) { const t = num(a / 1e6, 1); return `${signo}${t} ${t === '1,0' ? 'millón' : 'millones'} €`.replace(',0 ', ' '); }
  if (a >= 1e4) return `${signo}${num(Math.round(a / 1e3) * 1e3)} €`;
  return `${signo}${num(Math.round(a / 100) * 100)} €`;
}

// Un titular por año. Manda lo más grave; el resto lo decide el proyecto.
export function titular(antes, ahora, nombre) {
  const h = ahora.historia.at(-1);
  const tope = (e) => e.deuda > DEUDA_TOPE * e.ingresos;
  if (tope(ahora) && !tope(antes)) return `Hacienda pone la lupa sobre las cuentas de ${nombre}`;
  if (ahora.confianza - antes.confianza <= -10) return 'Pitos al equipo de gobierno en el pleno';
  if (h.ibi === 'subir' && h.proyecto === 'nada') return 'Sube el IBI y los vecinos preguntan para qué';
  if (antes.deuda > 1 && ahora.deuda <= 1) return `${nombre} se queda sin deuda`;
  return {
    nada: 'Un año sin obras: el Ayuntamiento prefiere ahorrar',
    calles: 'Adiós a los baches: terminan las obras de las calles',
    mayores: 'Abre el centro de día y ya hay lista de espera',
    empleo: 'Llegan los primeros negocios a las naves municipales',
    agua: 'Tuberías nuevas: nadie las ve, pero ya no hay cortes',
    fiestas: 'Las fiestas desbordan la plaza',
    verde: 'Estrenan sombra en la plaza y ya no queda un banco libre',
  }[h.proyecto];
}

export function efectos({ servicios = 0, confianza = 0, paro = 0 }) {
  const s = [];
  if (servicios >= 8) s.push('mejora mucho los servicios'); else if (servicios > 0) s.push('mejora los servicios');
  if (confianza >= 5) s.push('gusta a los vecinos');
  if (paro <= -0.5) s.push('crea empleo');
  if (servicios < 0) s.push('los servicios empeoran');
  return s.join(' · ');
}

export function veredicto(r) {
  if (!r.reelegido) return r.nota >= 55 ? 'Dejas bien el pueblo, pero pierdes las elecciones' : 'Los vecinos votan a otra persona';
  if (r.nota >= 80) return 'Arrasas: quieren ponerle tu nombre a una calle';
  if (r.nota >= 65) return 'Otros cuatro años, y con ganas';
  return 'Repites por los pelos';
}

export const enlace = (base, id, semilla, nota) => `${base}?m=${id}&s=${semilla}${nota == null ? '' : `&r=${nota}`}`;

export function mensaje(nombre, r, url) {
  return `He gobernado ${nombre} cuatro años, con sus cuentas de verdad: ${r.nota}/100 y ${r.reelegido ? 'me reeligen' : 'me echan'}. ¿Lo haces mejor? ${url}`;
}

// Lo que llega en la dirección lo puede escribir cualquiera: solo pasa lo que tiene la forma esperada.
export function reto(busqueda) {
  const p = new URLSearchParams(busqueda);
  const id = /^\d{5}$/.test(p.get('m') ?? '') ? p.get('m') : null;
  const s = /^\d{1,9}$/.test(p.get('s') ?? '') ? Number(p.get('s')) : null;
  const r = /^\d{1,3}$/.test(p.get('r') ?? '') && Number(p.get('r')) <= 100 ? Number(p.get('r')) : null;
  return id ? { id, semilla: s, nota: s === null ? null : r } : null;
}

export const textoIbi = (k) => IBI[k].texto;
export const textoProyecto = (k) => PROYECTOS[k].texto;
