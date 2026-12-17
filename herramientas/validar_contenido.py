# -*- coding: utf-8 -*-
"""Valida el contenido JSON de Byte IA (carpeta ``contenido/``).

La migración a JSON como fuente única deja el contenido en:

* ``contenido/manifiesto.json``         índice de archivos de contenido
* ``contenido/es/*.json``               datos en castellano: cada archivo es un
                                        objeto cuyas claves son los nombres de
                                        los globales JS actuales (p. ej.
                                        ``listaMisiones`` en ``datos.json``)
* ``contenido/ca/traducciones.json``    diccionario texto es -> texto ca
* ``contenido/esquemas/*.schema.json``  JSON Schemas (draft 2020-12)

Qué comprueba:

1. Que existen el manifiesto y los archivos esperados. Si falta algo lo dice
   claramente (``FALTA`` / resumen ``INCOMPLETO``) y sale con código != 0:
   nunca da un PASS ficticio sobre una migración a medias. Con
   ``--permitir-faltantes`` los ausentes bajan a aviso (útil mientras se
   migra), pero el resumen sigue diciendo INCOMPLETO.
2. Que cada JSON es JSON válido, sin claves duplicadas, y cumple su esquema
   de ``contenido/esquemas/``. Usa la librería ``jsonschema`` si está
   instalada; si no, un validador interno mínimo que cubre el subconjunto de
   JSON Schema que usan estos esquemas, y lo anuncia en la salida.
3. Que el manifiesto no apunta a archivos inexistentes ni fuera de
   ``contenido/``, y avisa de los esperados que no lista.
4. Cuánto cubren las traducciones ca los textos es de ``es/textos.json``
   cuando ambos existen (cada texto cuenta como cubierto si su clave o su
   valor en castellano está en el diccionario). Por defecto la falta de
   cobertura se clasifica: los fragmentos HTML/SVG/código que no van al
   diccionario ca quedan como aviso acotado a ese markup, pero un texto
   visible completo sin traducción es fallo siempre (se vería en castellano
   en la web en catalán). Con ``--estricto-traducciones`` también los
   fragmentos clasificados son fallo.
5. Que no hay claves docentes/prohibidas en ``contenido/`` (fuera de
   ``esquemas/``, que las nombra para prohibirlas): ni el global
   ``CLAVES_DEL_EXAMEN``/``examen_claves`` en ningún archivo, ni campos de
   respuesta correcta/rúbrica (``correcta``, ``criterios``, ``modelo``...)
   dentro de ``es/examen.json``, ni ``correcta`` en
   ``es/examenes-bloque.json`` (el banco público lleva solo la huella de
   comprobación, ver el punto 7). Ojo: ``correcta`` sí es legítimo en las
   actividades de ``datos.json`` y similares, por eso no se prohíbe en
   general.
6. Coherencia mínima del examen: números de pregunta únicos, bloques
   referenciados existentes y suma de puntos igual a ``DATOS_DEL_EXAMEN``.
7. Banco de exámenes de bloque sin clave en claro: cada pregunta lleva
   ``huella`` (16 hexadecimales, la de ``huella_respuesta_correcta``),
   exactamente una opción coincide con ella y la posición de la correcta
   no sigue un patrón fijo (ninguna posición concentra más del 40 %).
   Límite honesto: es ofuscación, no un secreto; en un sitio estático
   quien inspeccione el código puede probar las opciones contra la
   huella. Lo que se evita es leer la respuesta de un vistazo o que sea
   siempre la primera opción.

Uso (desde cualquier carpeta):

    python3 herramientas/validar_contenido.py
    python3 herramientas/validar_contenido.py --contenido otra/carpeta
    python3 herramientas/validar_contenido.py --permitir-faltantes

Sale con 0 solo si todo lo comprobado pasa; con 1 si hay fallos o falta
contenido; con 2 si los argumentos no son válidos.
"""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

# Archivos esperados, relativos a contenido/, y esquema de cada uno.
ESPERADOS = {
    'manifiesto.json': 'manifiesto.schema.json',
    'es/datos.json': 'datos-globales.schema.json',
    'es/examenes-bloque.json': 'datos-globales.schema.json',
    'es/examen.json': 'examen.schema.json',
    'es/frases.json': 'datos-globales.schema.json',
    'es/chat.json': 'datos-globales.schema.json',
    'es/herramientas.json': 'datos-globales.schema.json',
    'es/modulo-ai-herramientas.json': 'datos-globales.schema.json',
    'es/imagenes-video.json': 'datos-globales.schema.json',
    'es/motores.json': 'datos-globales.schema.json',
    'es/textos.json': 'textos.schema.json',
    'ca/traducciones.json': 'traducciones-ca.schema.json',
}
ESQUEMAS_ESPERADOS = sorted(set(ESPERADOS.values()))

# Globales/claves docentes prohibidos en cualquier JSON de contenido.
CLAVES_PROHIBIDAS_GLOBALES = {
    'CLAVES_DEL_EXAMEN', 'clavesDelExamen', 'examen_claves',
    'RESPUESTAS_DEL_EXAMEN', 'respuestasDelExamen',
}
# Campos de clave/rúbrica prohibidos dentro de es/examen.json (los que usa
# la página del docente: correcta, criterios y modelo).
CLAVES_PROHIBIDAS_EXAMEN = {
    'correcta', 'correctas', 'respuestaCorrecta', 'respuestasCorrectas',
    'respuesta_correcta', 'respuestas_correctas', 'solucion', 'solución',
    'criterio', 'criterios', 'modelo', 'rubrica', 'rúbrica', 'clave',
    'claves',
}
# Campos de clave en claro prohibidos dentro de es/examenes-bloque.json:
# el banco se incrusta en index.html y solo puede llevar la huella.
CLAVES_PROHIBIDAS_BLOQUE = {'correcta', 'correctas', 'respuestaCorrecta',
                           'respuesta_correcta', 'solucion', 'solución'}
# Menciones literales prohibidas en el texto crudo de cualquier JSON de
# contenido (mismo criterio que herramientas/ensamblar.py con las páginas
# públicas: si aparece, no se publica).
MENCIONES_PROHIBIDAS = ('CLAVES_DEL_EXAMEN', 'examen_claves')


def normalizar_texto(texto):
    """Espacios colapsados y sin extremos, como normaliza el traductor ca en el navegador."""
    return re.sub(r'\s+', ' ', texto).strip()


def clasificar_sin_traduccion(valor):
    """Clasifica un texto de textos.json sin entrada ca: 'markup-codigo',
    'codigo', 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1' o 'texto' (visible completo, debe traducirse)."""
    if re.search(r'[<>=]|\{|\}|;|\(|\)|\[|\]|#|/|\\', valor) or 'sans-serif' in valor or re.match(r'[A-Za-z]+\.[a-z]+:', valor):
        return 'markup-codigo'
    if not re.search(r'[A-Za-zÁÉÍÓÚÑáéíóúñ]{3,}', valor):
        return 'codigo'
    if re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)+( [a-z0-9]+(-[a-z0-9]+)*)*', valor.strip()):
        return 'codigo'
    if valor != valor.strip() or valor.strip()[0].islower() or valor.strip()[0] in '.,;:' or valor.strip()[0].isdigit():
        return 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'
    return 'texto'


class Informe:
    """Acumula fallos y avisos y los imprime según ocurren."""

    def __init__(self):
        """Empieza sin fallos, avisos ni faltantes registrados."""
        self.fallos = []
        self.avisos = []
        self.faltantes = []

    def correcto(self, mensaje):
        """Imprime un resultado correcto (no se acumula)."""
        print('  OK    ' + mensaje)

    def fallo(self, mensaje):
        """Registra e imprime un fallo."""
        self.fallos.append(mensaje)
        print('  FALLO ' + mensaje)

    def aviso(self, mensaje):
        """Registra e imprime un aviso (no invalida el resultado)."""
        self.avisos.append(mensaje)
        print('  AVISO ' + mensaje)

    def falta(self, mensaje, permitir=False):
        """Registra algo ausente; con permitir=True baja a aviso, pero sigue contando como faltante."""
        self.faltantes.append(mensaje)
        if permitir:
            self.avisos.append(mensaje)
            print('  FALTA ' + mensaje + ' (permitido por --permitir-faltantes)')
        else:
            self.fallos.append(mensaje)
            print('  FALTA ' + mensaje)


def leer_json(ruta, informe, etiqueta):
    """Lee un JSON detectando claves duplicadas. Devuelve (datos, texto_crudo)
    o (None, texto_crudo|None) registrando el fallo."""
    try:
        texto = ruta.read_text(encoding='utf-8-sig')
    except (OSError, UnicodeDecodeError) as error:
        informe.fallo('%s: no se puede leer (%s)' % (etiqueta, error))
        return None, None
    duplicadas = []

    def sin_duplicadas(pares):
        """Construye el objeto JSON anotando las claves repetidas en vez de pisarlas en silencio."""
        objeto = {}
        for clave, valor in pares:
            if clave in objeto:
                duplicadas.append(clave)
            objeto[clave] = valor
        return objeto

    try:
        datos = json.loads(texto, object_pairs_hook=sin_duplicadas)
    except json.JSONDecodeError as error:
        informe.fallo('%s: JSON no válido (%s)' % (etiqueta, error))
        return None, texto
    if duplicadas:
        informe.fallo('%s: claves duplicadas: %s' % (
            etiqueta, ', '.join(sorted(set(duplicadas))[:10])))
    return datos, texto


# ---------------------------------------------------------------------------
# Validación contra JSON Schema: jsonschema si está; si no, validador mínimo
# ---------------------------------------------------------------------------

def _tipo_correcto(valor, tipo):
    """True si el valor es del tipo JSON Schema indicado (bool no cuenta como integer/number)."""
    if tipo == 'object':
        return isinstance(valor, dict)
    if tipo == 'array':
        return isinstance(valor, list)
    if tipo == 'string':
        return isinstance(valor, str)
    if tipo == 'integer':
        return isinstance(valor, int) and not isinstance(valor, bool)
    if tipo == 'number':
        return isinstance(valor, (int, float)) and not isinstance(valor, bool)
    if tipo == 'boolean':
        return isinstance(valor, bool)
    if tipo == 'null':
        return valor is None
    return True


def _validar_minimo(valor, esquema, raiz_esquema, ruta, errores):
    """Subconjunto de draft 2020-12 que usan los esquemas de contenido/:
    $ref local (#/$defs/...), type, const, enum, pattern, minLength,
    maxLength, minimum, maximum, exclusiveMinimum, exclusiveMaximum,
    minItems, maxItems, uniqueItems, items, required,
    properties, propertyNames, additionalProperties, min/maxProperties,
    allOf, anyOf, oneOf, not y esquemas booleanos."""
    if esquema is True:
        return
    if esquema is False:
        errores.append('%s: valor no permitido' % ruta)
        return
    if not isinstance(esquema, dict):
        return
    if '$ref' in esquema:
        destino = raiz_esquema
        for parte in esquema['$ref'].lstrip('#/').split('/'):
            destino = destino.get(parte.replace('~1', '/').replace('~0', '~'), {})
        _validar_minimo(valor, destino, raiz_esquema, ruta, errores)
    if 'const' in esquema and valor != esquema['const']:
        errores.append('%s: debe ser %r' % (ruta, esquema['const']))
    if 'enum' in esquema and valor not in esquema['enum']:
        errores.append('%s: %r no está entre %r' % (ruta, valor, esquema['enum']))
    if 'not' in esquema:
        errores_sub = []
        _validar_minimo(valor, esquema['not'], raiz_esquema, ruta, errores_sub)
        if not errores_sub:
            errores.append('%s: cumple un esquema prohibido (not)' % ruta)
    for clave in ('allOf',):
        for sub_esquema in esquema.get(clave, []):
            _validar_minimo(valor, sub_esquema, raiz_esquema, ruta, errores)
    if 'anyOf' in esquema:
        if not any(_sin_errores(valor, sub_esquema, raiz_esquema, ruta) for sub_esquema in esquema['anyOf']):
            errores.append('%s: no cumple ninguna alternativa (anyOf)' % ruta)
    if 'oneOf' in esquema:
        cumplen = sum(1 for sub_esquema in esquema['oneOf']
                      if _sin_errores(valor, sub_esquema, raiz_esquema, ruta))
        if cumplen != 1:
            errores.append('%s: cumple %d alternativas y debe cumplir 1 (oneOf)'
                           % (ruta, cumplen))
    tipo = esquema.get('type')
    if tipo and not _tipo_correcto(valor, tipo):
        errores.append('%s: tipo %s, se esperaba %s' % (
            ruta, type(valor).__name__, tipo))
        return
    if isinstance(valor, str):
        if 'minLength' in esquema and len(valor) < esquema['minLength']:
            errores.append('%s: cadena más corta que %d' % (ruta, esquema['minLength']))
        if 'maxLength' in esquema and len(valor) > esquema['maxLength']:
            errores.append('%s: cadena más larga que %d' % (ruta, esquema['maxLength']))
        if 'pattern' in esquema and not re.search(esquema['pattern'], valor):
            errores.append('%s: %r no cumple el patrón %s'
                           % (ruta, valor[:60], esquema['pattern']))
    if isinstance(valor, (int, float)) and not isinstance(valor, bool):
        if 'minimum' in esquema and valor < esquema['minimum']:
            errores.append('%s: %r es menor que %r' % (ruta, valor, esquema['minimum']))
        if 'exclusiveMinimum' in esquema and valor <= esquema['exclusiveMinimum']:
            errores.append('%s: %r debe ser mayor que %r'
                           % (ruta, valor, esquema['exclusiveMinimum']))
        if 'maximum' in esquema and valor > esquema['maximum']:
            errores.append('%s: %r es mayor que %r' % (ruta, valor, esquema['maximum']))
        if 'exclusiveMaximum' in esquema and valor >= esquema['exclusiveMaximum']:
            errores.append('%s: %r debe ser menor que %r'
                           % (ruta, valor, esquema['exclusiveMaximum']))
    if isinstance(valor, list):
        if 'minItems' in esquema and len(valor) < esquema['minItems']:
            errores.append('%s: %d elementos, mínimo %d'
                           % (ruta, len(valor), esquema['minItems']))
        if 'maxItems' in esquema and len(valor) > esquema['maxItems']:
            errores.append('%s: %d elementos, máximo %d'
                           % (ruta, len(valor), esquema['maxItems']))
        if esquema.get('uniqueItems'):
            vistos = [json.dumps(v, sort_keys=True, ensure_ascii=False) for v in valor]
            if len(set(vistos)) != len(vistos):
                errores.append('%s: elementos repetidos' % ruta)
        if 'items' in esquema:
            for indice, elemento in enumerate(valor):
                _validar_minimo(elemento, esquema['items'], raiz_esquema,
                                '%s[%d]' % (ruta, indice), errores)
    if isinstance(valor, dict):
        if 'minProperties' in esquema and len(valor) < esquema['minProperties']:
            errores.append('%s: objeto con %d claves, mínimo %d'
                           % (ruta, len(valor), esquema['minProperties']))
        if 'maxProperties' in esquema and len(valor) > esquema['maxProperties']:
            errores.append('%s: objeto con %d claves, máximo %d'
                           % (ruta, len(valor), esquema['maxProperties']))
        for requerida in esquema.get('required', []):
            if requerida not in valor:
                errores.append('%s: falta la clave obligatoria %r' % (ruta, requerida))
        propiedades = esquema.get('properties', {})
        for clave, subvalor in valor.items():
            if 'propertyNames' in esquema:
                _validar_minimo(clave, esquema['propertyNames'], raiz_esquema,
                                '%s (nombre de clave %r)' % (ruta, clave), errores)
            if clave in propiedades:
                _validar_minimo(subvalor, propiedades[clave], raiz_esquema,
                                '%s.%s' % (ruta, clave), errores)
            elif 'additionalProperties' in esquema:
                adicional = esquema['additionalProperties']
                if adicional is False:
                    errores.append('%s.%s: clave no permitida' % (ruta, clave))
                elif isinstance(adicional, dict):
                    _validar_minimo(subvalor, adicional, raiz_esquema,
                                    '%s.%s' % (ruta, clave), errores)


def _sin_errores(valor, esquema, raiz_esquema, ruta):
    """True si el valor cumple el esquema según el validador mínimo."""
    errores = []
    _validar_minimo(valor, esquema, raiz_esquema, ruta, errores)
    return not errores


class ValidadorEsquemas:
    """Envuelve jsonschema si está disponible; si no, el validador mínimo."""

    def __init__(self, forzar_minimo=False):
        """Elige jsonschema si está instalado y no se fuerza el validador mínimo."""
        self.modulo = None
        if not forzar_minimo:
            try:
                import jsonschema
                self.modulo = jsonschema
            except ImportError:
                self.modulo = None
        if self.modulo is not None:
            try:
                from importlib.metadata import version
                detalle = 'jsonschema ' + version('jsonschema')
            except Exception:
                detalle = 'jsonschema'
            self.descripcion = detalle + ' (Draft202012Validator)'
        elif forzar_minimo:
            self.descripcion = ('validador interno mínimo (--sin-jsonschema; '
                                'subconjunto de draft 2020-12)')
        else:
            self.descripcion = ('validador interno mínimo (jsonschema no está '
                                'instalado; subconjunto de draft 2020-12)')

    def comprobar_esquema(self, esquema):
        """Devuelve lista de errores si el propio esquema no es válido."""
        if not isinstance(esquema, dict):
            return ['el esquema no es un objeto JSON']
        errores = []
        if esquema.get('$schema') != 'https://json-schema.org/draft/2020-12/schema':
            errores.append('$schema no es draft 2020-12: %r' % esquema.get('$schema'))
        if self.modulo is not None:
            try:
                self.modulo.Draft202012Validator.check_schema(esquema)
            except Exception as error:  # SchemaError y afines
                errores.append('esquema no válido: %s' % error)
        return errores

    def validar(self, datos, esquema):
        """Devuelve lista de errores (vacía si cumple), como máximo 20."""
        if self.modulo is not None:
            validador = self.modulo.Draft202012Validator(esquema)
            errores = []
            for error in sorted(validador.iter_errors(datos),
                                key=lambda error: list(error.absolute_path)):
                ruta = '.'.join(str(p) for p in error.absolute_path) or '(raíz)'
                errores.append('%s: %s' % (ruta, error.message))
                if len(errores) >= 20:
                    errores.append('... (más errores omitidos)')
                    break
            return errores
        errores = []
        _validar_minimo(datos, esquema, esquema, '(raíz)', errores)
        if len(errores) > 20:
            errores = errores[:20] + ['... (más errores omitidos)']
        return errores


# ---------------------------------------------------------------------------
# Comprobaciones de contenido
# ---------------------------------------------------------------------------

def buscar_claves_prohibidas(valor, prohibidas, ruta, hallazgos):
    """Añade a hallazgos la ruta de cada clave prohibida, recorriendo objetos y listas."""
    if isinstance(valor, dict):
        for clave, subvalor in valor.items():
            if clave in prohibidas:
                hallazgos.append('%s.%s' % (ruta, clave))
            buscar_claves_prohibidas(subvalor, prohibidas,
                                     '%s.%s' % (ruta, clave), hallazgos)
    elif isinstance(valor, list):
        for indice, elemento in enumerate(valor):
            buscar_claves_prohibidas(elemento, prohibidas,
                                     '%s[%d]' % (ruta, indice), hallazgos)


def rutas_del_manifiesto(manifiesto):
    """Extrae las rutas .json listadas en el manifiesto en sus formas
    razonables: archivos/ficheros/contenido como lista de rutas u objetos
    con «ruta», o como objeto ruta->metadatos. Devuelve None si no se
    reconoce ninguna lista."""
    if not isinstance(manifiesto, dict):
        return None
    for clave in ('archivos', 'ficheros', 'contenido', 'files', 'entries'):
        lista = manifiesto.get(clave)
        rutas = []
        if isinstance(lista, list):
            for entrada in lista:
                if isinstance(entrada, str):
                    rutas.append(entrada)
                elif isinstance(entrada, dict) and isinstance(entrada.get('ruta'), str):
                    rutas.append(entrada['ruta'])
                elif isinstance(entrada, dict) and isinstance(entrada.get('path'), str):
                    rutas.append(entrada['path'])
        elif isinstance(lista, dict):
            rutas = [clave for clave in lista if isinstance(clave, str)]
        if rutas:
            return rutas
    return None


def _normalizar_ruta(ruta):
    """Acepta rutas del manifiesto con ./ o con el prefijo contenido/."""
    ruta = ruta.strip()
    if ruta.startswith('./'):
        ruta = ruta[2:]
    if ruta.startswith('contenido/'):
        ruta = ruta[len('contenido/'):]
    return ruta


def diccionario_plano(datos):
    """Normaliza un diccionario plano o envuelto en su global
    ({\"textos\": {...}} / {\"BYTE_IA_CA\": {...}}) a dict plano o None."""
    if not isinstance(datos, dict):
        return None
    if not datos:
        return {}
    if all(isinstance(valor, str) for valor in datos.values()):
        return datos
    if len(datos) == 1:
        unico = next(iter(datos.values()))
        if isinstance(unico, dict) and all(isinstance(valor, str) for valor in unico.values()):
            return unico
    return None


# Lista blanca de HTML/SVG en el contenido JSON (SEG-02): el contenido se
# inserta con innerHTML en el motor, así que un <script>, un on* o un
# href javascript: en un JSON sería código ejecutable en la página.
ETIQUETAS_HTML_PERMITIDAS = {
    'a', 'article', 'br', 'button', 'details', 'div', 'em', 'figure',
    'figcaption', 'h2', 'h3', 'h4', 'i', 'img', 'li', 'ol', 'p', 'span',
    'strong', 'summary', 'ul',
    # SVG de las ilustraciones generadas en el propio contenido
    'svg', 'g', 'defs', 'clippath', 'rect', 'circle', 'ellipse', 'line',
    'path', 'text',
}
ATRIBUTOS_HTML_PERMITIDOS = {
    'alt', 'aria-hidden', 'aria-label', 'aria-live', 'class', 'clip-path',
    'cx', 'cy', 'd', 'data-accion', 'data-mini', 'data-origen', 'data-reto',
    'fill', 'focusable', 'font-family', 'font-size', 'font-weight', 'height',
    'href', 'id', 'opacity', 'r', 'role', 'rx', 'ry', 'src', 'stroke',
    'stroke-linecap', 'stroke-linejoin', 'stroke-width', 'text-anchor',
    'transform', 'type', 'viewbox', 'width', 'x', 'x1', 'x2', 'xmlns', 'y',
    'y1', 'y2',
}
PATRON_ETIQUETA = re.compile(
    r'<\s*/?\s*([a-zA-Z][\w-]*)'
    r'((?:\s+[\w-]+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+))?)*)\s*/?>')
PATRON_ATRIBUTO = re.compile(r'([\w-]+)(?:\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+))?')


def comprobar_html_contenido(valor, ruta, informe, contador):
    """Falla si un texto del JSON lleva HTML fuera de la lista blanca (SEG-02)."""
    if isinstance(valor, dict):
        for clave, subvalor in valor.items():
            comprobar_html_contenido(subvalor, ruta + '.' + str(clave), informe, contador)
    elif isinstance(valor, list):
        for indice, elemento in enumerate(valor):
            comprobar_html_contenido(elemento, '%s[%d]' % (ruta, indice), informe, contador)
    elif isinstance(valor, str) and '<' in valor:
        for coincidencia in PATRON_ETIQUETA.finditer(valor):
            contador[0] += 1
            etiqueta = coincidencia.group(1).lower()
            if etiqueta not in ETIQUETAS_HTML_PERMITIDAS:
                informe.fallo('%s: etiqueta <%s> no permitida en el contenido JSON'
                              % (ruta, etiqueta))
            for atributo, valor_atributo in PATRON_ATRIBUTO.findall(coincidencia.group(2)):
                nombre = atributo.lower()
                limpio = valor_atributo.strip('"\'').strip().lower()
                if nombre not in ATRIBUTOS_HTML_PERMITIDOS:
                    informe.fallo('%s: atributo %s no permitido en <%s> del contenido JSON'
                                  % (ruta, nombre, etiqueta))
                elif nombre in ('href', 'src') and (
                        limpio.startswith(('javascript:', 'data:text/html', '//'))
                        or '://' in limpio):
                    informe.fallo('%s: %s no relativo en <%s> del contenido JSON: %r'
                                  % (ruta, nombre, etiqueta, limpio[:60]))


def comprobar_examen(datos, informe):
    """Comprueba la coherencia del examen: números únicos, bloques existentes y suma de puntos."""
    if not isinstance(datos, dict):
        return
    preguntas = datos.get('PREGUNTAS_DEL_EXAMEN')
    bloques = datos.get('BLOQUES_DEL_EXAMEN')
    datos_examen = datos.get('DATOS_DEL_EXAMEN')
    if not isinstance(preguntas, list):
        return
    numeros = [pregunta.get('numero') for pregunta in preguntas if isinstance(pregunta, dict)]
    if len(set(numeros)) != len(numeros):
        informe.fallo('es/examen.json: números de pregunta repetidos: %s' % numeros)
    if isinstance(bloques, list):
        identificadores_bloque = {bloque.get('id') for bloque in bloques if isinstance(bloque, dict)}
        if len(identificadores_bloque) != len(bloques):
            informe.fallo('es/examen.json: ids de bloque repetidos')
        for pregunta in preguntas:
            if isinstance(pregunta, dict) and pregunta.get('bloque') not in identificadores_bloque:
                informe.fallo('es/examen.json: la pregunta %s apunta al bloque '
                              '%s, que no existe en BLOQUES_DEL_EXAMEN'
                              % (pregunta.get('numero'), pregunta.get('bloque')))
    if isinstance(datos_examen, dict) and isinstance(datos_examen.get('puntos'), (int, float)):
        suma = sum(pregunta.get('puntos', 0) for pregunta in preguntas
                   if isinstance(pregunta, dict) and isinstance(pregunta.get('puntos'), (int, float)))
        if abs(suma - datos_examen['puntos']) > 1e-9:
            informe.fallo('es/examen.json: las preguntas suman %s puntos y '
                          'DATOS_DEL_EXAMEN.puntos es %s'
                          % (suma, datos_examen['puntos']))
        else:
            informe.correcto('es/examen.json: %d preguntas, suman %s puntos'
                       % (len(preguntas), suma))
    # Cobertura técnica por misión (1 a 15): cada pregunta declara su misión;
    # las misiones sin pregunta se avisan, no se inventan preguntas (docente).
    cubiertas = sorted({pregunta.get('mision') for pregunta in preguntas
                        if isinstance(pregunta, dict)
                        and isinstance(pregunta.get('mision'), int)})
    sin_cubrir = [numero for numero in range(1, 16) if numero not in cubiertas]
    informe.correcto('es/examen.json: cobertura por misión %s de 1 a 15'
                     % ', '.join(str(numero) for numero in cubiertas))
    if sin_cubrir:
        informe.aviso('es/examen.json: misiones 1 a 15 sin pregunta en el examen '
                      'final: %s (ampliar el banco es decisión docente)'
                      % ', '.join(str(numero) for numero in sin_cubrir))
    if len(preguntas) != 24:
        informe.aviso('es/examen.json: hay %d preguntas (el examen actual '
                      'tiene 24; si es un cambio buscado, actualiza la prueba)'
                      % len(preguntas))



# ---------------------------------------------------------------------------
# Huella de la respuesta correcta de los exámenes de bloque
# ---------------------------------------------------------------------------

SAL_HUELLA_EXAMEN_BLOQUE = 'byte-ia-examen-bloque-v1'


def _normalizar_para_huella(texto):
    """NFC, minúsculas y espacios colapsados (las tildes se conservan)."""
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(texto))).strip().lower()


def _fnv1a(datos):
    """FNV-1a de 32 bits de unos bytes, como entero."""
    valor = 2166136261
    for byte in datos:
        valor ^= byte
        valor = (valor * 16777619) & 0xFFFFFFFF
    return valor


def huella_respuesta_correcta(mision, enunciado, texto):
    """Huella de comprobación de la respuesta correcta de una pregunta de
    bloque: FNV-1a en dos pasadas (la cadena y al revés) sobre
    «sal|misión|enunciado|texto» normalizado, en UTF-8. Es la misma
    función que huellaDeLaRespuestaCorrecta en
    fuente/js/js_datos_examenes.js; para añadir una pregunta nueva, su
    «huella» se calcula con esta función (o con la de JS en la consola).
    Es ofuscación, no un secreto: ver el punto 7 de la cabecera."""
    cadena = '%s|%s|%s|%s' % (SAL_HUELLA_EXAMEN_BLOQUE, mision,
                              _normalizar_para_huella(enunciado),
                              _normalizar_para_huella(texto))
    datos = cadena.encode('utf-8')
    return '%08x%08x' % (_fnv1a(datos), _fnv1a(datos[::-1]))


def comprobar_examenes_bloque(datos, informe):
    """Comprueba que el banco público no lleva la clave en claro: cada
    pregunta tiene «huella» válida, exactamente una opción coincide con
    ella y la posición de la correcta no sigue un patrón fijo."""
    if not isinstance(datos, dict):
        return
    banco = datos.get('EXAMENES_DE_BLOQUE')
    if not isinstance(banco, dict):
        informe.fallo('es/examenes-bloque.json: falta EXAMENES_DE_BLOQUE')
        return
    posiciones = {}
    total_test = 0
    for etapa, preguntas in banco.items():
        if not isinstance(preguntas, list):
            informe.fallo('es/examenes-bloque.json: la etapa %s no es una lista' % etapa)
            continue
        for indice, pregunta in enumerate(preguntas):
            donde = 'es/examenes-bloque.json etapa %s pregunta %d' % (etapa, indice + 1)
            if not isinstance(pregunta, dict):
                informe.fallo('%s: no es un objeto' % donde)
                continue
            huella = pregunta.get('huella')
            if not (isinstance(huella, str) and re.fullmatch(r'[0-9a-f]{16}', huella)):
                informe.fallo('%s: falta «huella» válida (16 hexadecimales); '
                              'la clave en claro no puede ir en el banco público' % donde)
                continue
            if pregunta.get('tipo') == 'vf':
                opciones = ['Verdadero', 'Falso']
            else:
                opciones = pregunta.get('opciones')
                if not (isinstance(opciones, list) and len(opciones) >= 2
                        and all(isinstance(o, str) for o in opciones)):
                    informe.fallo('%s: «opciones» debe ser una lista de textos' % donde)
                    continue
                normalizadas = [_normalizar_para_huella(o) for o in opciones]
                if len(set(normalizadas)) != len(normalizadas):
                    informe.fallo('%s: opciones repetidas tras normalizar' % donde)
                    continue
            coinciden = [i for i, opcion in enumerate(opciones)
                         if huella_respuesta_correcta(pregunta.get('mision'),
                                                      pregunta.get('enunciado'),
                                                      opcion) == huella]
            if len(coinciden) != 1:
                informe.fallo('%s: %d opciones coinciden con la huella y debe '
                              'coincidir exactamente 1 (¿se editó el texto '
                              'correcto sin recalcular la huella?)'
                              % (donde, len(coinciden)))
                continue
            if pregunta.get('tipo') != 'vf':
                total_test += 1
                posiciones[coinciden[0]] = posiciones.get(coinciden[0], 0) + 1
    if total_test:
        reparto = ', '.join('posición %d: %d' % (posicion, posiciones.get(posicion, 0))
                            for posicion in sorted(posiciones))
        # La concentración solo se exige en bancos grandes: con pocas
        # preguntas el reparto no dice nada (el banco real tiene 185).
        concentrada = [posicion for posicion, cuenta in posiciones.items()
                       if total_test >= 20 and cuenta > 0.40 * total_test]
        if concentrada:
            informe.fallo('es/examenes-bloque.json: la respuesta correcta se '
                          'concentra en la posición %s (%s de %d): patrón fijo '
                          'en el JSON público; baraja las opciones'
                          % (concentrada, reparto, total_test))
        else:
            informe.correcto('es/examenes-bloque.json: %d preguntas de test sin '
                             'clave en claro, huella válida en todas (%s)'
                             % (total_test, reparto))


def _es_bilingue(valor):
    """True si valor es {es: texto no vacío, ca: texto no vacío} (MM-02)."""
    return (isinstance(valor, dict) and isinstance(valor.get('es'), str)
            and bool(valor['es'].strip()) and isinstance(valor.get('ca'), str)
            and bool(valor['ca'].strip()))


def comprobar_materias(datos_por_ruta, informe):
    """Validación semántica de materias nuevas (MM-02 y MM4-01/02).

    Cada materia de contenido/materias/<id>/ debe poder jugarse de
    principio a fin con el motor genérico: manifiesto completo (idiomas
    es/ca, tres estrellas por misión y clave de almacenamiento propia),
    etapas no vacías que reparten todas las misiones sin huérfanas ni
    repetidas, textos {es, ca} completos, bloques de teoría conocidos,
    actividad conocida y jugable, glosario, diploma y un examen de al
    menos dos preguntas con umbral de aprobado posible. Todo defecto es
    un fallo duro con mensaje en castellano llano; el «OK» de una materia
    solo se imprime si esa materia no ha acumulado ningún fallo.
    """
    materias = {}
    for relativo, datos in datos_por_ruta.items():
        if relativo.startswith('materias/') and isinstance(datos, dict):
            partes = relativo.split('/')
            if len(partes) == 3:
                materias.setdefault(partes[1], {})[partes[2]] = datos
    # Claves de almacenamiento repetidas entre materias: se detectan antes
    # de validar para que ninguna de las dos reciba el «OK» (MM4-02) y
    # para que el mensaje nombre a la otra materia con la que choca.
    duenas_clave = {}
    for identificador in sorted(materias):
        manifiesto = materias[identificador].get('manifiesto.json') or {}
        clave = manifiesto.get('claveAlmacen')
        if isinstance(clave, str) and clave.strip():
            duenas_clave.setdefault(clave, []).append(identificador)
    for identificador in sorted(materias):
        fallos_antes = len(informe.fallos)
        piezas = materias[identificador]
        manifiesto = piezas.get('manifiesto.json')
        nombres_datos = sorted(nombre for nombre in piezas
                                if nombre != 'manifiesto.json')
        datos = piezas.get(nombres_datos[0]) if nombres_datos else None
        etiqueta = 'materias/%s' % identificador
        if manifiesto is None:
            informe.fallo('%s: falta manifiesto.json; crea ese archivo con '
                          'el nombre de la materia y su clave de '
                          'almacenamiento' % etiqueta)
            continue
        if manifiesto.get('id') != identificador:
            informe.fallo('%s: el manifiesto declara id %r y debe ser %r, '
                          'que es el nombre de la carpeta'
                          % (etiqueta, manifiesto.get('id'), identificador))
        for campo in ('nombre', 'descripcion'):
            if not _es_bilingue(manifiesto.get(campo)):
                informe.fallo('%s: manifiesto.%s debe ser {es, ca} con ambos '
                              'textos no vacíos' % (etiqueta, campo))
        version = manifiesto.get('version')
        if not isinstance(version, int) or isinstance(version, bool) or version < 1:
            informe.fallo('%s: manifiesto.version debe ser un número entero '
                          'desde 1 (hay %r)' % (etiqueta, version))
        if manifiesto.get('idiomas') != ['es', 'ca']:
            informe.fallo('%s: manifiesto.idiomas debe ser ["es", "ca"], '
                          'porque la materia se juega en castellano y en '
                          'catalán (hay %r)' % (etiqueta, manifiesto.get('idiomas')))
        if manifiesto.get('estrellasPorMision') != 3:
            informe.fallo('%s: manifiesto.estrellasPorMision debe ser 3, '
                          'que es lo que reparte el motor al completar una '
                          'misión (hay %r); con otro número el mapa se rompe'
                          % (etiqueta, manifiesto.get('estrellasPorMision')))
        clave = manifiesto.get('claveAlmacen')
        if not isinstance(clave, str) or not clave.strip():
            informe.fallo('%s: manifiesto.claveAlmacen es obligatorio y debe '
                          'ser un texto propio de esta materia, para guardar '
                          'su progreso sin pisar el de otra' % etiqueta)
        elif len(duenas_clave.get(clave, [])) > 1:
            otras = [otra for otra in duenas_clave[clave] if otra != identificador]
            informe.fallo('%s: manifiesto.claveAlmacen %r ya la usa la '
                          'materia %s; cada materia necesita una clave '
                          'distinta o se mezclarán los progresos'
                          % (etiqueta, clave, ', '.join(otras)))
        if len(nombres_datos) != 1:
            informe.fallo('%s: debe haber un solo archivo de datos junto al '
                          'manifiesto (hay %s); deja solo el que declare '
                          'manifiesto.archivoDatos'
                          % (etiqueta, nombres_datos or 'ninguno'))
        elif manifiesto.get('archivoDatos') != nombres_datos[0]:
            informe.fallo('%s: manifiesto.archivoDatos declara %r pero el '
                          'archivo de datos presente es %r; deben coincidir'
                          % (etiqueta, manifiesto.get('archivoDatos'),
                             nombres_datos[0]))
        if datos is None:
            informe.fallo('%s: faltan los datos de la materia' % etiqueta)
            continue
        textos = datos.get('textos') or {}
        if not textos:
            informe.fallo('%s: datos.textos está vacío' % etiqueta)
        for clave_obligatoria in ('volver', 'misiones', 'empezar', 'repetir',
                                   'bloqueada', 'acierto', 'fallo', 'siguiente',
                                   'terminar', 'completada', 'volverMapa',
                                   'examen', 'examenBloqueado', 'entregar',
                                   'resultadoExamen', 'diploma', 'diplomaTexto',
                                   'imprimir', 'progreso', 'idioma', 'glosario',
                                   'escuchar', 'textoGrande', 'sinResponder',
                                   'examenAprobado', 'examenNoAprobado',
                                   'tuNombre', 'diplomaFecha',
                                   'progresoRecuperado'):
            if clave_obligatoria not in textos:
                informe.fallo('%s: falta datos.textos.%s (texto obligatorio '
                              'del motor genérico)' % (etiqueta, clave_obligatoria))
        for clave, valor in textos.items():
            if not _es_bilingue(valor):
                informe.fallo('%s: datos.textos.%s debe ser {es, ca} completo'
                              % (etiqueta, clave))
        misiones = datos.get('misiones')
        if not isinstance(misiones, list) or not misiones:
            informe.fallo('%s: datos.misiones debe ser una lista con al '
                          'menos una misión' % etiqueta)
            misiones = misiones if isinstance(misiones, list) else []
        numeros = [m.get('numero') if isinstance(m, dict) else None
                   for m in misiones]
        if numeros != list(range(1, len(misiones) + 1)):
            informe.fallo('%s: las misiones deben numerarse 1..%d sin huecos '
                          'ni duplicados (hay %s)' % (etiqueta, len(misiones), numeros))
        # Etapas: el mapa solo pinta las misiones que una etapa lista, así
        # que una etapa vacía o una misión fuera de toda etapa (huérfana)
        # deja la materia injugable aunque el resto esté bien (MM4-01).
        etapas = datos.get('etapas')
        if not isinstance(etapas, list) or not etapas:
            informe.fallo('%s: datos.etapas debe ser una lista con al menos '
                          'una etapa; sin etapas el mapa no muestra ninguna '
                          'misión' % etiqueta)
            etapas = etapas if isinstance(etapas, list) else []
        numeros_etapa = [e.get('numero') if isinstance(e, dict) else None
                         for e in etapas]
        if etapas and numeros_etapa != list(range(1, len(etapas) + 1)):
            informe.fallo('%s: las etapas deben numerarse 1..%d sin huecos '
                          'ni duplicados (hay %s)'
                          % (etiqueta, len(etapas), numeros_etapa))
        etapa_de_mision = {}
        for etapa in etapas:
            if not isinstance(etapa, dict):
                informe.fallo('%s: cada etapa debe ser un objeto con numero, '
                              'nombre, resumen y misiones' % etiqueta)
                continue
            donde_etapa = '%s etapa %s' % (etiqueta, etapa.get('numero'))
            for campo in ('nombre', 'resumen'):
                if not _es_bilingue(etapa.get(campo)):
                    informe.fallo('%s: %s debe ser {es, ca} completo'
                                  % (donde_etapa, campo))
            de_la_etapa = etapa.get('misiones')
            if not isinstance(de_la_etapa, list) or not de_la_etapa:
                informe.fallo('%s: la etapa está vacía; lista en '
                              'etapa.misiones los números de sus misiones o '
                              'quita la etapa' % donde_etapa)
                continue
            for numero in de_la_etapa:
                if not isinstance(numero, int) or isinstance(numero, bool) \
                        or numero not in numeros:
                    informe.fallo('%s: lista la misión %r, que no existe en '
                                  'datos.misiones' % (donde_etapa, numero))
                elif numero in etapa_de_mision:
                    informe.fallo('%s: la misión %d ya está en la etapa %d; '
                                  'cada misión va en una sola etapa'
                                  % (donde_etapa, numero, etapa_de_mision[numero]))
                else:
                    etapa_de_mision[numero] = etapa.get('numero')
        for numero in numeros:
            if isinstance(numero, int) and numero not in etapa_de_mision:
                informe.fallo('%s misión %d: no está en ninguna etapa, así '
                              'que no saldría en el mapa; añádela a '
                              'etapa.misiones de su etapa' % (etiqueta, numero))
        for mision in misiones:
            if not isinstance(mision, dict):
                informe.fallo('%s: cada misión debe ser un objeto con numero, '
                              'etapa, titulo, resumen, teoria y actividad'
                              % etiqueta)
                continue
            donde = '%s misión %s' % (etiqueta, mision.get('numero'))
            if mision.get('etapa') != etapa_de_mision.get(mision.get('numero')):
                informe.fallo('%s: declara etapa %r pero en datos.etapas '
                              'está en la etapa %r; deben coincidir'
                              % (donde, mision.get('etapa'),
                                 etapa_de_mision.get(mision.get('numero'))))
            for campo in ('titulo', 'resumen'):
                if not _es_bilingue(mision.get(campo)):
                    informe.fallo('%s: %s debe ser {es, ca} completo' % (donde, campo))
            teoria = mision.get('teoria')
            if not isinstance(teoria, list) or not teoria:
                informe.fallo('%s: teoria debe ser una lista no vacía de '
                              'bloques {es, ca}' % donde)
                teoria = teoria if isinstance(teoria, list) else []
            for bloque in teoria:
                if _es_bilingue(bloque):
                    continue
                if isinstance(bloque, dict) and bloque.get('tipo') in ('lista', 'titulo') \
                        and _es_bilingue(bloque.get('texto')):
                    continue
                tipo_bloque = bloque.get('tipo') if isinstance(bloque, dict) else bloque
                informe.fallo('%s: bloque de teoría no válido (%r); usa un '
                              'texto {es, ca} o un bloque de tipo «lista» o '
                              '«titulo» con texto {es, ca}, que es lo que '
                              'sabe pintar el motor' % (donde, tipo_bloque))
            actividad = mision.get('actividad')
            if not isinstance(actividad, dict):
                informe.fallo('%s: actividad debe ser un objeto de tipo '
                              '«tarjetas» o «elecciones»' % donde)
                continue
            tipo = actividad.get('tipo')
            if tipo not in ('tarjetas', 'elecciones'):
                informe.fallo('%s: actividad.tipo %r no lo conoce el motor '
                              'genérico (tarjetas, elecciones)' % (donde, tipo))
                continue
            if not _es_bilingue(actividad.get('instruccion')):
                informe.fallo('%s: actividad.instruccion debe ser {es, ca}' % donde)
            if tipo == 'tarjetas':
                opciones = actividad.get('opciones')
                if not isinstance(opciones, list):
                    informe.fallo('%s: tarjetas necesita 2+ opciones con valor único' % donde)
                    opciones = []
                valores = [o.get('valor') if isinstance(o, dict) else None
                           for o in opciones]
                if len(valores) < 2 or None in valores \
                        or len(set(map(repr, valores))) != len(valores):
                    informe.fallo('%s: tarjetas necesita 2+ opciones con valor único' % donde)
                for opcion in opciones:
                    if not isinstance(opcion, dict) or not _es_bilingue(opcion.get('texto')):
                        informe.fallo('%s: cada opción de tarjetas necesita texto {es, ca}' % donde)
                tarjetas = actividad.get('tarjetas')
                if not isinstance(tarjetas, list) or not tarjetas:
                    informe.fallo('%s: tarjetas está vacío; añade al menos '
                                  'una tarjeta para clasificar' % donde)
                    tarjetas = tarjetas if isinstance(tarjetas, list) else []
                for tarjeta in tarjetas:
                    if not isinstance(tarjeta, dict):
                        informe.fallo('%s: cada tarjeta debe ser un objeto con '
                                      'nombre, categoria y explicacion' % donde)
                        continue
                    if tarjeta.get('categoria') not in valores:
                        informe.fallo('%s: una tarjeta tiene categoria %r fuera '
                                      'de las opciones %s' % (donde, tarjeta.get('categoria'), valores))
                    for campo in ('nombre', 'explicacion'):
                        if not _es_bilingue(tarjeta.get(campo)):
                            informe.fallo('%s: tarjeta.%s debe ser {es, ca}' % (donde, campo))
            else:
                rondas = actividad.get('rondas')
                if not isinstance(rondas, list) or not rondas:
                    informe.fallo('%s: rondas está vacío; añade al menos una '
                                  'ronda de preguntas' % donde)
                    rondas = rondas if isinstance(rondas, list) else []
                for ronda in rondas:
                    if not isinstance(ronda, dict):
                        informe.fallo('%s: cada ronda debe ser un objeto con '
                                      'pregunta y opciones' % donde)
                        continue
                    if not _es_bilingue(ronda.get('pregunta')):
                        informe.fallo('%s: ronda.pregunta debe ser {es, ca}' % donde)
                    opciones = ronda.get('opciones')
                    if not isinstance(opciones, list):
                        opciones = []
                    correctas = [o for o in opciones if isinstance(o, dict) and o.get('correcta') is True]
                    if len(opciones) < 2 or len(correctas) != 1:
                        informe.fallo('%s: cada ronda necesita 2+ opciones y '
                                      'exactamente una correcta (hay %d opciones, '
                                      '%d correctas)' % (donde, len(opciones), len(correctas)))
                    textos_opcion = []
                    for opcion in opciones:
                        if not isinstance(opcion, dict) or not (_es_bilingue(opcion.get('texto'))
                                                             and _es_bilingue(opcion.get('comentario'))):
                            informe.fallo('%s: cada opción necesita texto y '
                                          'comentario {es, ca}' % donde)
                        elif not isinstance(opcion.get('correcta'), bool):
                            informe.fallo('%s: opcion.correcta debe ser true o '
                                          'false, sin comillas' % donde)
                        else:
                            textos_opcion.append(_normalizar_para_huella(opcion['texto']['es']))
                    if len(set(textos_opcion)) != len(textos_opcion):
                        informe.fallo('%s: hay opciones repetidas en una ronda; '
                                      'cada opción debe decir algo distinto' % donde)
        examen = datos.get('examen')
        if not isinstance(examen, dict):
            informe.fallo('%s: falta datos.examen; sin examen no hay diploma '
                          'de materia' % etiqueta)
            examen = {}
        umbral = examen.get('umbralAprobado')
        if not isinstance(umbral, (int, float)) or isinstance(umbral, bool) \
                or not 0 < umbral <= 1:
            informe.fallo('%s: examen.umbralAprobado debe ser un número '
                          'mayor que 0 y como máximo 1 (por ejemplo 0.5 '
                          'para aprobar con la mitad); hay %r y con eso no '
                          'se podría aprobar nunca o aprobaría cualquiera'
                          % (etiqueta, umbral))
        preguntas = examen.get('preguntas')
        if not isinstance(preguntas, list) or len(preguntas) < 2:
            informe.fallo('%s: examen.preguntas necesita al menos 2 '
                          'preguntas para que aprobar signifique algo '
                          '(hay %s)' % (etiqueta,
                                        len(preguntas) if isinstance(preguntas, list) else 'ninguna'))
            preguntas = preguntas if isinstance(preguntas, list) else []
        for pregunta in preguntas:
            if not isinstance(pregunta, dict):
                informe.fallo('%s: cada pregunta de examen debe ser un objeto '
                              'con pregunta y opciones' % etiqueta)
                continue
            if not _es_bilingue(pregunta.get('pregunta')):
                informe.fallo('%s: pregunta de examen sin {es, ca}' % etiqueta)
            opciones = pregunta.get('opciones')
            if not isinstance(opciones, list):
                opciones = []
            correctas = [o for o in opciones if isinstance(o, dict) and o.get('correcta') is True]
            if len(opciones) < 2 or len(correctas) != 1:
                informe.fallo('%s: cada pregunta de examen necesita 2+ '
                              'opciones y exactamente una correcta' % etiqueta)
            textos_opcion = []
            for opcion in opciones:
                if not isinstance(opcion, dict) or not _es_bilingue(opcion.get('texto')):
                    informe.fallo('%s: opción de examen sin texto {es, ca}' % etiqueta)
                elif not isinstance(opcion.get('correcta'), bool):
                    informe.fallo('%s: opcion.correcta del examen debe ser '
                                  'true o false, sin comillas' % etiqueta)
                else:
                    textos_opcion.append(_normalizar_para_huella(opcion['texto']['es']))
            if len(set(textos_opcion)) != len(textos_opcion):
                informe.fallo('%s: hay opciones repetidas en una pregunta '
                              'de examen; cada opción debe decir algo distinto'
                              % etiqueta)
        glosario = datos.get('glosario')
        if not isinstance(glosario, list) or not glosario:
            informe.fallo('%s: datos.glosario debe tener al menos un término '
                          'con su definición en castellano y catalán' % etiqueta)
            glosario = glosario if isinstance(glosario, list) else []
        terminos = []
        for termino in glosario:
            if not isinstance(termino, dict) or not (_es_bilingue(termino.get('termino'))
                                                  and _es_bilingue(termino.get('definicion'))):
                informe.fallo('%s: cada término del glosario necesita termino '
                              'y definicion {es, ca}' % etiqueta)
            else:
                terminos.append(_normalizar_para_huella(termino['termino']['es']))
        if len(set(terminos)) != len(terminos):
            informe.fallo('%s: hay términos repetidos en el glosario; deja '
                          'cada término una sola vez' % etiqueta)
        diploma = datos.get('diploma')
        if not isinstance(diploma, dict) or not _es_bilingue(diploma.get('titulo')):
            informe.fallo('%s: falta datos.diploma.titulo {es, ca}; sin '
                          'diploma la materia no se puede terminar' % etiqueta)
        if len(informe.fallos) == fallos_antes:
            informe.correcto('%s: materia semánticamente válida (%d misiones, '
                             '%d preguntas de examen, es/ca completos)'
                             % (etiqueta, len(misiones), len(preguntas)))


def principal(argumentos=None):
    """Valida la carpeta de contenido indicada y devuelve el código de salida (0, 1 o 2)."""
    analizador = argparse.ArgumentParser(
        description='Valida contenido/ (manifiesto, JSON de datos, textos, '
                    'traducciones ca y examen) contra contenido/esquemas/.')
    analizador.add_argument('--contenido', type=Path, default=RAIZ / 'contenido',
                        help='carpeta de contenido (por defecto: contenido/ '
                             'junto a herramientas/)')
    analizador.add_argument('--permitir-faltantes', action='store_true',
                        help='los archivos esperados ausentes bajan a aviso '
                             '(el resumen sigue diciendo INCOMPLETO)')
    analizador.add_argument('--estricto-traducciones', action='store_true',
                        help='exige que el diccionario ca cubra todos los '
                             'textos de es/textos.json (por defecto solo '
                             'avisa del conteo: hay fragmentos HTML/SVG que '
                             'no se traducen)')
    analizador.add_argument('--sin-jsonschema', action='store_true',
                        help='usa el validador interno mínimo aunque '
                             'jsonschema esté instalado (para probarlo)')
    opciones = analizador.parse_args(argumentos)

    contenido = opciones.contenido
    informe = Informe()
    validador = ValidadorEsquemas(forzar_minimo=opciones.sin_jsonschema)
    print('Validación de contenido JSON: %s' % contenido)
    print('Motor de esquemas: %s' % validador.descripcion)

    if not contenido.is_dir():
        informe.falta('no existe la carpeta de contenido %s: la migración a '
                      'JSON aún no ha creado contenido/' % contenido,
                      permitir=opciones.permitir_faltantes)
        return _resumen(informe)

    # --- Esquemas -------------------------------------------------------
    print('\nEsquemas (contenido/esquemas/):')
    carpeta_esquemas = contenido / 'esquemas'
    esquemas = {}
    for nombre in ESQUEMAS_ESPERADOS:
        ruta = carpeta_esquemas / nombre
        if not ruta.is_file():
            informe.falta('esquemas/%s no existe' % nombre,
                          permitir=opciones.permitir_faltantes)
            continue
        esquema, _ = leer_json(ruta, informe, 'esquemas/' + nombre)
        if esquema is None:
            continue
        errores = validador.comprobar_esquema(esquema)
        if errores:
            for error in errores:
                informe.fallo('esquemas/%s: %s' % (nombre, error))
        else:
            esquemas[nombre] = esquema
            informe.correcto('esquemas/%s es un JSON Schema draft 2020-12 válido' % nombre)

    # --- Archivos a validar: esperados + cualquier otro JSON presente ---
    # contenido es una carpeta seguro: si no existiera, ya se habría salido
    # arriba con el resumen INCOMPLETO.
    presentes = {}
    for ruta in sorted(contenido.rglob('*.json')):
        relativo = ruta.relative_to(contenido).as_posix()
        if relativo.startswith('esquemas/'):
            continue
        presentes[relativo] = ruta
    a_validar = dict(ESPERADOS)
    for relativo in presentes:
        if relativo not in a_validar:
            # ca/traducciones.json no puede caer aquí: ya está en ESPERADOS.
            if relativo.endswith('/textos.json') or relativo == 'textos.json':
                a_validar[relativo] = 'textos.schema.json'
            elif relativo.endswith('/examen.json'):
                a_validar[relativo] = 'examen.schema.json'
            else:
                a_validar[relativo] = 'datos-globales.schema.json'
                informe.aviso('%s no es un archivo esperado; se valida como '
                              'datos genéricos' % relativo)

    print('\nArchivos de contenido:')
    datos_por_ruta = {}
    for relativo in sorted(a_validar):
        ruta = contenido / relativo
        if not ruta.is_file():
            informe.falta('%s no existe todavía (migración incompleta)' % relativo,
                          permitir=opciones.permitir_faltantes)
            continue
        datos, texto_crudo = leer_json(ruta, informe, relativo)
        if texto_crudo is not None:
            for mencion in MENCIONES_PROHIBIDAS:
                if mencion in texto_crudo:
                    informe.fallo('%s contiene «%s»: las claves del docente '
                                  'no pueden estar en contenido/'
                                  % (relativo, mencion))
        if datos is None:
            continue
        datos_por_ruta[relativo] = datos
        if not isinstance(datos, dict):
            informe.fallo('%s: la raíz debe ser un objeto JSON, no %s'
                          % (relativo, type(datos).__name__))
            continue
        prohibidas = set(CLAVES_PROHIBIDAS_GLOBALES)
        if relativo == 'es/examen.json':
            prohibidas |= CLAVES_PROHIBIDAS_EXAMEN
        if relativo == 'es/examenes-bloque.json':
            prohibidas |= CLAVES_PROHIBIDAS_BLOQUE
        hallazgos = []
        buscar_claves_prohibidas(datos, prohibidas, relativo, hallazgos)
        for hallazgo in hallazgos[:10]:
            informe.fallo('clave docente/prohibida en %s' % hallazgo)
        contador_html = [0]
        comprobar_html_contenido(datos, relativo, informe, contador_html)
        nombre_esquema = a_validar[relativo]
        esquema = esquemas.get(nombre_esquema)
        if esquema is None:
            informe.aviso('%s no se valida contra esquema porque falta '
                          'esquemas/%s' % (relativo, nombre_esquema))
            continue
        errores = validador.validar(datos, esquema)
        if errores:
            for error in errores:
                informe.fallo('%s no cumple esquemas/%s -> %s'
                              % (relativo, nombre_esquema, error))
        else:
            informe.correcto('%s cumple esquemas/%s (%d claves en la raíz)'
                       % (relativo, nombre_esquema, len(datos)))

    # --- Manifiesto: rutas listadas --------------------------------------
    manifiesto = datos_por_ruta.get('manifiesto.json')
    if isinstance(manifiesto, dict):
        print('\nManifiesto:')
        rutas = rutas_del_manifiesto(manifiesto)
        if rutas is None:
            informe.aviso('manifiesto.json no lista archivos en una forma '
                          'reconocida (archivos/ficheros/contenido); se han '
                          'validado los archivos esperados')
        else:
            raiz_contenido = contenido.resolve()
            rutas = [_normalizar_ruta(r) for r in rutas]
            for ruta_listada in rutas:
                destino = (contenido / ruta_listada).resolve()
                if raiz_contenido not in destino.parents and destino != raiz_contenido:
                    informe.fallo('manifiesto.json lista %r, fuera de contenido/'
                                  % ruta_listada)
                elif not destino.is_file():
                    informe.fallo('manifiesto.json lista %r pero no existe'
                                  % ruta_listada)
            no_listados = [r for r in ESPERADOS
                           if r != 'manifiesto.json' and r not in rutas]
            if no_listados:
                informe.aviso('manifiesto.json no lista: %s'
                              % ', '.join(no_listados))
            else:
                informe.correcto('manifiesto.json lista los %d archivos esperados'
                           % (len(ESPERADOS) - 1))

    # --- Globales duplicados entre archivos es/ --------------------------
    vistos = {}
    for relativo, datos in sorted(datos_por_ruta.items()):
        if not relativo.startswith('es/') or not isinstance(datos, dict):
            continue
        for nombre_global in datos:
            if nombre_global in vistos:
                informe.aviso('el global %s está en %s y en %s: el cargador '
                              'definiría uno encima del otro'
                              % (nombre_global, vistos[nombre_global], relativo))
            else:
                vistos[nombre_global] = relativo

    # --- Cobertura ca de los textos es -----------------------------------
    textos = diccionario_plano(datos_por_ruta.get('es/textos.json'))
    traducciones = diccionario_plano(datos_por_ruta.get('ca/traducciones.json'))
    if textos is not None and not textos:
        informe.aviso('es/textos.json está vacío ({}): aún no hay textos '
                      'extraídos y la cobertura ca queda vacua')
    if textos:
        vacios = [clave for clave, valor in textos.items() if valor == '']
        if vacios:
            informe.aviso('es/textos.json: %d textos vacíos (%s)'
                          % (len(vacios), ', '.join(vacios[:5])))
    if textos and traducciones is not None:
        print('\nCobertura de traducciones ca:')
        claves_ca = {normalizar_texto(clave) for clave in traducciones}
        sin_cubrir = [(clave, clasificar_sin_traduccion(valor))
                      for clave, valor in textos.items()
                      if clave not in traducciones
                      and normalizar_texto(valor) not in claves_ca]
        cubiertos = len(textos) - len(sin_cubrir)
        mensaje = ('ca/traducciones.json cubre %d de %d textos de '
                   'es/textos.json' % (cubiertos, len(textos)))
        textos_visibles = [clave for clave, clase in sin_cubrir if clase == 'texto']
        resto = [(clave, clase) for clave, clase in sin_cubrir if clase != 'texto']
        if textos_visibles:
            informe.fallo(mensaje + '; textos visibles sin traducción ca: '
                          + ', '.join(textos_visibles[:10]))
        if resto:
            detalle = ('; sin cubrir clasificados como markup/código/fragmento: %d '
                       '(p. ej. %s)' % (len(resto), ', '.join(c for c, _ in resto[:5])))
            if opciones.estricto_traducciones:
                informe.fallo(mensaje + detalle)
            else:
                informe.aviso(mensaje + detalle)
        if not sin_cubrir:
            informe.correcto(mensaje + ' (todos)')
    elif (textos is None or traducciones is None) and (
            'es/textos.json' in datos_por_ruta
            or 'ca/traducciones.json' in datos_por_ruta):
        informe.aviso('cobertura ca no comprobada: falta es/textos.json o '
                      'ca/traducciones.json (o no son diccionarios clave->texto)')

    # --- Materias nuevas: validación semántica (MM-02) -------------------
    if any(r.startswith('materias/') for r in datos_por_ruta):
        print('\nMaterias nuevas:')
        comprobar_materias(datos_por_ruta, informe)

    # --- Examen ------------------------------------------------------------
    if 'es/examen.json' in datos_por_ruta or 'es/examenes-bloque.json' in datos_por_ruta:
        print('\nExamen:')
    if 'es/examen.json' in datos_por_ruta:
        comprobar_examen(datos_por_ruta['es/examen.json'], informe)
    if 'es/examenes-bloque.json' in datos_por_ruta:
        comprobar_examenes_bloque(datos_por_ruta['es/examenes-bloque.json'], informe)

    return _resumen(informe)


def _resumen(informe):
    """Imprime el resumen final y devuelve 1 si hay fallos; 0 si no (aunque falte contenido)."""
    print('\n=== RESUMEN ===')
    if informe.faltantes:
        print('INCOMPLETO: faltan %d elemento(s): %s'
              % (len(informe.faltantes), '; '.join(informe.faltantes)))
    print('FALLOS: %d  AVISOS: %d' % (len(informe.fallos), len(informe.avisos)))
    if informe.fallos:
        print('RESULTADO: NO VÁLIDO')
        return 1
    if informe.faltantes:
        print('RESULTADO: INCOMPLETO (sin fallos en lo presente, pero falta '
              'contenido; no es un PASS completo)')
        return 0
    print('RESULTADO: VÁLIDO')
    return 0


if __name__ == '__main__':
    sys.exit(principal())
