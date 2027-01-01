# Alcalde (nombre provisional)

Juego de navegador: eliges tu municipio, partes de sus cifras reales y haces un mandato. En construcción.

    python3 build.py                 # regenera web/datos/ desde fuentes/municipios.csv
    python3 -m unittest -q
    node --test test_juego.mjs       # motor del juego (web/juego.mjs)
    python3 contraste.py deuda.xlsx  # contrasta la deuda con el XLSX de Hacienda

## Datos

Fuente: [Radiografía Municipal](https://radiografiamunicipal.es/datos) (radiografiamunicipal.es), a partir de
datos del INE, el Ministerio de Hacienda, el SEPE, Función Pública (ISPA) y el Ministerio del Interior.
Licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). CSV preparado el 10-12-2026, descargado el 31-12-2026.
Se han recortado columnas, redondeado a dos decimales y calculado medianas por tramo de población.

Contraste del 31-12-2026 con la [deuda viva a 31-12-2025](https://www.hacienda.gob.es/es-ES/Areas%20Tematicas/Administracion%20Electronica/OVEELL/Paginas/DeudaViva.aspx):
los 8.132 municipios casan por código y 33 se desvían más de un 10 % (el contraste multiplica por la población de 2026).
