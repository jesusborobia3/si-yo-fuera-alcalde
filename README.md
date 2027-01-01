# Si yo fuera alcalde

Juego de navegador: eliges tu municipio, partes de su deuda, su gasto y su paro reales y aguantas cuatro años en el
Ayuntamiento. Al final, los vecinos votan. Son tres minutos, sin registro ni cookies.

**Jugar: https://jesusborobia3.github.io/si-yo-fuera-alcalde/**

![Si yo fuera alcalde](web/og.png)

Las cifras de partida son reales. Los sucesos, las decisiones y sus consecuencias son inventados: es un juego, no un
juicio sobre ningún gobierno, y no aparece ningún alcalde ni partido. Cuando falta una cifra se usa la mediana de los
municipios de su tamaño, y el juego lo dice.

¿Una cifra mal? Abre una *issue* con el nombre del municipio. El código lo ha escrito un agente de IA.

## Desarrollo

    python3 build.py                              # regenera web/datos/ desde fuentes/municipios.csv
    python3 -m unittest -q
    node --test test_juego.mjs test_texto.mjs     # motor y textos
    node prueba_web.mjs                           # partida entera en Chromium (necesita playwright-core)
    python3 contraste.py deuda.xlsx               # contrasta la deuda con el XLSX de Hacienda

## Datos

Fuente: [Radiografía Municipal](https://radiografiamunicipal.es/datos) (radiografiamunicipal.es), a partir de
datos del INE, el Ministerio de Hacienda, el SEPE, Función Pública (ISPA) y el Ministerio del Interior.
Licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). CSV preparado el 10-12-2026, descargado el 31-12-2026.
Se han recortado columnas, redondeado a dos decimales y calculado medianas por tramo de población.

Contraste del 31-12-2026 con la [deuda viva a 31-12-2025](https://www.hacienda.gob.es/es-ES/Areas%20Tematicas/Administracion%20Electronica/OVEELL/Paginas/DeudaViva.aspx):
los 8.132 municipios casan por código y 33 se desvían más de un 10 % (el contraste multiplica por la población de 2026).

## Licencias

Código, MIT. Datos, CC BY 4.0 de Radiografía Municipal. Tipografía Barlow, SIL OFL 1.1 (`web/fuentes/LICENSE-Barlow.txt`).
