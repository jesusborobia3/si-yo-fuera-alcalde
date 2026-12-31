import json
import unittest
from pathlib import Path

import build


class Cifras(unittest.TestCase):
    def test_celda_vacia_no_es_cero(self):
        self.assertIsNone(build.numero(''))
        self.assertEqual(build.numero('0'), 0)

    def test_tramos(self):
        self.assertEqual([build.tramo(h) for h in (6, 999, 1000, 5000, 20000, 50000, 3000000)],
                         [0, 0, 1, 2, 3, 4, 4])


class Publicado(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        datos = Path(__file__).parent / 'web' / 'datos'
        cls.indice = json.loads((datos / 'indice.json').read_text(encoding='utf-8'))
        cls.municipios = [m for p in datos.glob('p*.json')
                          for m in json.loads(p.read_text(encoding='utf-8'))]

    def test_estan_todos_y_coinciden_con_el_indice(self):
        self.assertEqual(len(self.municipios), 8132)
        self.assertEqual({m['id'] for m in self.municipios},
                         {m[0] for m in self.indice['municipios']})

    def test_medianas_cuentan_cada_municipio_una_vez(self):
        self.assertEqual(sum(t['n'] for t in self.indice['medianas']), 8132)

    def test_sin_datos_personales_ni_politicos(self):
        claves = set().union(*self.municipios)
        self.assertEqual(claves, {'id', 'nombre', 'provincia', 'hab', 'ficha', *build.CIFRAS})

    def test_anios(self):
        self.assertEqual(self.indice['anios']['deuda'], '2025')
        self.assertEqual(self.indice['anios']['gasto'], '2024')


if __name__ == '__main__':
    unittest.main()
