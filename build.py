"""Genera web/datos/ desde fuentes/municipios.csv (Radiografía Municipal, CC BY 4.0)."""
import csv
import json
import statistics
from pathlib import Path

RAIZ = Path(__file__).parent
TRAMOS = [1000, 5000, 20000, 50000]  # habitantes; el último tramo es "50.000 o más"
# clave corta -> (columna del CSV, columna del año)
CIFRAS = {
    'deuda': ('deuda_por_habitante_eur', 'deuda_anio'),
    'gasto': ('gasto_por_habitante_eur', 'gasto_anio'),
    'ibi': ('ibi_urbano_pct', 'ibi_anio'),
    'renta': ('renta_por_persona_eur', 'renta_anio'),
    'paro': ('parados_por_100_hab', 'paro_mes'),
}


def tramo(habitantes):
    return sum(habitantes >= t for t in TRAMOS)


def numero(texto):
    """Celda vacía = no consta; nunca se convierte en cero."""
    return None if texto == '' else round(float(texto), 2)


def municipio(fila):
    m = {
        'id': fila['codigo_ine'],
        'nombre': fila['municipio'],
        'provincia': fila['provincia'],
        'hab': int(fila['habitantes']),
        'ficha': fila['ficha'],
    }
    for clave, (columna, _) in CIFRAS.items():
        m[clave] = numero(fila[columna])
    return m


def medianas(municipios):
    """Mediana de cada cifra entre los municipios del mismo tramo de población."""
    salida = []
    for i in range(len(TRAMOS) + 1):
        grupo = [m for m in municipios if tramo(m['hab']) == i]
        fila = {'n': len(grupo)}
        for clave in CIFRAS:
            valores = [m[clave] for m in grupo if m[clave] is not None]
            fila[clave] = round(statistics.median(valores), 2) if valores else None
        salida.append(fila)
    return salida


def anios(filas):
    salida = {}
    for clave, (_, columna) in CIFRAS.items():
        distintos = sorted({f[columna] for f in filas if f[columna]})
        salida[clave] = distintos[-1]
    return salida


def construir(filas):
    municipios = [municipio(f) for f in filas]
    provincias = {}
    for m in municipios:
        provincias.setdefault(m['id'][:2], []).append(m)
    indice = {
        'fuente': 'Radiografía Municipal (radiografiamunicipal.es), a partir de datos del INE, '
                  'el Ministerio de Hacienda y el SEPE. CC BY 4.0',
        'anios': anios(filas),
        'tramos': TRAMOS,
        'medianas': medianas(municipios),
        'municipios': [[m['id'], m['nombre'], m['provincia']] for m in municipios],
    }
    return indice, provincias


def main():
    with open(RAIZ / 'fuentes' / 'municipios.csv', encoding='utf-8-sig', newline='') as f:
        filas = list(csv.DictReader(f))
    indice, provincias = construir(filas)
    destino = RAIZ / 'web' / 'datos'
    destino.mkdir(parents=True, exist_ok=True)

    def guardar(nombre, datos):
        texto = json.dumps(datos, ensure_ascii=False, separators=(',', ':'))
        (destino / nombre).write_text(texto + '\n', encoding='utf-8')

    guardar('indice.json', indice)
    for codigo, lista in provincias.items():
        guardar(f'p{codigo}.json', lista)
    print(len(indice['municipios']), 'municipios,', len(provincias), 'provincias')


if __name__ == '__main__':
    main()
