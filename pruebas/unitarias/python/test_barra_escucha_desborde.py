# -*- coding: utf-8 -*-
"""Guarda del desborde de la barra de escucha en WebKit (matriz 336).

En GitHub Actions la matriz falló 315/336: las 21 combinaciones iPhone 14
vertical en catalán (misiones impares) caían en sin_desborde. La causa es el
ancho intrínseco de la opción larga del <select> de voz («Automàtica (només
veu del dispositiu)»): WebKit lo cuenta como desborde horizontal de la página
aunque el select lo recorte con puntos suspensivos. Los select de escucha lo
contienen con overflow: hidden; esta guarda impide quitarlo sin darse cuenta.
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def test_select_de_voz_contiene_su_ancho_intrinseco():
    """La regla de los select de escucha lleva overflow: hidden."""
    for ruta in ('fuente/estilos.css', 'index.html'):
        texto = (RAIZ / ruta).read_text(encoding='utf-8')
        regla = re.search(r'\.escucha-velocidad, \.escucha-voz \{[^}]*\}', texto)
        assert regla, ruta
        assert 'overflow: hidden' in regla.group(0), ruta
