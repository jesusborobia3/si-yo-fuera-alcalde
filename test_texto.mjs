import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from './web/texto.mjs';
import * as J from './web/juego.mjs';

const filas = JSON.parse(readFileSync(new URL('./web/datos/indice.json', import.meta.url))).municipios;
const nombres = (q) => T.buscar(filas, q).map((f) => `${f[1]} (${f[2]})`);

test('busca sin tildes, en las dos lenguas y con repetidos', () => {
  assert.ok(nombres('agreda')[0].startsWith('Ágreda'));
  assert.ok(nombres('Aiara')[0].startsWith('Ayala'));
  assert.equal(nombres('la zarza').filter((n) => n.startsWith('La Zarza (')).length, 2);
  assert.ok(nombres('madrid')[0].startsWith('Madrid'));
  assert.deepEqual(T.buscar(filas, ' a '), []);
  assert.deepEqual(T.buscar(filas, '(*)'), []);
});

test('dinero legible', () => {
  assert.equal(T.dinero(1234567), '1,2 millones €');
  assert.equal(T.dinero(1000000), '1 millón €');
  assert.equal(T.dinero(5_700_000_000), '5.700 millones €');
  assert.equal(T.dinero(48_300), '48.000 €');
  assert.equal(T.dinero(-1540), '−1.500 €');
});

test('el reto solo acepta lo que tiene la forma esperada', () => {
  assert.deepEqual(T.reto('?m=42004&s=7&r=63'), { id: '42004', semilla: 7, nota: 63 });
  assert.deepEqual(T.reto('?m=42004'), { id: '42004', semilla: null, nota: null });
  assert.deepEqual(T.reto('?m=42004&r=63'), { id: '42004', semilla: null, nota: null });
  assert.equal(T.reto('?m=../x'), null);
  assert.equal(T.reto('?m=42004&s=7&r=900').nota, null);
});

test('hay titular y veredicto para todo', () => {
  const ini = J.iniciar({ gasto: 1400, deuda: 100, paro: 4, hab: 3000 }, {});
  for (const ibi of Object.keys(J.IBI)) for (const proyecto of Object.keys(J.PROYECTOS)) for (const respuesta of [0, 1])
    assert.ok(T.titular(ini, J.jugar(ini, { ibi, proyecto, respuesta }), 'Ágreda'));
  for (const nota of [0, 50, 60, 70, 90]) for (const reelegido of [true, false]) assert.ok(T.veredicto({ nota, reelegido }));
  assert.match(T.mensaje('Ágreda', { nota: 72, reelegido: true }, 'https://x/?m=1'), /72\/100.*https:/);
});
