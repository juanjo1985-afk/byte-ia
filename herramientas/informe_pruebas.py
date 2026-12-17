# -*- coding: utf-8 -*-
"""Genera un informe HTML único con el estado de todas las pruebas.

Uso (desde la raíz del repositorio):

    python3 herramientas/informe_pruebas.py \\
        --salida pruebas/salida/informe-pruebas.html \\
        --junit "Unitarios Python=pruebas/salida/junit-python.xml" \\
        --junit "Unitarios JavaScript=pruebas/salida/junit-js.xml" \\
        --cobertura "Unitarios Python=pruebas/salida/cobertura-python.xml" \\
        --cobertura "Unitarios JavaScript=pruebas/unitarias/js/coverage/coverage-summary.json" \\
        --resumen-qa pruebas/salida/resumen-qa.json \\
        --resumen-markdown "$GITHUB_STEP_SUMMARY"

Entradas que sabe leer (solo biblioteca estándar, sin red):

- JUnit XML de pytest (``--junitxml``) y de Vitest (``--reporter=junit``):
  pasados, fallados, omitidos, duración y detalle de cada fallo.
- Cobertura de coverage.py en XML (``--cov-report=xml:...``) o en JSON
  (``--cov-report=json:...``) y de Vitest/Istanbul en
  ``coverage-summary.json`` (reporter ``json-summary``) o en
  ``coverage-final.json`` (reporter ``json``). El formato se deduce del
  contenido, no hace falta indicarlo.
- Resumen QA en JSON sencillo, para las suites que no producen JUnit
  (navegador, matriz 336, comprobadores...). Formato::

      {"suites": [{"nombre": "Navegador 42 misiones", "pasados": 1,
                   "fallados": 0, "omitidos": 0, "detalle": "texto libre"}]}

  También se acepta directamente la lista de suites sin envolver.
  ``detalle`` puede ser un texto o una lista de textos.

Salida: un solo HTML autocontenido (CSS incrustado, sin recursos
externos, sin JavaScript) que se puede abrir tal cual o subir como
artefacto de la integración continua. Con ``--resumen-markdown`` escribe
además una tabla Markdown breve (pensada para ``$GITHUB_STEP_SUMMARY``).

Si falta alguna entrada, esa suite se marca «No ejecutado» y se explica
por qué: nunca se inventan cifras. El programa devuelve siempre 0 si ha
podido escribir el informe, aunque haya pruebas falladas: quien decide
si la integración continua pasa o no son las propias suites, no el
informe (así puede generarse con ``if: always()``).
"""
import argparse
import html
import json
import sys
import xml.etree.ElementTree as elemento_xml
from datetime import datetime
from pathlib import Path

# Etiqueta visible y clase CSS de cada estado posible de una suite.
ESTADOS = {
    'ok': ('Correcto', 'correcto'),
    'fallo': ('Con fallos', 'fallo'),
    'no_ejecutado': ('No ejecutado', 'no-ejecutado'),
}


def escapar(valor):
    """Texto listo para incrustar en HTML (escapa <, >, & y comillas)."""
    return html.escape(str(valor), quote=True)


def porcentaje_texto(valor):
    """Porcentaje en formato español («98,5 %») o «—» si no consta."""
    if valor is None:
        return '—'
    return ('%.1f' % valor).replace('.', ',') + ' %'


def entero(valor, defecto=0):
    """Entero a partir de un atributo o dato JSON; ``defecto`` si no vale."""
    try:
        return int(float(valor))
    except (TypeError, ValueError):
        return defecto


def decimal(valor):
    """Decimal a partir de un atributo o dato JSON; None si no vale."""
    try:
        return float(valor)
    except (TypeError, ValueError):
        return None


def suite_vacia(nombre, nota=''):
    """Suite sin resultados: estado «no ejecutado» y nota explicativa."""
    return {
        'nombre': nombre,
        'estado': 'no_ejecutado',
        'pasados': 0,
        'fallados': 0,
        'omitidos': 0,
        'duracion': None,
        'fallos': [],
        'detalle': '',
        'nota': nota,
        'cobertura': None,
        'tipo': tipo_de_suite(nombre),
    }


TIPOS_SUITE = {
    'unitarios': 'Tests unitarios',
    'navegador': 'Comprobaciones en navegador (E2E)',
    'guardas': 'Guardas estáticas y de publicación',
    'elementos': 'Elementos auditados (no son tests)',
}


def tipo_de_suite(nombre, tipo_declarado=None):
    """Tipo de una suite para no mezclar unidades en un total (QA-05)."""
    if tipo_declarado in TIPOS_SUITE:
        return tipo_declarado
    minusculas = nombre.lower()
    if 'unitario' in minusculas:
        return 'unitarios'
    if 'navegador' in minusculas or 'matriz' in minusculas:
        return 'navegador'
    if 'elemento' in minusculas or 'auditad' in minusculas:
        return 'elementos'
    return 'guardas'


def estado_segun(pasados, fallados):
    """Estado de una suite a partir de sus pasados y fallados."""
    if fallados:
        return 'fallo'
    if pasados:
        return 'ok'
    return 'no_ejecutado'


def leer_junit(nombre, ruta):
    """Suite a partir de un JUnit XML (pytest o Vitest).

    Si el archivo no existe, no se puede leer o no contiene ninguna
    suite, devuelve la suite marcada «no ejecutado» con la nota del
    motivo, en vez de fallar: el informe debe salir siempre.
    """
    ruta = Path(ruta)
    if not ruta.is_file():
        return suite_vacia(
            nombre, 'No ejecutado: no se encontró el resultado JUnit en '
            + str(ruta) + '.')
    try:
        raiz = elemento_xml.parse(ruta).getroot()
    except elemento_xml.ParseError:
        return suite_vacia(
            nombre, 'No ejecutado: el resultado JUnit de ' + str(ruta)
            + ' no se pudo leer (XML no válido).')
    if raiz.tag == 'testsuite':
        conjuntos = [raiz]
    else:
        conjuntos = raiz.findall('testsuite')
    if not conjuntos:
        return suite_vacia(
            nombre, 'No ejecutado: el resultado JUnit de ' + str(ruta)
            + ' no contiene ninguna suite.')
    suite = suite_vacia(nombre)
    total = 0
    duracion = 0.0
    for conjunto in conjuntos:
        total += entero(conjunto.get('tests'))
        suite['fallados'] += (entero(conjunto.get('failures'))
                              + entero(conjunto.get('errors')))
        suite['omitidos'] += entero(conjunto.get('skipped'))
        duracion += decimal(conjunto.get('time')) or 0.0
        for caso in conjunto.findall('testcase'):
            for problema in list(caso):
                if problema.tag in ('failure', 'error'):
                    nombre_caso = caso.get('classname', '')
                    if nombre_caso:
                        nombre_caso += ' · '
                    nombre_caso += caso.get('name', '(sin nombre)')
                    suite['fallos'].append({
                        'nombre': nombre_caso,
                        'mensaje': problema.get('message', ''),
                        'detalle': (problema.text or '').strip(),
                    })
    suite['pasados'] = max(total - suite['fallados'] - suite['omitidos'], 0)
    suite['duracion'] = duracion
    suite['estado'] = estado_segun(suite['pasados'], suite['fallados'])
    if suite['estado'] == 'no_ejecutado':
        suite['nota'] = 'El resultado JUnit no contiene ninguna prueba.'
    return suite


def metrica(nombre, cubiertos, total):
    """Métrica de cobertura: nombre, cubiertos, total y porcentaje."""
    porcentaje = 100.0 * cubiertos / total if total else None
    return {'nombre': nombre, 'cubiertos': cubiertos, 'total': total,
            'porcentaje': porcentaje}


def cobertura_desde_xml(ruta):
    """Cobertura coverage.py en XML (formato Cobertura) o None."""
    try:
        raiz = elemento_xml.parse(ruta).getroot()
    except elemento_xml.ParseError:
        return None
    metricas = [
        metrica('Líneas', entero(raiz.get('lines-covered')),
                entero(raiz.get('lines-valid'))),
        metrica('Ramas', entero(raiz.get('branches-covered')),
                entero(raiz.get('branches-valid'))),
    ]
    archivos = []
    for clase in raiz.iter('class'):
        tasa_lineas = decimal(clase.get('line-rate'))
        tasa_ramas = decimal(clase.get('branch-rate'))
        archivos.append({
            'nombre': clase.get('filename', '(sin nombre)'),
            'porcentaje': (tasa_lineas * 100.0
                           if tasa_lineas is not None else None),
            'detalle': 'ramas ' + porcentaje_texto(
                tasa_ramas * 100.0 if tasa_ramas is not None else None),
        })
    return {'metricas': metricas, 'archivos': archivos}


def cobertura_python_json(datos):
    """Cobertura coverage.py en JSON (claves ``totals`` y ``files``)."""
    totales = datos.get('totals') or {}
    metricas = [
        metrica('Líneas', entero(totales.get('covered_lines')),
                entero(totales.get('num_statements'))),
        metrica('Ramas', entero(totales.get('covered_branches')),
                entero(totales.get('num_branches'))),
    ]
    archivos = []
    for nombre, resumen in sorted((datos.get('files') or {}).items()):
        detalle = resumen.get('summary') or {}
        archivos.append({
            'nombre': nombre,
            'porcentaje': decimal(detalle.get('percent_covered')),
            'detalle': 'líneas %d/%d · ramas %d/%d' % (
                entero(detalle.get('covered_lines')),
                entero(detalle.get('num_statements')),
                entero(detalle.get('covered_branches')),
                entero(detalle.get('num_branches'))),
        })
    return {'metricas': metricas, 'archivos': archivos}


def nombre_visible(ruta):
    """Ruta corta para el informe: desde ``fuente/js/`` si aparece.

    Istanbul guarda rutas absolutas (en la integración continua, las del
    servidor); en el informe basta la parte del repositorio.
    """
    marcador = 'fuente/js/'
    if marcador in ruta:
        return marcador + ruta.split(marcador, 1)[1]
    return ruta


# Métricas de Istanbul/Vitest con su etiqueta en castellano.
METRICAS_JS = (('lines', 'Líneas'), ('statements', 'Sentencias'),
               ('functions', 'Funciones'), ('branches', 'Ramas'))


def cobertura_js_resumen(datos):
    """Cobertura Vitest/Istanbul ``coverage-summary.json`` (json-summary)."""
    total = datos.get('total') or {}
    metricas = []
    for clave, etiqueta in METRICAS_JS:
        resumen = total.get(clave) or {}
        metricas.append(metrica(etiqueta, entero(resumen.get('covered')),
                                entero(resumen.get('total'))))
    archivos = []
    for nombre in sorted(datos):
        if nombre == 'total':
            continue
        resumen = datos[nombre] or {}
        lineas = resumen.get('lines') or {}
        ramas = resumen.get('branches') or {}
        archivos.append({
            'nombre': nombre_visible(nombre),
            'porcentaje': decimal(lineas.get('pct')),
            'detalle': 'líneas %d/%d · ramas %d/%d' % (
                entero(lineas.get('covered')), entero(lineas.get('total')),
                entero(ramas.get('covered')), entero(ramas.get('total'))),
        })
    return {'metricas': metricas, 'archivos': archivos}


def contar_mapa_js(mapa):
    """(cubiertos, total) de un mapa Istanbul: valores número o lista."""
    cubiertos = 0
    total = 0
    for valor in (mapa or {}).values():
        if isinstance(valor, list):
            total += len(valor)
            cubiertos += sum(1 for veces in valor if veces)
        else:
            total += 1
            cubiertos += 1 if valor else 0
    return cubiertos, total


def cobertura_js_final(datos):
    """Cobertura Vitest/Istanbul ``coverage-final.json`` (reporter json)."""
    sumas = {'s': [0, 0], 'f': [0, 0], 'b': [0, 0]}
    archivos = []
    for nombre in sorted(datos):
        resumen = datos[nombre] or {}
        por_archivo = {}
        for clave in ('s', 'f', 'b'):
            cubiertos, total = contar_mapa_js(resumen.get(clave))
            por_archivo[clave] = (cubiertos, total)
            sumas[clave][0] += cubiertos
            sumas[clave][1] += total
        cubiertas, totales_lineas = por_archivo['s']
        archivos.append({
            'nombre': nombre_visible(nombre),
            'porcentaje': (100.0 * cubiertas / totales_lineas
                           if totales_lineas else None),
            'detalle': 'sentencias %d/%d · funciones %d/%d · ramas %d/%d' % (
                por_archivo['s'][0], por_archivo['s'][1],
                por_archivo['f'][0], por_archivo['f'][1],
                por_archivo['b'][0], por_archivo['b'][1]),
        })
    metricas = [
        metrica('Sentencias', sumas['s'][0], sumas['s'][1]),
        metrica('Funciones', sumas['f'][0], sumas['f'][1]),
        metrica('Ramas', sumas['b'][0], sumas['b'][1]),
    ]
    return {'metricas': metricas, 'archivos': archivos}


def leer_cobertura(ruta):
    """Cobertura de un archivo, sea del formato que sea, o None.

    Deduce el formato: XML de coverage.py por la extensión, y en JSON
    por las claves (``totals`` coverage.py, ``total`` resumen Istanbul
    y, si no, el detalle por archivo de Istanbul). Si el archivo no
    existe o no se entiende, devuelve None y el informe lo dirá.
    """
    ruta = Path(ruta)
    if not ruta.is_file():
        return None
    if ruta.suffix == '.xml':
        return cobertura_desde_xml(ruta)
    try:
        datos = json.loads(ruta.read_text(encoding='utf-8'))
    except ValueError:
        return None
    if not isinstance(datos, dict) or not datos:
        return None
    if 'totals' in datos:
        return cobertura_python_json(datos)
    if 'total' in datos:
        return cobertura_js_resumen(datos)
    return cobertura_js_final(datos)


def leer_resumen_qa(ruta):
    """Suites del resumen QA en JSON (ver cabecera) como lista de suites."""
    if ruta is None:
        return []
    ruta = Path(ruta)
    if not ruta.is_file():
        return [suite_vacia(
            'Resumen QA', 'No ejecutado: no se encontró el resumen QA en '
            + str(ruta) + '.')]
    try:
        datos = json.loads(ruta.read_text(encoding='utf-8'))
    except ValueError:
        return [suite_vacia(
            'Resumen QA', 'No ejecutado: el resumen QA de ' + str(ruta)
            + ' no se pudo leer (JSON no válido).')]
    if isinstance(datos, dict):
        entradas = datos.get('suites') or []
    elif isinstance(datos, list):
        entradas = datos
    else:
        entradas = []
    suites = []
    for entrada in entradas:
        entrada = entrada or {}
        suite = suite_vacia(str(entrada.get('nombre') or 'Suite QA'))
        suite['tipo'] = tipo_de_suite(suite['nombre'], entrada.get('tipo'))
        suite['pasados'] = entero(entrada.get('pasados'))
        suite['fallados'] = entero(entrada.get('fallados'))
        suite['omitidos'] = entero(entrada.get('omitidos'))
        detalle = entrada.get('detalle') or ''
        if isinstance(detalle, list):
            detalle = '\n'.join(str(parte) for parte in detalle)
        suite['detalle'] = str(detalle)
        suite['estado'] = estado_segun(suite['pasados'], suite['fallados'])
        if suite['fallados'] and suite['detalle']:
            suite['fallos'].append({'nombre': suite['nombre'],
                                    'mensaje': suite['detalle'],
                                    'detalle': ''})
        suites.append(suite)
    return suites


def adjuntar_cobertura(suites, nombre, ruta):
    """Cuelga la cobertura de ``ruta`` en la suite ``nombre``.

    Si la suite aún no existe (cobertura sin JUnit), la crea marcada
    «no ejecutado». Si la cobertura no consta, lo deja anotado en la
    nota de la suite en vez de inventar un porcentaje.
    """
    destino = None
    for suite in suites:
        if suite['nombre'] == nombre:
            destino = suite
    if destino is None:
        destino = suite_vacia(nombre)
        suites.append(destino)
    cobertura = leer_cobertura(ruta)
    if cobertura is None:
        nota = ('Cobertura no disponible: no se encontró o no se entendió '
                + str(ruta) + '.')
        destino['nota'] = (destino['nota'] + ' ' + nota).strip()
    else:
        destino['cobertura'] = cobertura
    return destino


def totales_por_tipo(suites):
    """Totales separados por tipo de suite, sin total único mezclado (QA-05)."""
    por_tipo = {}
    for suite in suites:
        tipo = suite.get('tipo') or tipo_de_suite(suite['nombre'])
        por_tipo.setdefault(tipo, []).append(suite)
    return {tipo: totales(grupo) for tipo, grupo in por_tipo.items()}


def sin_duplicadas(suites):
    """Quita suites repetidas por nombre (la primera manda): una suite
    agregadora que repita a otra no duplica el conteo (QA-05)."""
    vistas = set()
    unicas = []
    for suite in suites:
        if suite['nombre'] in vistas:
            continue
        vistas.add(suite['nombre'])
        unicas.append(suite)
    return unicas


def totales(suites):
    """Totales del informe: pasados, fallados, omitidos y suites por estado."""
    resumen = {'pasados': 0, 'fallados': 0, 'omitidos': 0,
               'ok': 0, 'fallo': 0, 'no_ejecutado': 0}
    for suite in suites:
        resumen['pasados'] += suite['pasados']
        resumen['fallados'] += suite['fallados']
        resumen['omitidos'] += suite['omitidos']
        resumen[suite['estado']] += 1
    return resumen


ESTILO = """
body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 60rem;
       padding: 0 1rem; line-height: 1.45; color: #1a1a1a; }
h1 { font-size: 1.5rem; } h2 { font-size: 1.15rem; margin-top: 2rem; }
table { border-collapse: collapse; width: 100%; margin: 0.5rem 0 1rem; }
th, td { border: 1px solid #bbb; padding: 0.35rem 0.6rem; text-align: left; }
th { background: #eee; }
td.numero, th.numero { text-align: right; }
.etiqueta { border-radius: 0.6rem; padding: 0.1rem 0.6rem; font-weight: 600;
            white-space: nowrap; }
.correcto { background: #d7f0d7; } .fallo { background: #f6d2d2; }
.no-ejecutado { background: #e3e3e3; }
.tarjetas { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.tarjeta { border: 1px solid #bbb; border-radius: 0.5rem; padding: 0.6rem 1rem; }
.tarjeta .cifra { font-size: 1.6rem; font-weight: 700; display: block; }
pre { background: #f4f4f4; padding: 0.75rem; overflow-x: auto;
      white-space: pre-wrap; }
.nota { color: #555; } .fecha { color: #555; }
"""


def seccion_cobertura(cobertura):
    """HTML de la cobertura de una suite: métricas y detalle por archivo."""
    partes = ['<h3>Cobertura</h3>', '<table>',
              '<tr><th>Métrica</th><th class="numero">Cubiertos</th>'
              '<th class="numero">Total</th>'
              '<th class="numero">Porcentaje</th></tr>']
    for metrica_cobertura in cobertura['metricas']:
        partes.append(
            '<tr><td>%s</td><td class="numero">%d</td>'
            '<td class="numero">%d</td><td class="numero">%s</td></tr>' % (
                escapar(metrica_cobertura['nombre']),
                metrica_cobertura['cubiertos'], metrica_cobertura['total'],
                porcentaje_texto(metrica_cobertura['porcentaje'])))
    partes.append('</table>')
    if cobertura['archivos']:
        partes.append('<table><tr><th>Archivo</th>'
                      '<th class="numero">Cobertura</th><th>Detalle</th></tr>')
        for archivo in cobertura['archivos']:
            partes.append(
                '<tr><td>%s</td><td class="numero">%s</td><td>%s</td></tr>' % (
                    escapar(archivo['nombre']),
                    porcentaje_texto(archivo['porcentaje']),
                    escapar(archivo['detalle'])))
        partes.append('</table>')
    return partes


def seccion_suite(suite):
    """HTML de una suite: estado, cifras, cobertura y detalle de fallos."""
    etiqueta, clase = ESTADOS[suite['estado']]
    duracion = ('%.1f s' % suite['duracion']).replace('.', ',') \
        if suite['duracion'] is not None else '—'
    partes = [
        '<h2>%s <span class="etiqueta %s">%s</span></h2>' % (
            escapar(suite['nombre']), clase, etiqueta),
        '<table><tr><th>Pasados</th><th>Fallados</th><th>Omitidos</th>'
        '<th>Duración</th></tr>',
        '<tr><td>%d</td><td>%d</td><td>%d</td><td>%s</td></tr></table>' % (
            suite['pasados'], suite['fallados'], suite['omitidos'],
            duracion),
    ]
    if suite['detalle']:
        partes.append('<p>%s</p>' % escapar(suite['detalle']))
    if suite['nota']:
        partes.append('<p class="nota">%s</p>' % escapar(suite['nota']))
    if suite['cobertura'] is not None:
        partes += seccion_cobertura(suite['cobertura'])
    if suite['fallos']:
        partes.append('<h3>Detalle de fallos (%d)</h3>' % len(suite['fallos']))
        for fallo in suite['fallos']:
            partes.append('<details><summary>%s</summary>' % escapar(
                fallo['nombre']))
            if fallo['mensaje']:
                partes.append('<p>%s</p>' % escapar(fallo['mensaje']))
            if fallo['detalle']:
                partes.append('<pre>%s</pre>' % escapar(fallo['detalle']))
            partes.append('</details>')
    return partes


def generar_html(suites, titulo, fecha):
    """Informe HTML completo y autocontenido a partir de las suites."""
    resumen = totales(suites)
    tarjetas = []
    for tipo, grupo in totales_por_tipo(suites).items():
        tarjetas.append(
            '<div class="tarjeta"><span class="cifra">%d / %d</span>%s '
            '(pasados / total del tipo; fallados %d, omitidos %d)</div>' % (
                grupo['pasados'],
                grupo['pasados'] + grupo['fallados'] + grupo['omitidos'],
                escapar(TIPOS_SUITE.get(tipo, tipo)),
                grupo['fallados'], grupo['omitidos']))
    partes = [
        '<!DOCTYPE html>',
        '<html lang="es">',
        '<head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>%s</title>' % escapar(titulo),
        '<style>%s</style></head>' % ESTILO,
        '<body>',
        '<h1>%s</h1>' % escapar(titulo),
        '<p class="fecha">Generado el %s. Un solo archivo, sin recursos '
        'externos: se puede abrir tal cual.</p>' % escapar(fecha),
        '<p class="nota">Sin total único: los tests unitarios, las '
        'comprobaciones en navegador, las guardas estáticas y los elementos '
        'auditados se cuentan por separado (QA-05).</p>',
        '<div class="tarjetas">',
        ''.join(tarjetas),
        '<div class="tarjeta"><span class="cifra">%d / %d</span>'
        'suites correctas</div>' % (resumen['ok'], len(suites)),
        '</div>',
    ]
    if not suites:
        partes.append('<p class="nota">Sin datos: no se pasó ninguna suite '
                      '(ni JUnit, ni cobertura, ni resumen QA).</p>')
    for suite in suites:
        partes += seccion_suite(suite)
    partes += ['</body>', '</html>', '']
    return '\n'.join(partes)


def generar_resumen_markdown(suites, titulo):
    """Tabla Markdown breve del informe (para $GITHUB_STEP_SUMMARY)."""
    resumen = totales(suites)
    lineas = [
        '## ' + titulo,
        '',
        'Suites correctas: **%d / %d** (sin total único: cada tipo se '
        'cuenta por separado)' % (resumen['ok'], len(suites)),
        '',
        '| Suite | Tipo | Estado | Pasados | Fallados | Omitidos | Cobertura |',
        '|---|---|---|---:|---:|---:|---:|',
    ]
    for tipo, grupo in totales_por_tipo(suites).items():
        lineas.insert(3, '- %s: **%d** pasados, **%d** fallados, '
                      '**%d** omitidos' % (
                          TIPOS_SUITE.get(tipo, tipo), grupo['pasados'],
                          grupo['fallados'], grupo['omitidos']))
    for suite in suites:
        etiqueta, _clase = ESTADOS[suite['estado']]
        cobertura = suite['cobertura']
        if cobertura is not None and cobertura['metricas']:
            porcentaje = porcentaje_texto(
                cobertura['metricas'][0]['porcentaje'])
        else:
            porcentaje = '—'
        lineas.append('| %s | %s | %s | %d | %d | %d | %s |' % (
            suite['nombre'],
            TIPOS_SUITE.get(suite.get('tipo'), suite.get('tipo', '')),
            etiqueta, suite['pasados'], suite['fallados'],
            suite['omitidos'], porcentaje))
    lineas += ['', 'El informe completo (detalle de fallos y cobertura por '
               'archivo) va en el artefacto descargable de esta ejecución.',
               '']
    return '\n'.join(lineas)


def separar_nombre_ruta(texto):
    """«Nombre=ruta» → (nombre, ruta); sin «=», el nombre sale del archivo."""
    if '=' in texto:
        nombre, ruta = texto.split('=', 1)
        return nombre.strip(), ruta.strip()
    return Path(texto).stem, texto


def analizar_argumentos(argumentos):
    """Argumentos de línea de órdenes (ver cabecera del módulo)."""
    analizador = argparse.ArgumentParser(
        description='Genera el informe HTML de estado de las pruebas.')
    analizador.add_argument(
        '--salida', default='pruebas/salida/informe-pruebas.html',
        help='HTML a generar (por defecto %(default)s)')
    analizador.add_argument(
        '--junit', action='append', default=[], metavar='NOMBRE=RUTA',
        help='resultado JUnit XML de una suite; se puede repetir')
    analizador.add_argument(
        '--cobertura', action='append', default=[], metavar='NOMBRE=RUTA',
        help='cobertura (coverage.py XML/JSON o Vitest summary/final) de '
             'la suite NOMBRE; se puede repetir')
    analizador.add_argument(
        '--resumen-qa', default=None, metavar='RUTA',
        help='resumen QA en JSON sencillo (suites sin JUnit)')
    analizador.add_argument(
        '--resumen-markdown', default=None, metavar='RUTA',
        help='añade una tabla Markdown a esta ruta ($GITHUB_STEP_SUMMARY)')
    analizador.add_argument(
        '--titulo', default='Informe de pruebas — Byte IA Academy',
        help='título del informe')
    analizador.add_argument(
        '--fecha', default=None,
        help='fecha a mostrar (por defecto, la de ahora)')
    return analizador.parse_args(argumentos)


def principal(argumentos=None):
    """Genera el informe según los argumentos; devuelve 0 si lo escribió."""
    opciones = analizar_argumentos(argumentos)
    suites = []
    for texto in opciones.junit:
        nombre, ruta = separar_nombre_ruta(texto)
        suites.append(leer_junit(nombre, ruta))
    suites = sin_duplicadas(suites + leer_resumen_qa(opciones.resumen_qa))
    for texto in opciones.cobertura:
        nombre, ruta = separar_nombre_ruta(texto)
        adjuntar_cobertura(suites, nombre, ruta)
    fecha = opciones.fecha or datetime.now().strftime('%Y-%m-%d %H:%M')
    salida = Path(opciones.salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(generar_html(suites, opciones.titulo, fecha),
                      encoding='utf-8')
    if opciones.resumen_markdown:
        with open(opciones.resumen_markdown, 'a', encoding='utf-8') as fichero:
            fichero.write(generar_resumen_markdown(suites, opciones.titulo))
    resumen = totales(suites)
    detalle_tipos = '; '.join(
        '%s %d/%d' % (TIPOS_SUITE.get(tipo, tipo), grupo['pasados'],
                       grupo['pasados'] + grupo['fallados'] + grupo['omitidos'])
        for tipo, grupo in totales_por_tipo(suites).items())
    print('Informe de pruebas escrito en %s: %s; %d/%d suites correctas.' % (
        salida, detalle_tipos or 'sin suites', resumen['ok'], len(suites)))
    return 0


if __name__ == '__main__':
    sys.exit(principal())
