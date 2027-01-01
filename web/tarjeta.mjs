// Imagen cuadrada del resultado, para mandarla con el reto.
export async function dibujar({ nombre, provincia, r, frase }) {
  const L = 1080, c = document.createElement('canvas');
  c.width = c.height = L;
  const g = c.getContext('2d');
  await Promise.all(['700 90px "Barlow Condensed"', '600 40px Barlow', '400 40px Barlow'].map((f) => document.fonts.load(f)));
  const fuente = (n) => `700 ${n}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const caja = (x, y, w, h, rad) => { g.beginPath(); g.roundRect(x, y, w, h, rad); };
  const ajustar = (t, max, ancho) => { let n = max; do { g.font = fuente(n); n -= 4; } while (n > 40 && g.measureText(t).width > ancho); };
  g.fillStyle = '#eef0ee'; g.fillRect(0, 0, L, L);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#123f8c'; caja(60, 60, 960, 270, 28); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 8; caja(78, 78, 924, 234, 18); g.stroke();
  g.fillStyle = '#fff'; ajustar(nombre, 130, 860); g.fillText(nombre, L / 2, 180);
  g.font = '400 40px Barlow, sans-serif'; g.fillText(provincia, L / 2, 268);
  g.fillStyle = '#123f8c'; g.font = fuente(330); g.fillText(r.nota, L / 2, 530);
  g.font = '600 42px Barlow, sans-serif'; g.fillStyle = '#55606e'; g.fillText('de 100 puntos', L / 2, 690);
  g.fillStyle = r.reelegido ? '#1f7a4d' : '#b4451f'; g.font = fuente(84);
  g.fillText(r.reelegido ? 'Me reeligen' : 'No me reeligen', L / 2, 795);
  g.fillStyle = '#1b2430'; ajustar(frase, 50, 940); g.fillText(frase, L / 2, 885);
  g.fillStyle = '#123f8c'; g.font = '600 38px Barlow, sans-serif'; g.fillText('Si yo fuera alcalde · ¿y el tuyo?', L / 2, 975);
  g.font = '400 32px Barlow, sans-serif'; g.fillText('jesusborobia3.github.io/si-yo-fuera-alcalde', L / 2, 1025);
  const b = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  return new File([b], 'si-yo-fuera-alcalde.png', { type: 'image/png' });
}
