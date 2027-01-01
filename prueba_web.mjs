// Partida entera en un navegador de verdad, a 360 px. Uso: node prueba_web.mjs [carpeta de capturas]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
const { chromium } = createRequire(new URL('../_tools/nav/package.json', import.meta.url))('playwright-core');
const fotos = process.argv[2];
const tipos = { html: 'text/html', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
const srv = http.createServer(async (q, r) => {
  const ruta = new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  try { const b = await readFile(new URL(`./web${ruta}`, import.meta.url)); r.writeHead(200, { 'content-type': tipos[ruta.split('.').pop()] ?? 'text/plain' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
await new Promise((ok) => srv.once('listening', ok));
const base = `http://127.0.0.1:${srv.address().port}/`;
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM ?? execSync('find ~/.cache/ms-playwright -type f -perm -u+x -name "*headless*shell*" | head -1').toString().trim() });
const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'es-ES' });
const pag = await ctx.newPage();
const errores = [], fuera = [];
pag.on('pageerror', (e) => errores.push(String(e)));
pag.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
pag.on('request', (q) => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) fuera.push(q.url()); });
let n = 0;
const foto = async (nombre) => { if (fotos) await pag.screenshot({ path: `${fotos}/${n++}-${nombre}.png`, fullPage: true }); };
const cabe = async (d) => assert.ok(await pag.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `se sale por la derecha: ${d}`);

await pag.goto(base); await foto('portada'); await cabe('portada');
await pag.fill('#q', 'la zarza');
await pag.waitForSelector('.hallados button'); await foto('buscar');
assert.ok(await pag.locator('.hallados li').count() >= 2);
await pag.fill('#q', 'agreda'); await pag.click('.hallados button >> text=Ágreda');
await pag.waitForSelector('#ya'); await foto('ficha'); await cabe('ficha');
await pag.click('#ya');
async function anio(a) {
  await pag.waitForSelector('form');
  if (a === 0) { await foto('anio'); await cabe('año'); assert.ok(await pag.locator('form .boton').isDisabled()); }
  await pag.locator('input[name=respuesta]').first().check();
  await pag.locator('input[name=proyecto]:not([disabled]):not([value=nada])').first().check();
  await pag.locator('input[name=ibi][value=mantener]').check();
  if (a === 0) await foto('elegido');
  await pag.click('form .boton'); await pag.waitForSelector('.periodico');
  if (a === 0) { await foto('balance'); await cabe('balance'); }
}
await anio(0); await pag.click('#sigue'); await anio(1); await pag.click('#sigue');
await pag.reload(); await pag.waitForSelector('form');
assert.match(await pag.textContent('.placa'), /Año 3 de 4/);
await anio(2); await pag.click('#sigue'); await anio(3);
await pag.click('#sigue'); await pag.waitForSelector('.marca'); await pag.waitForTimeout(700); await foto('final'); await cabe('final');
await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
await pag.click('#comparte'); await pag.waitForSelector('#aviso:not(:empty)');
const texto = await pag.evaluate(() => navigator.clipboard.readText().catch(() => document.querySelector('#aviso').textContent));
assert.match(texto, /He gobernado Ágreda.*\?m=42004&s=\d+&r=\d+/); console.log(texto);
// la imagen del reto
const img = await pag.evaluate(async () => { const t = await import('./tarjeta.mjs'); const f = await t.dibujar({ nombre: "Cruïlles, Monells i Sant Sadurní de l'Heura", provincia: 'Girona', r: { nota: 72, reelegido: true }, frase: 'Otros cuatro años, y con ganas' });
  return [...new Uint8Array(await f.arrayBuffer())]; });
assert.ok(img.length > 20000); if (fotos) await (await import('node:fs/promises')).writeFile(`${fotos}/tarjeta.png`, Buffer.from(img));
// la imagen que enseña WhatsApp al pegar el enlace
if (fotos) {
  const og = await (await nav.newContext({ viewport: { width: 1200, height: 630 } })).newPage(); await og.goto(base);
  await og.evaluate(() => { document.body.innerHTML = '<div id="og"><div class="placa">Si yo fuera alcalde</div><p>Gobierna tu pueblo cuatro años<br>con sus cuentas de verdad</p><b>¿Te reeligen?</b></div>';
    const s = new CSSStyleSheet(); s.replaceSync('body{max-width:none;padding:0}#og{width:1200px;height:630px;padding:60px 70px;display:grid;align-content:space-between;justify-items:center;text-align:center}#og .placa{width:100%;font:700 138px/1.1 "Barlow Condensed";white-space:nowrap;padding:45px 20px 55px;border-radius:26px;box-shadow:inset 0 0 0 12px #123f8c,inset 0 0 0 19px #fff}#og p{font-size:46px;line-height:1.25}#og b{font:700 62px/1 "Barlow Condensed";color:#b4451f}');
    document.adoptedStyleSheets = [s]; });
  await og.waitForTimeout(300); await og.screenshot({ path: `${fotos}/og.png` });
}
// quien recibe el reto
const otro = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 }); const p2 = await otro.newPage();
p2.on('pageerror', (e) => errores.push(String(e)));
await p2.goto(base + texto.match(/\?m=\S+/)[0]); await p2.waitForSelector('.reto'); assert.match(await p2.textContent('.reto'), /\/100/);
if (fotos) await p2.screenshot({ path: `${fotos}/reto.png` });
for (const [u, sel] of [['?m=99999', '#q'], ['?m=<b>', '#q'], ['?m=42001', '#ya']]) { await p2.goto(base + u); await p2.waitForSelector(sel); }
assert.match(await p2.textContent('.cifras'), /estimado/);       // Abejar no tiene el gasto
// sin almacenamiento, el juego sigue
const p3 = await otro.newPage(); await p3.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('no'); } }));
await p3.goto(base + '?m=28079'); await p3.click('#ya'); await p3.waitForSelector('form');
assert.deepEqual(errores, []); assert.deepEqual(fuera, []);
console.log('todo bien'); await nav.close(); srv.close();
