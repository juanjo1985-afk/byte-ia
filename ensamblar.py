# -*- coding: utf-8 -*-
"""Ensamblador de Byte IA.

Genera el archivo ``index.html`` de la raíz del proyecto a partir de los bloques de la carpeta ``fuente``:

* ``fuente/plantilla.html``  esqueleto del documento, con marcadores del tipo ``{{nombre.ext}}``.
* ``fuente/estilos.css``     todos los estilos.
* ``fuente/html/*.html``     trozos de HTML (barra superior, guía, ventana del vídeo, diapositivas).
* ``fuente/js/*.js``         el programa, dividido en bloques que se pegan en el orden de la plantilla.

Uso (desde cualquier carpeta):

    python3 herramientas/ensamblar.py

No necesita ninguna otra dependencia que Python 3.
"""
import re
import sys
from pathlib import Path

# Carpeta raíz del proyecto: la que contiene «fuente», «herramientas» y «pruebas»
RAIZ = Path(__file__).resolve().parent.parent
CARPETA_FUENTE = RAIZ / 'fuente'
ARCHIVO_SALIDA = RAIZ / 'index.html'

# Cada extensión de bloque vive en su propia subcarpeta de «fuente»
CARPETA_POR_EXTENSION = {'.css': CARPETA_FUENTE, '.html': CARPETA_FUENTE / 'html', '.js': CARPETA_FUENTE / 'js'}

# Expresión regular de un marcador de la plantilla, por ejemplo {{js_datos.js}}
PATRON_MARCADOR = re.compile(r'\{\{([\w.]+)\}\}')


def leer_bloque(nombre):
    """Devuelve el contenido del bloque ``nombre`` (por ejemplo ``js_datos.js``) buscándolo en su carpeta."""
    carpeta = CARPETA_POR_EXTENSION[Path(nombre).suffix]
    ruta = carpeta / nombre
    if not ruta.exists():
        sys.exit('Falta el bloque «' + nombre + '» (se buscaba en ' + str(ruta) + ').')
    return ruta.read_text(encoding='utf-8')


def ensamblar():
    """Sustituye cada marcador de la plantilla por su bloque y escribe ``index.html``."""
    plantilla = (CARPETA_FUENTE / 'plantilla.html').read_text(encoding='utf-8')

    # Se hace en una sola pasada para que el contenido de un bloque nunca se vuelva a interpretar como marcador
    documento = PATRON_MARCADOR.sub(lambda coincidencia: leer_bloque(coincidencia.group(1)), plantilla)

    # 'use strict' debe aparecer una sola vez (lo trae js_datos.js); si se repitiera, algún bloque está duplicado
    if documento.count("'use strict';") != 1:
        sys.exit("'use strict' aparece " + str(documento.count("'use strict';")) + " veces; debería aparecer una.")

    ARCHIVO_SALIDA.write_text(documento, encoding='utf-8')
    print('Ensamblado ' + str(ARCHIVO_SALIDA) + ' (' + str(documento.count('\n')) + ' líneas)')


if __name__ == '__main__':
    ensamblar()
