"""Contrasta la deuda del CSV con el XLSX oficial de Hacienda (en miles de euros)."""
import csv, re, sys, zipfile
import xml.etree.ElementTree as ET
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def filas(ruta):
    z = zipfile.ZipFile(ruta)
    cadenas = []
    if 'xl/sharedStrings.xml' in z.namelist():
        cadenas = [''.join(t.text or '' for t in si.iter(NS + 't'))
                   for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    for fila in ET.fromstring(z.read('xl/worksheets/sheet1.xml')).iter(NS + 'row'):
        celdas = {}
        for c in fila.iter(NS + 'c'):
            v = c.find(NS + 'v')
            if v is None:
                continue
            col = re.match(r'[A-Z]+', c.get('r')).group()
            celdas[col] = cadenas[int(v.text)] if c.get('t') == 's' else v.text
        yield celdas

if __name__ == '__main__':
    f = list(filas(sys.argv[1]))

    oficial = {x['D'] + x['F']: float(x['H']) * 1000 for x in f if x.get('A') == '2025'}
    with open('fuentes/municipios.csv', encoding='utf-8-sig') as h:
        csvf = list(csv.DictReader(h))
    comunes = mal = 0
    peores = []
    for m in csvf:
        if m['codigo_ine'] not in oficial or not m['deuda_por_habitante_eur']:
            continue
        comunes += 1
        total = float(m['deuda_por_habitante_eur']) * int(m['habitantes'])
        o = oficial[m['codigo_ine']]
        # el CSV puede dividir entre la población de otro año: margen del 10 %
        if abs(total - o) > max(0.10 * o, 1000):
            mal += 1
            peores.append((m['municipio'], round(total), round(o), m['habitantes']))
    print('comunes', comunes, 'de', len(oficial), '| fuera del margen', mal)
    print(sorted(peores, key=lambda p: -abs(p[1] - p[2]))[:8])
