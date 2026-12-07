# -*- coding: utf-8 -*-
"""Reduce las tres tipografías de Byte a los caracteres que usa la web (alfabeto latino, signos y flechas).

Lee los originales de ``tipografias/originales/*.ttf`` y escribe ``tipografias/*.woff``. Conserva los ejes de peso de las fuentes variables.
Necesita ``fonttools`` (``pip install fonttools``). Las tres tipografías tienen licencia SIL OFL: conserva el archivo de licencia de cada descarga
y comprueba que su licencia permita distribuir versiones reducidas.

Uso (desde cualquier carpeta):

    python3 herramientas/subconjunto_fuentes.py
"""
from pathlib import Path
from fontTools import subset

RAIZ = Path(__file__).resolve().parent.parent
ORIGENES = RAIZ / 'tipografias' / 'originales'
DESTINO = RAIZ / 'tipografias'

# Caracteres que se conservan: ASCII, latín-1 (tildes, ñ, ¿, ¡), œ, comillas, rayas, puntos suspensivos, euro, marca registrada y flechas
UNICODES = 'U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DC,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC,U+2122,U+2190-2193,U+2713'


def reducir(origen, destino):
    """Crea el archivo WOFF reducido de una tipografía y devuelve (tamaño original, tamaño final) en bytes."""
    opciones = subset.Options()
    opciones.flavor = 'woff'
    opciones.layout_features = ['*']
    opciones.notdef_outline = True
    opciones.name_IDs = ['*']
    fuente = subset.load_font(str(origen), opciones)
    sub = subset.Subsetter(opciones)
    sub.populate(unicodes=subset.parse_unicodes(UNICODES))
    sub.subset(fuente)
    subset.save_font(fuente, str(destino), opciones)
    return origen.stat().st_size, destino.stat().st_size


if __name__ == '__main__':
    for ttf in sorted(ORIGENES.glob('*.ttf')):
        destino = DESTINO / (ttf.stem + '.woff')
        antes, despues = reducir(ttf, destino)
        print(f'{ttf.name}: {antes // 1024} KB -> {destino.name}: {despues // 1024} KB')
