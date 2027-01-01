// Motor del juego: funciones puras, sin DOM. El dinero va en euros por habitante y año.
// Es una simplificación para jugar, no un modelo de la hacienda local.

export const TURNOS = 4;
// Límite de deuda sobre ingresos a partir del cual no se puede gastar en proyectos caros
// (inspirado en el 110 % del art. 53 de la Ley de Haciendas Locales).
export const DEUDA_TOPE = 1.1;
const PESO_IBI = 0.25;   // parte de los ingresos que supuestamente viene del IBI
const INTERES = 0.04;
const PROYECTO_BARATO = 0.01;

export const IBI = {
  bajar:    { texto: 'Bajar el IBI un 10 %', cambio: -0.1, confianza: 3 },
  mantener: { texto: 'Dejar el IBI como está', cambio: 0, confianza: 0 },
  subir:    { texto: 'Subir el IBI un 10 %', cambio: 0.1, confianza: -4 },
};

// coste: fracción de los ingresos iniciales.
export const PROYECTOS = {
  nada:    { texto: 'Ningún proyecto nuevo: a ahorrar', coste: 0, servicios: -3, confianza: -3, paro: 0 },
  calles:  { texto: 'Arreglar calles y aceras', coste: 0.05, servicios: 7, confianza: 6, paro: 0 },
  mayores: { texto: 'Centro de día para mayores', coste: 0.08, servicios: 11, confianza: 6, paro: -0.2 },
  empleo:  { texto: 'Naves y locales para nuevos negocios', coste: 0.07, servicios: 2, confianza: 2, paro: -0.8 },
  agua:    { texto: 'Renovar las tuberías', coste: 0.06, servicios: 10, confianza: 1, paro: 0 },
  fiestas: { texto: 'Las mejores fiestas de la comarca', coste: 0.03, servicios: 0, confianza: 7, paro: 0 },
  verde:   { texto: 'Parque y sombra en las plazas', coste: 0.01, servicios: 3, confianza: 3, paro: 0 },
};

// Sucesos inventados: la web debe rotularlos como tales.
// min y max: habitantes entre los que tiene sentido. Si no están, vale para cualquiera.
export const SUCESOS = [
  { id: 'riada', texto: 'Una tormenta inunda la parte baja.', respuestas: [
    { texto: 'Reparar y mejorar el drenaje', coste: 0.06, servicios: 3, confianza: 3 },
    { texto: 'Parchear lo urgente', coste: 0.02, servicios: -6, confianza: -4 }] },
  { id: 'fabrica', texto: 'Una empresa quiere instalarse si le rebajáis las tasas.', respuestas: [
    { texto: 'Aceptar', coste: 0.03, confianza: 1, paro: -0.9 },
    { texto: 'Rechazar', coste: 0, confianza: -2 }] },
  { id: 'consultorio', max: 20000, texto: 'El consultorio médico necesita obras.', respuestas: [
    { texto: 'Pagarlas desde el Ayuntamiento', coste: 0.04, servicios: 5, confianza: 5 },
    { texto: 'Esperar a que pague otra administración', coste: 0, servicios: -6, confianza: -6 }] },
  { id: 'fondos', texto: 'Sale una subvención si el Ayuntamiento pone una parte.', respuestas: [
    { texto: 'Pedirla y poner la parte', coste: 0.03, servicios: 7, confianza: 2 },
    { texto: 'Dejarla pasar', coste: 0, confianza: -3 }] },
  { id: 'ruido', texto: 'Los vecinos del centro se quejan del ruido nocturno.', respuestas: [
    { texto: 'Limitar horarios', coste: 0, confianza: -2, paro: 0.2, servicios: 2 },
    { texto: 'No tocar nada', coste: 0, confianza: -3 }] },
  { id: 'caldera', texto: 'La caldera del colegio se rompe en enero.', respuestas: [
    { texto: 'Cambiarla por una nueva', coste: 0.03, servicios: 3, confianza: 3 },
    { texto: 'Alquilar estufas', coste: 0.01, servicios: -4, confianza: -5 }] },
  { id: 'herencia', max: 50000, texto: 'Una vecina deja al Ayuntamiento una casona en ruinas.', respuestas: [
    { texto: 'Rehabilitarla como biblioteca', coste: 0.05, servicios: 8, confianza: 4 },
    { texto: 'Venderla', coste: -0.04, confianza: -3 }] },
  { id: 'plantilla', texto: 'La plantilla municipal pide refuerzos.', respuestas: [
    { texto: 'Contratar', coste: 0.04, servicios: 6, paro: -0.2 },
    { texto: 'Que aguanten otro año', coste: 0, servicios: -5, confianza: -1 }] },
  { id: 'tienda', max: 2000, texto: 'Cierra la única tienda del pueblo.', respuestas: [
    { texto: 'Abrir una en un local municipal', coste: 0.03, servicios: 5, confianza: 4, paro: -0.2 },
    { texto: 'Organizar un autobús al súper', coste: 0.01, servicios: 0, confianza: -2 }] },
  { id: 'escuela', max: 3000, texto: 'Si no llegan dos niños más, cierra la escuela.', respuestas: [
    { texto: 'Ofrecer casa barata a familias nuevas', coste: 0.04, servicios: 5, confianza: 5 },
    { texto: 'Aceptar el cierre', coste: 0, servicios: -7, confianza: -6 }] },
  { id: 'orquesta', max: 20000, texto: 'La orquesta cancela la víspera de las fiestas.', respuestas: [
    { texto: 'Pagar otra a precio de oro', coste: 0.02, confianza: 4 },
    { texto: 'Un altavoz y que pinche un vecino', coste: 0, confianza: -3 }] },
  { id: 'aparcar', min: 15000, texto: 'No hay quien aparque en el centro.', respuestas: [
    { texto: 'Hacer un aparcamiento a las afueras', coste: 0.05, servicios: 6, confianza: 2 },
    { texto: 'Poner zona azul', coste: -0.02, servicios: 1, confianza: -6 }] },
  { id: 'pisos', min: 20000, texto: 'Los pisos turísticos llenan un barrio y sus vecinos protestan.', respuestas: [
    { texto: 'Limitar las licencias', coste: 0.01, servicios: 2, confianza: 3, paro: 0.2 },
    { texto: 'Dejarlo como está', coste: 0, confianza: -5, paro: -0.2 }] },
  { id: 'autobus', min: 30000, texto: 'Se averían tres autobuses urbanos la misma semana.', respuestas: [
    { texto: 'Comprar nuevos', coste: 0.05, servicios: 7, confianza: 3 },
    { texto: 'Quitar frecuencias hasta arreglarlos', coste: 0.01, servicios: -6, confianza: -5 }] },
];

const entre = (v, min = 0, max = 100) => Math.min(max, Math.max(min, v));

// Generador determinista: la misma semilla da los mismos sucesos.
export function barajar(semilla, habitantes = 10000) {
  let s = semilla >>> 0;
  const azar = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const orden = SUCESOS.flatMap((s, i) => (habitantes >= (s.min ?? 0) && habitantes <= (s.max ?? Infinity) ? [i] : []));
  for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  return orden.slice(0, TURNOS);
}

// municipio y mediana vienen de web/datos; una cifra que falta se toma de la mediana y se anota.
export function iniciar(municipio, mediana, semilla = 2027) {
  const estimadas = [];
  const cifra = (clave) => {
    if (municipio[clave] != null) return municipio[clave];
    estimadas.push(clave);
    return mediana[clave];
  };
  const ingresos = cifra('gasto');
  const deuda = cifra('deuda');
  const paro = cifra('paro');
  return {
    turno: 0, ingresos, ibi: 1, deuda, paro, paroInicial: paro, estimadas,
    servicios: 50, confianza: 50, sucesos: barajar(semilla, municipio.hab), historia: [],
  };
}

export const intervenido = (e) => e.deuda > DEUDA_TOPE * e.ingresos;
export const terminado = (e) => e.turno >= TURNOS;
export const suceso = (e) => (terminado(e) ? null : SUCESOS[e.sucesos[e.turno]]);
// Cada proyecto se hace una sola vez por mandato; ahorrar se puede repetir.
export const permitido = (e, proyecto) =>
  (proyecto === 'nada' || !e.historia.some((h) => h.proyecto === proyecto)) &&
  (!intervenido(e) || PROYECTOS[proyecto].coste <= PROYECTO_BARATO);

export function jugar(e, { ibi, proyecto, respuesta }) {
  const s = suceso(e);
  if (!s) throw new Error('El mandato ya ha terminado');
  const i = IBI[ibi], p = PROYECTOS[proyecto], r = s.respuestas[respuesta];
  if (!i || !p || !r) throw new Error('Decisión desconocida');
  if (!permitido(e, proyecto)) throw new Error('Ese proyecto ya está hecho o hay demasiada deuda para pagarlo');

  const nivelIbi = e.ibi + i.cambio;
  const entra = e.ingresos * (1 + PESO_IBI * (nivelIbi - 1));
  // 95 % de los ingresos se va en funcionar; queda un 5 % de margen.
  const sale = e.ingresos * (0.95 + p.coste + r.coste) + e.deuda * INTERES;
  const balance = entra - sale;
  const deuda = Math.max(0, e.deuda - balance);
  const paro = Math.max(0, e.paro + p.paro + (r.paro ?? 0));
  const servicios = entre(e.servicios - 2 + p.servicios + (r.servicios ?? 0));
  let confianza = e.confianza - 2 + i.confianza + p.confianza + (r.confianza ?? 0);
  confianza += (servicios - 50) / 10 - (paro - e.paro) * 5;
  if (deuda > DEUDA_TOPE * e.ingresos) confianza -= 10;
  else if (deuda > e.deuda) confianza -= ((deuda - e.deuda) / e.ingresos) * 100;

  return {
    ...e, turno: e.turno + 1, ibi: nivelIbi, deuda, paro, servicios,
    confianza: entre(confianza),
    historia: [...e.historia, { ibi, proyecto, suceso: s.id, respuesta, balance }],
  };
}

export function resultado(e) {
  const cuentas = entre(100 - (e.deuda / e.ingresos) * 80);
  const nota = Math.round(0.4 * e.confianza + 0.35 * e.servicios + 0.25 * cuentas);
  return { nota, reelegido: e.confianza >= 50 && !intervenido(e), cuentas: Math.round(cuentas) };
}
