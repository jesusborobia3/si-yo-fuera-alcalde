import * as J from './juego.mjs';
import * as T from './texto.mjs';
import { dibujar } from './tarjeta.mjs';

const raiz = document.querySelector('#juego');
const GUARDADO = 'si-yo-fuera-alcalde';
const BASE = location.origin + location.pathname;
let indice = null;
let p = null;      // partida: { m, mediana, semilla, reto, e }

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = (s) => raiz.querySelector(s);

// --- contador: un píxel, sin cookies. Solo en la web publicada, y si falla no pasa nada.
function contar(ruta, evento = true) {
  if (!location.hostname.endsWith('.github.io')) return;
  const q = new URLSearchParams({ p: ruta, t: 'Si yo fuera alcalde', e: evento, rnd: Math.random().toString(36).slice(2) });
  if (!evento && document.referrer) q.set('r', document.referrer);
  new Image().src = `https://jesusbs14.goatcounter.com/count?${q}`;
}

// --- guardar: recargar a mitad no pierde la partida
const guardar = () => { try { sessionStorage.setItem(GUARDADO, JSON.stringify({ ...p, v: 1 })); } catch { /* modo privado */ } };
const olvidar = () => { try { sessionStorage.removeItem(GUARDADO); } catch { /* igual */ } };
function recuperar() {
  try {
    const d = JSON.parse(sessionStorage.getItem(GUARDADO));
    return d?.v === 1 && d.m?.id && Number.isFinite(d.e?.confianza) && Number.isInteger(d.e.turno) ? d : null;
  } catch { return null; }
}

async function leer(ruta) {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

function pintar(html, foco = true) {
  raiz.innerHTML = html;
  raiz.querySelectorAll('[data-v]').forEach((i) => i.style.setProperty('--v', i.dataset.v));
  if (!foco) return;
  scrollTo(0, 0);
  const h = $('[tabindex="-1"]');
  h?.focus({ preventScroll: true });
}

function fallo(reintentar) {
  pintar(`<h1 class="placa">Si yo fuera alcalde</h1>
    <h2 tabindex="-1">No se han podido cargar los datos</h2><p>Comprueba la conexión y vuelve a probar.</p>
    <button class="boton" id="otra">Reintentar</button>`);
  $('#otra').onclick = reintentar;
}

// --- portada
async function portada(foco = true) {
  p = null; olvidar();
  pintar(`<h1 class="placa">Si yo fuera alcalde</h1>
    <p class="entrada">Gobierna tu pueblo cuatro años con las cuentas que tiene de verdad. Son tres minutos. Al final, los vecinos votan.</p>
    <div><label class="campo">¿Qué municipio quieres gobernar?
      <input type="search" id="q" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Escribe su nombre"></label>
      <ul class="hallados" id="hallados"></ul><p class="nota" id="sin" role="status"></p></div>
    <button class="boton otro" id="azar">Uno al azar</button>`, foco);
  const q = $('#q'), lista = $('#hallados'), sin = $('#sin');
  const mostrar = () => {
    if (!indice) return;
    const filas = T.buscar(indice.municipios, q.value);
    lista.innerHTML = filas.map(([id, n, prov]) => `<li><button data-id="${esc(id)}"><b>${esc(n)}</b><span>${esc(prov)}</span></button></li>`).join('');
    sin.textContent = q.value.trim().length > 1 && !filas.length ? 'No encuentro ese municipio. Si es una pedanía, prueba con su Ayuntamiento.' : '';
  };
  q.oninput = mostrar;
  q.onkeydown = (ev) => { if (ev.key === 'Enter') lista.querySelector('button')?.click(); };
  lista.onclick = (ev) => { const b = ev.target.closest('button'); if (b) elegir(b.dataset.id); };
  $('#azar').onclick = () => indice && elegir(indice.municipios[Math.floor(Math.random() * indice.municipios.length)][0]);
  try { indice ??= await leer('datos/indice.json'); mostrar(); } catch { fallo(() => portada()); }
}

async function elegir(id, semilla = null, nota = null) {
  try {
    indice ??= await leer('datos/indice.json');
    if (!indice.municipios.some(([x]) => x === id)) { salir(); return; }
    const m = (await leer(`datos/p${id.slice(0, 2)}.json`)).find((x) => x.id === id);
    const mediana = indice.medianas[indice.tramos.filter((t) => m.hab >= t).length];
    const s = semilla ?? Math.floor(Math.random() * 1e9);
    p = { m, mediana, semilla: s, reto: nota, e: J.iniciar(m, mediana, s) };
    ficha();
  } catch { fallo(() => elegir(id, semilla, nota)); }
}

// --- con qué te encuentras
function comparar(v, med) {
  if (v == null || med == null) return '';
  if (Math.abs(v - med) <= Math.max(0.05 * med, 0.05)) return 'como los de su tamaño';
  return v > med ? 'más que los de su tamaño' : 'menos que los de su tamaño';
}
function ficha() {
  const { m, mediana, e } = p, est = (k) => e.estimadas.includes(k);
  const dato = (t, v, k, d = 0, u = ' €') => `<div><dt>${t}</dt><dd><span class="cifra">${T.numero(est(k) ? mediana[k] : m[k], d)}${u}</span>
    <small>${est(k) ? 'estimado: no consta el dato' : comparar(m[k], mediana[k])}</small></dd></div>`;
  pintar(`<h1 class="placa" tabindex="-1">${esc(m.nombre)}<small>${esc(m.provincia)}</small></h1>
    ${p.reto == null ? '' : `<p class="reto">Te han retado: <b>${p.reto}/100</b> en este municipio, con los mismos problemas que vas a tener tú.</p>`}
    <p class="entrada">Son las elecciones y has ganado. Esto es lo que te encuentras en el Ayuntamiento:</p>
    <dl class="cifras">
      <div><dt>Vecinos</dt><dd><span class="cifra">${T.numero(m.hab)}</span></dd></div>
      ${dato('Deuda por vecino', 0, 'deuda')}
      ${dato('Gasto al año por vecino', 0, 'gasto')}
      ${dato('Parados por cada 100 vecinos', 0, 'paro', 1, '')}
    </dl>
    <p class="nota">Dispones de unos <b>${T.dinero(e.ingresos * m.hab)}</b> al año, y casi todo se va en sueldos, luz, basuras y contratos. <a href="${esc(/^https:\/\/radiografiamunicipal\.es\//.test(m.ficha) ? m.ficha : 'https://radiografiamunicipal.es')}" target="_blank" rel="noopener">Ver todas sus cuentas</a></p>
    <button class="boton" id="ya">Tomar posesión</button>
    <button class="enlace" id="otro">Elegir otro municipio</button>`);
  $('#ya').onclick = () => { contar('alcalde-inicio'); guardar(); turno(); };
  $('#otro').onclick = () => salir();
}

// --- un año
const barra = (t, v, antes, corte = false) => {
  const d = antes == null ? 0 : Math.round(v) - Math.round(antes);
  return `<div class="barra${v < 40 ? ' mal' : ''}${corte ? ' corte' : ''}"><span>${t}</span><i data-v="${Math.round(v)}"></i>
    <b>${Math.round(v)}${d ? ` <span class="${d > 0 ? 'sube' : 'baja'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : ''}</b></div>`;
};
const barras = (e, a) => `<div class="barras">${barra('Vecinos', e.confianza, a?.confianza, true)}${barra('Servicios', e.servicios, a?.servicios)}
  ${barra('Cuentas', J.resultado(e).cuentas, a && J.resultado(a).cuentas)}</div>`;

function turno() {
  const { m, e } = p, s = J.suceso(e), total = e.ingresos * m.hab;
  const precio = (c) => (c > 0 ? T.dinero(c * total) : c < 0 ? `+${T.dinero(-c * total)}` : 'gratis');
  const opcion = (grupo, valor, texto, { coste = null, detalle = '', no = false, ya = false } = {}) => `<label class="opcion"><input type="radio" name="${grupo}" value="${valor}"${no ? ' disabled' : ''}${ya ? ' checked' : ''}>
    <b>${esc(texto)}</b>${coste === null ? '' : `<span>${precio(coste)}</span>`}${detalle ? `<small>${esc(detalle)}</small>` : ''}</label>`;
  const hechos = new Set(e.historia.map((h) => h.proyecto));
  pintar(`<h1 class="placa chica">${esc(m.nombre)}<small>Año ${e.turno + 1} de ${J.TURNOS}</small></h1>
    ${barras(e)}
    <p class="nota">${e.turno ? '' : 'La raya marca lo que necesitas para que te reelijan: 50 o más en «Vecinos». '}${e.deuda > 1 ? `Debéis ${T.dinero(e.deuda * m.hab)}.` : 'No tenéis deuda.'}${J.intervenido(e) ? ' Es tanta que no os dejan empezar obras caras.' : ''}</p>
    <form class="grupo">
    <fieldset><legend tabindex="-1">${esc(s.texto)}<small>Suceso inventado</small></legend>
      ${s.respuestas.map((r, i) => opcion('respuesta', i, r.texto, { coste: r.coste })).join('')}</fieldset>
    <fieldset><legend>Tu proyecto del año<small>Cada uno se hace una sola vez. Te quedan ${J.TURNOS - e.turno} ${J.TURNOS - e.turno === 1 ? 'año' : 'años'}.</small></legend>
      ${Object.entries(J.PROYECTOS).filter(([k]) => k === 'nada' || !hechos.has(k)).map(([k, x]) => opcion('proyecto', k, x.texto,
    { coste: k === 'nada' ? null : x.coste, detalle: k === 'nada' ? '' : T.efectos(x), no: !J.permitido(e, k) })).join('')}</fieldset>
    <fieldset class="tres"><legend>El IBI<small>Ahora está ${Math.abs(e.ibi - 1) < 0.01 ? 'como lo encontraste' : `un ${Math.round(Math.abs(e.ibi - 1) * 100)} % por ${e.ibi > 1 ? 'encima' : 'debajo'} de como lo encontraste`}.</small></legend>
      ${opcion('ibi', 'bajar', 'Bajar 10 %')}${opcion('ibi', 'mantener', 'Dejarlo', { ya: true })}${opcion('ibi', 'subir', 'Subir 10 %')}</fieldset>
    <button class="boton" disabled>Cerrar el año</button></form>`);
  const f = $('form'), b = $('form .boton');
  f.onchange = () => { const d = new FormData(f); b.disabled = !(d.get('respuesta') && d.get('proyecto') && d.get('ibi')); };
  f.onsubmit = (ev) => {
    ev.preventDefault();
    const d = new FormData(f);
    if (b.disabled) return;
    const antes = p.e;
    p.e = J.jugar(antes, { ibi: d.get('ibi'), proyecto: d.get('proyecto'), respuesta: Number(d.get('respuesta')) });
    guardar();
    if (J.terminado(p.e)) contar('alcalde-fin');
    balance(antes);
  };
}

function balance(antes) {
  const { m, e } = p, d = (e.deuda - antes.deuda) * m.hab, fin = J.terminado(e);
  const saldo = Math.abs(d) < 100 ? (e.deuda > 1 ? 'La deuda se queda como estaba.' : 'Cierras el año sin deuda.') : d > 0 ? `La deuda sube ${T.dinero(d)}.` : `Quitas ${T.dinero(-d)} de deuda.`;
  pintar(`<h1 class="placa chica">${esc(m.nombre)}<small>Fin del año ${e.turno}</small></h1>
    <article class="periodico"><p>La Voz de ${esc(m.nombre)} (periódico inventado)</p><h2 tabindex="-1">${esc(T.titular(antes, e, m.nombre))}</h2></article>
    ${barras(e, antes)}
    <p>${saldo} ${Math.abs(e.paro - antes.paro) < 0.05 ? '' : e.paro < antes.paro ? 'Baja el paro.' : 'Sube el paro.'}</p>
    <button class="boton" id="sigue">${fin ? 'Abrir las urnas' : 'Empezar el año ' + (e.turno + 1)}</button>`);
  $('#sigue').onclick = fin ? final : turno;
}

// --- elecciones
function final() {
  const { m, e, semilla, reto } = p, r = J.resultado(e), ini = J.iniciar(m, p.mediana, semilla);
  const url = T.enlace(BASE, m.id, semilla, r.nota);
  const contra = reto == null ? '' : r.nota > reto ? `Superas el reto: te pedían ${reto}.` : r.nota === reto ? `Empatas con quien te retó: ${reto}.` : `Te han ganado: el reto estaba en ${reto}.`;
  pintar(`<h1 class="placa chica">${esc(m.nombre)}<small>${esc(m.provincia)}</small></h1>
    <section class="final"><div class="sello${r.reelegido ? '' : ' no'}">${r.reelegido ? 'Te reeligen' : 'No te reeligen'}</div>
      <p class="marca">${r.nota}<small>/100</small></p><h2 tabindex="-1">${esc(T.veredicto(r))}</h2>${contra ? `<p>${contra}</p>` : ''}</section>
    ${barras(e, ini)}
    <p class="nota">Deuda por vecino: de ${T.numero(ini.deuda)} a ${T.numero(e.deuda)} €. Paro: de ${T.numero(ini.paro, 1)} a ${T.numero(e.paro, 1)} por cada 100 vecinos.${e.estimadas.length ? ' Alguna cifra de partida era estimada.' : ''}</p>
    <div class="grupo"><button class="boton" id="comparte">Retar a alguien</button>
      <p class="aviso" role="status" id="aviso"></p>
      <button class="boton otro" id="repite">Volver a intentarlo</button>
      <button class="boton otro" id="otro">Gobernar otro municipio</button></div>`);
  let foto = null;
  dibujar({ nombre: m.nombre, provincia: m.provincia, r, frase: T.veredicto(r) }).then((f) => { foto = f; }, () => {});
  $('#comparte').onclick = () => compartir(T.mensaje(m.nombre, r, url), foto);
  $('#repite').onclick = () => { p.e = J.iniciar(m, p.mediana, semilla); p.reto = Math.max(r.nota, reto ?? 0); guardar(); turno(); contar('alcalde-inicio'); };
  $('#otro').onclick = () => salir();
}

async function compartir(texto, foto) {
  const avisa = (t) => { const a = $('#aviso'); if (a) a.textContent = t; };
  const datos = foto && navigator.canShare?.({ files: [foto] }) ? { text: texto, files: [foto] } : { text: texto };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share(datos); contar('alcalde-compartir'); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(texto); contar('alcalde-compartir'); avisa('Copiado. Pégalo donde quieras.'); } catch { avisa(texto); }
}

function salir() { history.replaceState(null, '', location.pathname); portada(); }

// --- arranque: partida a medias, reto en la dirección o portada
contar(location.pathname, false);
const llega = T.reto(location.search), antes = recuperar();
if (antes && (!llega || (llega.id === antes.m.id && (llega.semilla ?? antes.semilla) === antes.semilla))) {
  p = { m: antes.m, mediana: antes.mediana, semilla: antes.semilla, reto: antes.reto, e: antes.e };
  if (J.terminado(p.e)) final(); else turno();
} else if (llega) elegir(llega.id, llega.semilla, llega.nota);
else portada(false);
