import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as J from './web/juego.mjs';

const leer = (n) => JSON.parse(readFileSync(new URL(`./web/datos/${n}`, import.meta.url)));
const indice = leer('indice.json');
const todos = readdirSync(new URL('./web/datos/', import.meta.url))
  .filter((n) => /^p\d+\.json$/.test(n)).flatMap(leer);
const mediana = (m) => indice.medianas[indice.tramos.filter((t) => m.hab >= t).length];
const tipico = { gasto: 1400, deuda: 100, paro: 4 };

// Juega un mandato; si el proyecto no está permitido, ahorra.
function mandato(estado, decidir) {
  let e = estado;
  while (!J.terminado(e)) {
    const d = decidir(e);
    if (!J.permitido(e, d.proyecto)) d.proyecto = 'nada';
    e = J.jugar(e, d);
  }
  return e;
}
const fija = (ibi, proyecto, respuesta) => () => ({ ibi, proyecto, respuesta });

function* politicas() {
  for (const ibi of Object.keys(J.IBI))
    for (const proyecto of Object.keys(J.PROYECTOS))
      for (const respuesta of [0, 1]) yield { ibi, proyecto, respuesta };
}

function explorar(e, salida) {
  if (J.terminado(e)) { salida.push(J.resultado(e)); return; }
  for (const d of politicas()) {
    if (J.permitido(e, d.proyecto)) explorar(J.jugar(e, d), salida);
  }
}

test('la misma semilla da los mismos sucesos y no se repiten', () => {
  assert.deepEqual(J.barajar(7), J.barajar(7));
  for (let s = 0; s < 200; s++) assert.equal(new Set(J.barajar(s)).size, J.TURNOS);
});

test('una cifra que falta sale de la mediana y queda anotada', () => {
  const e = J.iniciar({ gasto: null, deuda: 0, paro: null }, tipico);
  assert.equal(e.ingresos, 1400);
  assert.deepEqual(e.estimadas, ['gasto', 'paro']);
});

test('con mucha deuda solo se permiten proyectos baratos', () => {
  const e = J.iniciar({ gasto: 1000, deuda: 5000, paro: 4 }, tipico);
  assert.ok(J.intervenido(e));
  assert.ok(!J.permitido(e, 'mayores'));
  assert.ok(J.permitido(e, 'verde'));
  assert.throws(() => J.jugar(e, { ibi: 'mantener', proyecto: 'mayores', respuesta: 0 }));
  assert.equal(J.resultado(mandato(e, fija('mantener', 'nada', 0))).reelegido, false);
});

test('no se juega un quinto año ni decisiones inventadas', () => {
  const e = J.iniciar(tipico, tipico);
  assert.throws(() => J.jugar(e, { ibi: 'x', proyecto: 'nada', respuesta: 0 }));
  const fin = mandato(e, fija('mantener', 'calles', 0));
  assert.throws(() => J.jugar(fin, { ibi: 'mantener', proyecto: 'nada', respuesta: 0 }));
});

test('un proyecto no se repite en el mismo mandato', () => {
  const e = J.jugar(J.iniciar(tipico, tipico), { ibi: 'mantener', proyecto: 'calles', respuesta: 0 });
  assert.ok(!J.permitido(e, 'calles'));
  assert.ok(J.permitido(e, 'nada'));
});

test('se puede ganar y perder, y las recetas simples no bastan siempre', () => {
  const e = J.iniciar(tipico, tipico);
  const todas = [];
  explorar(e, todas);
  const ganadas = todas.filter((r) => r.reelegido).length / todas.length;
  console.log('reelegido en', (100 * ganadas).toFixed(1), '% de', todas.length, 'mandatos');
  assert.ok(ganadas > 0.01 && ganadas < 0.5);
  assert.equal(J.resultado(mandato(e, fija('mantener', 'nada', 1))).reelegido, false);
  // Bajar impuestos y gastar en lo más caro no puede ser una receta segura.
  const caros = ['mayores', 'empleo', 'agua', 'calles'];
  let gana = 0;
  for (let s = 0; s < 500; s++) {
    const fin = mandato(J.iniciar(tipico, tipico, s),
      (x) => ({ ibi: 'bajar', proyecto: caros[x.turno], respuesta: 0 }));
    if (J.resultado(fin).reelegido) gana++;
  }
  console.log('bajar y gastar gana', gana / 5, '%');
  assert.ok(gana < 250);
});

test('los 8.132 municipios se pueden jugar sin valores rotos', () => {
  assert.equal(todos.length, 8132);
  for (const m of todos) {
    const e = mandato(J.iniciar(m, mediana(m)), fija('mantener', 'calles', 0));
    for (const v of [e.deuda, e.paro, e.servicios, e.confianza, J.resultado(e).nota]) {
      assert.ok(Number.isFinite(v), m.id);
    }
    assert.ok(e.ingresos > 0, m.id);
  }
});

test('cada municipio tiene sucesos de su tamaño', () => {
  for (const hab of [40, 2500, 18000, 25000, 3e6]) for (let s = 0; s < 100; s++) {
    const e = J.iniciar({ ...tipico, hab }, tipico, s);
    assert.equal(new Set(e.sucesos).size, J.TURNOS);
    for (const i of e.sucesos) assert.ok(hab >= (J.SUCESOS[i].min ?? 0) && hab <= (J.SUCESOS[i].max ?? Infinity));
  }
});

test('jugando al azar se gana a veces, y con cabeza casi siempre se puede', () => {
  let azar = 0, n = 0, posible = 0;
  const muestra = todos.filter((_, i) => i % 40 === 0);
  let x = 1; const rnd = (k) => { x = (x * 48271) % 2147483647; return x % k; };
  for (const m of muestra) {
    const fin = mandato(J.iniciar(m, mediana(m), rnd(1e6)), (e) => {
      const libres = Object.keys(J.PROYECTOS).filter((k) => J.permitido(e, k));
      return { ibi: Object.keys(J.IBI)[rnd(3)], proyecto: libres[rnd(libres.length)], respuesta: rnd(2) };
    });
    n++; if (J.resultado(fin).reelegido) azar++;
    // Con cabeza: cada año, lo que mejor deja la suma de confianza y cuentas.
    const bien = mandato(J.iniciar(m, mediana(m), rnd(1e6)), (e) => {
      let mejor = null, v = -1e9;
      for (const d of politicas()) if (J.permitido(e, d.proyecto)) {
        const f = J.jugar(e, d), w = f.confianza + 0.5 * f.servicios - (J.intervenido(f) ? 100 : 0) - 20 * (f.deuda / f.ingresos);
        if (w > v) { v = w; mejor = d; }
      }
      return { ...mejor };
    });
    if (J.resultado(bien).reelegido) posible++;
  }
  console.log('al azar', (100 * azar / n).toFixed(0), '% · con cabeza', (100 * posible / n).toFixed(0), '%');
  assert.ok(azar / n > 0.1 && azar / n < 0.45);
  assert.ok(posible / n > 0.85);
});
