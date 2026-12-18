# -*- coding: utf-8 -*-
"""Ensamblador de Byte IA.

CARPETA CANÓNICA: el código se edita SOLO en ``fuente/``. Las tipografías están en ``tipografias/`` (ya no existe ``fuentes/``).

Genera las páginas de la raíz del proyecto a partir de los bloques de la carpeta ``fuente``:

* ``index.html``    la web de Byte IA (plantilla ``fuente/plantilla.html``).
* ``examen.html``   el examen del alumnado, sin respuestas (plantilla ``fuente/plantilla_examen.html``).
* ``materia-<id>.html`` una por cada materia de ``contenido/materias/<id>/``
  (manifiesto.json + datos.json, motor genérico ``js_materia_generica.js``):
  añadir una materia es solo añadir esa carpeta JSON, sin tocar ``fuente/js/``
  (UX-08). Límites del motor genérico: actividades «tarjetas» y «elecciones»,
  examen de opción múltiple y diploma; sin chat ni actividades a medida.
* ``docente/corregir.html`` la corrección del docente, con claves y rúbricas (plantilla ``fuente/plantilla_correccion.html``). **Es privada:** vive en ``docente/``, que no se sube a GitHub, y usa las claves de ``docente/claves/examen_claves.js``.

Cada plantilla es el esqueleto del documento con marcadores del tipo ``{{nombre.ext}}``, que se sustituyen por los bloques:

* ``fuente/*.css``          los estilos (``estilos.css`` para la web y ``examen_estilos.css`` para las páginas del examen).
* ``fuente/html/*.html``    trozos de HTML (barra superior, guía, ventana del vídeo, diapositivas).
* ``fuente/js/*.js``        el programa, dividido en bloques que se pegan en el orden de la plantilla.
* ``{{materias}}``          enlaces a las materias descubiertas (solo en index).
* ``{{contenido:ruta}}``    JSON de ``contenido/`` incrustado; ``{{texto:clave}}`` texto de interfaz.

Garantías: argumentos estrictos (argparse), marcador desconocido o con
espacios aborta con mensaje, ningún marcador residual queda en la salida,
orden canónico de bloques JS por plantilla y sin funciones duplicadas a
nivel de script (TEC-03/TEC-06), y todo-o-nada entre páginas: primero se
construyen todas en memoria y solo después se escribe cada una de forma
atómica (TEC-04).

Uso (desde cualquier carpeta):

    python3 herramientas/ensamblar.py             # las páginas públicas y, si existen las claves, la corrección privada
    python3 herramientas/ensamblar.py --publico   # solo las páginas públicas (no necesita la carpeta docente/)

No necesita ninguna otra dependencia que Python 3.
"""
import argparse
import html
import json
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
PLANTILLA_MATERIA = 'plantilla_materia.html'

# Cada extensión de bloque vive en su propia subcarpeta de «fuente»
CARPETA_POR_EXTENSION = {'.css': CARPETA_FUENTE, '.html': CARPETA_FUENTE / 'html', '.js': CARPETA_FUENTE / 'js'}

# Expresión regular de un marcador de la plantilla, por ejemplo {{js_datos.js}},
# {{contenido:es/datos}} (bloque JSON de contenido/) o {{texto:clave}} (texto de interfaz)
PATRON_MARCADOR = re.compile(r'\{\{([\w./:-]+)\}\}')
PATRON_MARCADOR_SUELTO = re.compile(r'\{\{.*?\}\}', re.S)

CARPETA_CONTENIDO = RAIZ / 'contenido'

# Catalán desactivado hasta su revisión humana (decisión de Juanjo, 18 dic 2026,
# auditoría fases 0-7 caso 1). El contenido y las pruebas CA se conservan;
# reactivar = poner True aquí y reensamblar (docs/CATALAN_DESACTIVADO.md).
CATALAN_ACTIVO = False

# Orden canónico de bloques JS por plantilla (TEC-06): las dependencias entre
# bloques son implícitas (ámbito global único), así que el orden de la
# plantilla debe ser este; cambiarlo exige cambiar también esta lista.
ORDEN_JS = {
    'plantilla.html': ['js_contenido.js', 'js_nucleo_modulo.js', 'js_cargador_modulo.js',
                       'js_datos.js', 'js_datos_examenes.js', 'js_frases.js', 'js_avatares.js',
                       'js_almacen.js', 'js_chispa.js', 'js_navegacion.js', 'js_editor_avatar.js',
                       'js_ui_comun.js', 'js_motores_juegos.js', 'js_motores.js',
                       'js_examenes_bloque.js', 'js_diploma.js', 'js_extras.js', 'js_chat.js',
                       'js_byte_cerebro.js', 'js_herramientas_logica.js',
                       'js_modulo_ai_herramientas.js', 'js_herramientas.js', 'js_mejoras.js',
                       'js_escuchar.js', 'js_imagenes_video.js', 'js_eventos.js',
                       'js_traducciones_ca.js', 'js_idioma.js'],
    'plantilla_examen.html': ['js_contenido.js', 'js_ui_comun.js', 'examen_preguntas.js',
                              'examen_logica.js', 'examen_alumno.js', 'js_traducciones_ca.js',
                              'js_idioma.js'],
    'plantilla_materia.html': ['js_materia_generica.js'],
}

TIPOS_ACTIVIDAD_MATERIA = {'tarjetas', 'elecciones'}

_textos_en_memoria = {}


def ruta_confinada(carpeta, nombre):
    """Ruta de ``nombre`` dentro de ``carpeta``, o aborto si intenta salir de ella.

    Sin esto, un marcador como ``{{../../docente/claves/examen_claves.js}}``
    leía las claves del examen en una página pública (hallazgo TEC-02)."""
    base = carpeta.resolve()
    ruta = (base / nombre).resolve()
    if not ruta.is_relative_to(base):
        sys.exit('El marcador «' + nombre + '» intenta salir de ' + str(base) +
                 ': los bloques solo pueden leerse dentro de su carpeta.')
    return ruta


def bloque_contenido(nombre):
    """Incrusta contenido/<nombre>.json como bloque application/json.

    El JSON es la fuente única del contenido; la página lo lleva dentro para
    funcionar también abierta como archivo local, sin peticiones de red."""
    ruta = ruta_confinada(CARPETA_CONTENIDO, nombre + '.json')
    if not ruta.exists():
        sys.exit('Falta el contenido «' + nombre + '» (se buscaba en ' + str(ruta) + ').')
    datos = json.loads(ruta.read_text(encoding='utf-8'))  # valida que es JSON
    texto = json.dumps(datos, ensure_ascii=False, separators=(',', ':'))
    texto = texto.replace('<', '\\u003c')  # que ningún texto pueda cerrar el bloque
    return '<script type="application/json" data-contenido="' + nombre + '">' + texto + '</script>'


def textos_interfaz():
    """Textos de interfaz en castellano desde contenido/es/textos.json (con caché)."""
    ruta = CARPETA_CONTENIDO / 'es' / 'textos.json'
    if ruta not in _textos_en_memoria:
        _textos_en_memoria[ruta] = json.loads(ruta.read_text(encoding='utf-8'))
    return _textos_en_memoria[ruta]


def texto_interfaz(clave):
    """Texto de interfaz en castellano desde contenido/es/textos.json."""
    textos = textos_interfaz()
    if clave not in textos:
        sys.exit('Falta el texto «' + clave + '» en contenido/es/textos.json.')
    return html.escape(textos[clave], quote=True)


def descubrir_materias():
    """Materias de contenido/materias/<id>/ con manifiesto y datos válidos.

    Devuelve [{id, manifiesto, datos}] ordenadas por id. Un manifiesto roto
    aborta con mensaje: una materia a medias no se publica en silencio."""
    carpeta = CARPETA_CONTENIDO / 'materias'
    if not carpeta.is_dir():
        return []
    materias = []
    for subcarpeta in sorted(carpeta.iterdir()):
        if not subcarpeta.is_dir():
            continue
        ruta_manifiesto = subcarpeta / 'manifiesto.json'
        if not ruta_manifiesto.exists():
            sys.exit('La materia «' + subcarpeta.name + '» no tiene manifiesto.json.')
        manifiesto = json.loads(ruta_manifiesto.read_text(encoding='utf-8'))
        identificador = manifiesto.get('id')
        if identificador != subcarpeta.name or not re.fullmatch(r'[a-z0-9-]+', identificador or ''):
            sys.exit('El manifiesto de «' + subcarpeta.name + '» debe declarar id igual al nombre de la carpeta (minúsculas, números y guiones).')
        for campo in ('nombre', 'claveAlmacen'):
            if not manifiesto.get(campo):
                sys.exit('El manifiesto de la materia «' + identificador + '» no declara «' + campo + '».')
        ruta_datos = ruta_confinada(subcarpeta, manifiesto.get('archivoDatos', 'datos.json'))
        if not ruta_datos.exists():
            sys.exit('Faltan los datos de la materia «' + identificador + '» (' + str(ruta_datos) + ').')
        datos = json.loads(ruta_datos.read_text(encoding='utf-8'))
        misiones = datos.get('misiones') or []
        if not misiones:
            sys.exit('La materia «' + identificador + '» no tiene misiones en su datos.json.')
        for mision in misiones:
            tipo = (mision.get('actividad') or {}).get('tipo')
            if tipo not in TIPOS_ACTIVIDAD_MATERIA:
                sys.exit('La misión ' + str(mision.get('numero')) + ' de «' + identificador +
                         '» usa el tipo de actividad «' + str(tipo) + '», que el motor genérico no conoce (tarjetas, elecciones).')
        materias.append({'id': identificador, 'manifiesto': manifiesto, 'datos': datos})
    return materias


def enlaces_materias():
    """Enlaces HTML a las páginas de materia, para el mapa de index.html.

    Caso 26: el nombre va en los dos idiomas (data-nombre-es/ca) y
    js_idioma.js pone el del idioma activo; así una materia nueva no
    depende de que su nombre esté en el diccionario catalán. El texto
    inicial es el castellano y data-no-traducir evita que el diccionario
    lo toque por su cuenta."""
    enlaces = []
    for materia in descubrir_materias():
        nombre = materia['manifiesto']['nombre']
        if isinstance(nombre, dict):
            texto_es = nombre.get('es', materia['id'])
            texto_ca = nombre.get('ca', texto_es)
        else:
            texto_es = texto_ca = str(nombre)
        enlaces.append(
            '<a class="boton boton-claro" href="materia-' + materia['id'] + '.html"'
            ' data-no-traducir'
            ' data-nombre-es="' + html.escape(texto_es, quote=True) + '"'
            ' data-nombre-ca="' + html.escape(texto_ca, quote=True) + '">' +
            html.escape(texto_es) + '</a>')
    return ''.join(enlaces)


def leer_bloque(nombre, docente=False):
    """Devuelve el contenido del bloque ``nombre`` (por ejemplo ``js_datos.js``) buscándolo en su carpeta.

    Las claves del examen solo se pueden leer al construir la página docente (``docente=True``)."""
    if Path(nombre).name == 'examen_claves.js':
        if not docente:
            sys.exit('Una página pública pide «examen_claves.js»: las claves del examen solo pueden ir en docente/corregir.html.')
        if not ARCHIVO_CLAVES.exists():
            sys.exit('Falta ' + str(ARCHIVO_CLAVES) + ' (las claves del examen, que no se suben a GitHub).')
        return ARCHIVO_CLAVES.read_text(encoding='utf-8')
    if nombre == 'materias':
        return enlaces_materias()
    if nombre.startswith('contenido:'):
        return bloque_contenido(nombre.split(':', 1)[1])
    if nombre.startswith('texto:'):
        return texto_interfaz(nombre.split(':', 1)[1])
    carpeta = CARPETA_POR_EXTENSION.get(Path(nombre).suffix)
    if carpeta is None:
        sys.exit('El bloque «' + nombre + '» tiene una extensión no admitida; '
                 'solo se ensamblan bloques .css, .html y .js.')
    ruta = ruta_confinada(carpeta, nombre)
    if not ruta.exists():
        sys.exit('Falta el bloque «' + nombre + '» (se buscaba en ' + str(ruta) + ').')
    contenido = ruta.read_text(encoding='utf-8')
    if ruta.suffix == '.html':
        # Los trozos HTML llevan marcadores {{texto:clave}} del contenido JSON
        contenido = sustituir_marcadores(contenido, docente)
    return contenido


def sustituir_marcadores(texto, docente=False):
    """Sustituye los marcadores de un texto; uno con espacios o desconocido aborta."""
    for suelto in PATRON_MARCADOR_SUELTO.findall(texto):
        if not PATRON_MARCADOR.fullmatch(suelto):
            sys.exit('Marcador mal escrito: ' + suelto + ' (sin espacios: {{nombre.ext}}).')
    return PATRON_MARCADOR.sub(lambda coincidencia: leer_bloque(coincidencia.group(1), docente), texto)


def comprobar_orden_y_duplicados(nombre_plantilla, plantilla):
    """Orden canónico de bloques JS y sin funciones duplicadas (TEC-03/TEC-06)."""
    bloques_js = [nombre for nombre in PATRON_MARCADOR.findall(plantilla) if nombre.endswith('.js')]
    canonico = ORDEN_JS.get(nombre_plantilla)
    if canonico:
        presentes = [nombre for nombre in canonico if nombre in bloques_js]
        if len(presentes) >= 2 and bloques_js != presentes:
            sys.exit('El orden de bloques JS de ' + nombre_plantilla + ' no es el canónico de '
                     'herramientas/ensamblar.py (ORDEN_JS): ' + ', '.join(bloques_js) + '.')
    vistos = {}
    for bloque in bloques_js:
        if Path(bloque).name == 'examen_claves.js':
            continue
        codigo = leer_bloque(bloque, docente=True)
        for funcion in re.findall(r'^(?: {4})?function\s+([A-Za-z_$][\w$]*)\s*\(', codigo, re.M):
            if funcion in vistos:
                sys.exit('Función duplicada a nivel de script: «' + funcion + '» está en ' +
                         vistos[funcion] + ' y en ' + bloque + ' (la última ganaría en silencio).')
            vistos[funcion] = bloque


def construir_pagina(nombre_plantilla, nombre_salida, docente=False, reemplazos=None):
    """Construye el documento de una plantilla en memoria, sin escribir nada."""
    plantilla = ruta_confinada(CARPETA_FUENTE, nombre_plantilla).read_text(encoding='utf-8')
    for clave, valor in (reemplazos or {}).items():
        plantilla = plantilla.replace(clave, valor)
    comprobar_orden_y_duplicados(nombre_plantilla, plantilla)

    # Se hace en una sola pasada para que el contenido de un bloque nunca se vuelva a interpretar como marcador
    documento = sustituir_marcadores(plantilla, docente)
    documento = documento.replace('/*__CATALAN_ACTIVO__*/true',
                                  '/*catalan-activo*/' + ('true' if CATALAN_ACTIVO else 'false'))

    if PATRON_MARCADOR_SUELTO.search(documento):
        sys.exit('Queda un marcador sin sustituir en ' + nombre_salida + ': no se genera.')
    # Una página pública jamás puede llevar las claves del examen
    if not docente and 'CLAVES_DEL_EXAMEN' in documento:
        sys.exit('La página pública ' + nombre_salida + ' contiene las claves del examen: no se genera.')
    # 'use strict' debe aparecer una sola vez; si se repitiera, algún bloque está duplicado
    if documento.count("'use strict';") != 1:
        sys.exit("'use strict' aparece " + str(documento.count("'use strict';")) + " veces en " +
                 nombre_salida + "; debería aparecer una.")
    return documento


def escribir_pagina(nombre_salida, documento):
    """Escribe una página de forma atómica (temporal hermano + sustitución)."""
    salida = ruta_confinada(RAIZ, nombre_salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    temporal = salida.with_name(salida.name + '.tmp')
    temporal.write_text(documento, encoding='utf-8')
    temporal.replace(salida)
    print('Ensamblado ' + str(salida) + ' (' + str(documento.count('\n')) + ' líneas)')


def ensamblar_pagina(nombre_plantilla, nombre_salida, docente=False, reemplazos=None):
    """Sustituye cada marcador de una plantilla por su bloque y escribe la página de salida en la raíz del proyecto."""
    escribir_pagina(nombre_salida, construir_pagina(nombre_plantilla, nombre_salida, docente, reemplazos))


def paginas_publicas():
    """Páginas públicas: index, examen y una por materia descubierta."""
    paginas = [(plantilla, salida, None) for plantilla, salida in PAGINAS_PUBLICAS]
    for materia in descubrir_materias():
        paginas.append((PLANTILLA_MATERIA, 'materia-' + materia['id'] + '.html',
                        {'__ID__': materia['id']}))
    return paginas


def escribir_diccionario_ca():
    """Escribe traducciones-ca.js junto a las páginas (TEC-V3-07).

    El diccionario catalán ya no viaja incrustado en cada página: solo se
    descarga/interpreta cuando el idioma activo es catalán (la plantilla
    lo carga condicionalmente, sin document.write, caso 16). En castellano index.html/examen.html no
    pagan su peso. Funciona en local (archivo hermano) y con la CSP
    script-src 'self'. La fuente sigue siendo contenido/ca/traducciones.json.
    """
    ruta = ruta_confinada(CARPETA_CONTENIDO, 'ca/traducciones.json')
    datos = json.loads(ruta.read_text(encoding='utf-8'))
    texto = json.dumps(datos, ensure_ascii=False, separators=(',', ':'))
    texto = texto.replace('<', '\\u003c')
    escribir_pagina('traducciones-ca.js',
                    'window.BYTE_IA_CA_DATOS = ' + texto + ';\n')


def ensamblar(solo_publico=False):
    """Genera las páginas públicas y, si existen las claves, la corrección privada del docente.

    Todo-o-nada: todas las páginas se construyen en memoria antes de escribir
    ninguna, para no dejar un par inconsistente si una falla (TEC-04)."""
    construidas = [(salida, construir_pagina(plantilla, salida, reemplazos=reemplazos))
                   for plantilla, salida, reemplazos in paginas_publicas()]
    if not solo_publico and ARCHIVO_CLAVES.exists():
        construidas.append((PAGINA_DOCENTE[1],
                            construir_pagina(PAGINA_DOCENTE[0], PAGINA_DOCENTE[1], docente=True)))
    for salida, documento in construidas:
        escribir_pagina(salida, documento)
    escribir_diccionario_ca()
    if (RAIZ / 'corregir.html').exists():
        print('ATENCIÓN: hay un corregir.html en la raíz, de una versión anterior. Bórralo: la corrección es ahora docente/corregir.html y no se publica.')
    if not solo_publico and not ARCHIVO_CLAVES.exists():
        print('Aviso: no está ' + str(ARCHIVO_CLAVES.relative_to(RAIZ)) + '; no se genera docente/corregir.html (las páginas públicas sí).')


def principal(argumentos=None):
    """Punto de entrada con argumentos estrictos: solo --publico."""
    analizador = argparse.ArgumentParser(description='Ensambla las páginas de Byte IA desde fuente/ y contenido/.')
    analizador.add_argument('--publico', action='store_true',
                            help='solo las páginas públicas (sin la corrección docente)')
    opciones = analizador.parse_args(argumentos)
    ensamblar(solo_publico=opciones.publico)
    return 0


if __name__ == '__main__':
    principal()
