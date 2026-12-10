# -*- coding: utf-8 -*-
"""Ensamblador de Byte IA.

CARPETA CANÓNICA: el código se edita SOLO en ``fuente/``. Las tipografías están en ``tipografias/`` (ya no existe ``fuentes/``).

Genera las tres páginas de la raíz del proyecto a partir de los bloques de la carpeta ``fuente``:

* ``index.html``    la web de Byte IA (plantilla ``fuente/plantilla.html``).
* ``examen.html``   el examen del alumnado, sin respuestas (plantilla ``fuente/plantilla_examen.html``).
* ``docente/corregir.html`` la corrección del docente, con claves y rúbricas (plantilla ``fuente/plantilla_correccion.html``). **Es privada:** vive en ``docente/``, que no se sube a GitHub, y usa las claves de ``docente/claves/examen_claves.js``.

Cada plantilla es el esqueleto del documento con marcadores del tipo ``{{nombre.ext}}``, que se sustituyen por los bloques:

* ``fuente/*.css``          los estilos (``estilos.css`` para la web y ``examen_estilos.css`` para las páginas del examen).
* ``fuente/html/*.html``    trozos de HTML (barra superior, guía, ventana del vídeo, diapositivas).
* ``fuente/js/*.js``        el programa, dividido en bloques que se pegan en el orden de la plantilla.

Uso (desde cualquier carpeta):

    python3 herramientas/ensamblar.py             # las páginas públicas y, si existen las claves, la corrección privada
    python3 herramientas/ensamblar.py --publico   # solo las páginas públicas (no necesita la carpeta docente/)

No necesita ninguna otra dependencia que Python 3.
"""
import re
import sys
from pathlib import Path

# Carpeta raíz del proyecto: la que contiene «fuente», «herramientas» y «pruebas»
RAIZ = Path(__file__).resolve().parent.parent
CARPETA_FUENTE = RAIZ / 'fuente'
CARPETA_DOCENTE = RAIZ / 'docente'
ARCHIVO_CLAVES = CARPETA_DOCENTE / 'claves' / 'examen_claves.js'   # las respuestas del examen: NUNCA dentro de «fuente» ni en una página pública

# Páginas que se generan: (plantilla de «fuente», archivo de salida en la raíz)
PAGINAS_PUBLICAS = [('plantilla.html', 'index.html'), ('plantilla_examen.html', 'examen.html')]
PAGINA_DOCENTE = ('plantilla_correccion.html', 'docente/corregir.html')

# Cada extensión de bloque vive en su propia subcarpeta de «fuente»
CARPETA_POR_EXTENSION = {'.css': CARPETA_FUENTE, '.html': CARPETA_FUENTE / 'html', '.js': CARPETA_FUENTE / 'js'}

# Expresión regular de un marcador de la plantilla, por ejemplo {{js_datos.js}}
PATRON_MARCADOR = re.compile(r'\{\{([\w.]+)\}\}')


def leer_bloque(nombre, docente=False):
    """Devuelve el contenido del bloque ``nombre`` (por ejemplo ``js_datos.js``) buscándolo en su carpeta.

    Las claves del examen solo se pueden leer al construir la página docente (``docente=True``)."""
    if nombre == 'examen_claves.js':
        if not docente:
            sys.exit('Una página pública pide «examen_claves.js»: las claves del examen solo pueden ir en docente/corregir.html.')
        if not ARCHIVO_CLAVES.exists():
            sys.exit('Falta ' + str(ARCHIVO_CLAVES) + ' (las claves del examen, que no se suben a GitHub).')
        return ARCHIVO_CLAVES.read_text(encoding='utf-8')
    carpeta = CARPETA_POR_EXTENSION[Path(nombre).suffix]
    ruta = carpeta / nombre
    if not ruta.exists():
        sys.exit('Falta el bloque «' + nombre + '» (se buscaba en ' + str(ruta) + ').')
    return ruta.read_text(encoding='utf-8')


def ensamblar_pagina(nombre_plantilla, nombre_salida, docente=False):
    """Sustituye cada marcador de una plantilla por su bloque y escribe la página de salida en la raíz del proyecto."""
    plantilla = (CARPETA_FUENTE / nombre_plantilla).read_text(encoding='utf-8')

    # Se hace en una sola pasada para que el contenido de un bloque nunca se vuelva a interpretar como marcador
    documento = PATRON_MARCADOR.sub(lambda coincidencia: leer_bloque(coincidencia.group(1), docente), plantilla)

    # Una página pública jamás puede llevar las claves del examen
    if not docente and 'CLAVES_DEL_EXAMEN' in documento:
        sys.exit('La página pública ' + nombre_salida + ' contiene las claves del examen: no se genera.')

    # 'use strict' debe aparecer una sola vez (lo trae js_datos.js); si se repitiera, algún bloque está duplicado
    if documento.count("'use strict';") != 1:
        sys.exit("'use strict' aparece " + str(documento.count("'use strict';")) + " veces; debería aparecer una.")

    salida = RAIZ / nombre_salida
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(documento, encoding='utf-8')
    print('Ensamblado ' + str(salida) + ' (' + str(documento.count('\n')) + ' líneas)')


def ensamblar(solo_publico=False):
    """Genera las páginas públicas y, si existen las claves, la corrección privada del docente."""
    for nombre_plantilla, nombre_salida in PAGINAS_PUBLICAS:
        ensamblar_pagina(nombre_plantilla, nombre_salida)
    if (RAIZ / 'corregir.html').exists():
        print('ATENCIÓN: hay un corregir.html en la raíz, de una versión anterior. Bórralo: la corrección es ahora docente/corregir.html y no se publica.')
    if solo_publico:
        return
    if ARCHIVO_CLAVES.exists():
        ensamblar_pagina(*PAGINA_DOCENTE, docente=True)
    else:
        print('Aviso: no está ' + str(ARCHIVO_CLAVES.relative_to(RAIZ)) + '; no se genera docente/corregir.html (las páginas públicas sí).')


if __name__ == '__main__':
    ensamblar(solo_publico='--publico' in sys.argv)
