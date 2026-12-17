# -*- coding: utf-8 -*-
"""Auditoría «sin contenido en JS»: frontera de la migración a JSON como fuente única.

Frontera que vigila: el contenido educativo y de interfaz vive en contenido/*.json;
en fuente/js/*.js solo puede quedar lógica, selectores, claves de almacenamiento,
nombres de eventos/atributos y los patrones de seguridad del chat. Esta prueba
escanea los literales de cadena (comillas simples, dobles y plantillas) y los
literales de expresión regular de fuente/js/*.js y FALLA si queda contenido
incrustado, es decir, un literal sospechoso que no encaja en ninguna categoría
permitida de la lista mínima y justificada de abajo.

Un literal es SOSPECHOSO si cumple alguna de estas tres cosas:
  1. Es largo: más de 80 caracteres de texto estático (en plantillas, la suma de
     las partes fijas; las interpolaciones ${...} no cuentan como texto).
  2. Tiene pinta de frase para el alumnado: dos o más palabras alfabéticas
     separadas por espacios («el diploma», «modo oscuro», «Guardar cambios»).
     Se exigen solo dos palabras, sin pedir puntuación, porque en este código
     casi ninguna cadena técnica legítima lleva dos palabras sueltas: las claves,
     clases, eventos y atributos se escriben con guiones o en una sola palabra
     (comprobado sobre el estado del repo al crear esta auditoría: las únicas
     excepciones eran «use strict» y los tokens de rel, ambas permitidas abajo).
  3. Es una exclamación o interrogación con palabra («¡Genial!», «¿Seguro?»).
  En expresiones regulares no basta la longitud (una regex técnica puede ser
  larga sin ser contenido): solo sospecha si dentro hay una frase de palabras
  separadas por espacios, que es vocabulario de reconocimiento, no lógica.

CATEGORÍAS PERMITIDAS (lista mínima; cada una con su justificación):
  - seguridad-chat: literales dentro de las declaraciones RAICES_* / PATRONES_*
    (incluidos los equivalentes _CA) de js_byte_cerebro.js. Son código de
    seguridad documentado: vocabulario que se busca en el mensaje del alumnado
    para detectar temas delicados, no texto que se le muestre. Fuera de esas
    declaraciones, o en otro archivo, la misma frase SÍ es hallazgo. Ojo: el
    El resto de vocabulario de reconocimiento va en la categoría siguiente.
  - error-arranque: literales dentro de mostrarErrorContenido() en
    js_contenido.js. Es el aviso visible cuando un bloque JSON falta o está
    corrupto: por definición no puede venir del JSON que no ha cargado, así
    que es código de arranque, no contenido editorial. Solo en esa función
    y ese archivo; la misma frase fuera sí es hallazgo.
  - reserva-materia: literales dentro de textoReservaProgresoRecuperado() en
    js_materia_generica.js. Es el aviso visible cuando una materia antigua no
    trae textos.progresoRecuperado en su JSON: por definición no puede venir
    de esos datos. Las materias nuevas lo traen (lo exige el validador) y el
    texto de reserva no se usa. Solo en esa función y ese archivo.
  - reconocimiento: vocabulario que se busca en lo que escribe el alumnado
    para detectar intenciones (reglasDeByte, PREGUNTAS_DE_INFORMACION,
    PIDE_FACIL, JERGA_ABREVIADA, NO_CONFUNDIR en js_byte_cerebro.js) y datos
    personales o peticiones de deberes (PATRONES_DE_DATOS y
    CRITERIOS_DE_INSTRUCCION en js_herramientas_logica.js). Es código de
    detección, como los patrones de seguridad: no se muestra al alumnado.
    Las descripciones de las reglas y las respuestas sí son contenido y
    viven en contenido/es/textos.json y contenido/es/frases.json.
  - consola-error-tecnico: literal dentro de console.log/warn/error/info/debug
    o de new Error/TypeError/RangeError. Es diagnóstico para quien desarrolla,
    no se muestra al alumnado. Si algún día uno de esos mensajes se enseña en
    pantalla, deja de estar justificado y debe salir a JSON.
  - url-ruta-archivo: URL, ruta o nombre de archivo (https://…, modulos/…/x.json,
    data:…, #fragmento). Es una dirección que la lógica necesita, no contenido.
  - token-sin-espacios: un solo token sin espacios (clave de localStorage, id,
    nombre de evento/atributo, hash, base64…). El texto para el alumnado lleva
    espacios; un token único, aunque pase de 80 caracteres, es un identificador
    o un dato, no una frase.
  - selector-css: selector válido token a token (etiqueta conocida, .clase,
    #id, [atributo=valor-identificador], :pseudo, combinadores). Es lógica de
    acceso al DOM. Una frase suelta no pasa: sus palabras no son etiquetas ni
    llevan . # [ : delante.
  - markup-puro: HTML/SVG construido por código sin texto visible fuera de las
    etiquetas y sin texto en atributos que sí se leen (aria-label, title, alt,
    placeholder, aria-description). La estructura es lógica; en cuanto hay una
    frase visible o en esos atributos, es hallazgo.
  - css: declaración CSS con propiedad conocida (font-size: …; color: …),
    lista de funciones CSS (translate(…) scale(…), linear-gradient(…)) o pila
    de fuentes (Arial, Helvetica, sans-serif). Es presentación, no contenido.
    La propiedad content y los valores entrecomillados con frase no se permiten.
  - datos-numericos-svg: listas de números (viewBox, puntos, dasharray) o datos
    de path SVG (M10 20 L30 40…). Son geometría, no texto.
  - tokens-rel: lista de tokens del atributo rel según la especificación HTML
    (noopener noreferrer…). Son valores de atributo, no frases.
  - directiva-js: «use strict», la directiva del lenguaje.
  - contexto-clases: literal asignado a className, pasado a classList.* o a
    setAttribute('class', …), si es una lista de tokens identificadores. En ese
    contexto «tarjeta grande» son clases; la misma cadena en otro sitio se
    trata como frase y es hallazgo.
  - contexto-rel-estilo: literal asignado a .rel, a .style.<propiedad> o pasado
    a setAttribute('rel', …) / style.setProperty(…), si es lista de tokens.
    En ese contexto «center center» es un valor CSS, no una frase.

LIMITACIONES CONOCIDAS (es una guarda heurística, no una demostración):
  - Etiquetas de una sola palabra sin signos («Guardar», «Cancelar») no se
    detectan: son indistinguibles de claves y nombres de evento. La extracción
    a JSON debe cazarlas por revisión; esta auditoría evita que vuelvan las
    frases y los textos largos, que es donde se esconde el contenido.
  - Una frase partida en concatenaciones cortas ('Hola ' + 'alumnado') puede
    escapar si cada trozo tiene menos de dos palabras.
  - Los comentarios no se escanean: documentar en un comentario no es contenido
    para el alumnado (y los patrones de seguridad se explican en comentarios).
  - El contexto se mira en la sentencia actual (hasta el último ; { }); una
    expresión con comas muy retorcida podría colar una frase tras un console.*.

Uso:
  python3 pruebas/prueba_sin_contenido_js.py                 # fuente/js/*.js
  python3 pruebas/prueba_sin_contenido_js.py fuente/js/js_chat.js
  python3 pruebas/prueba_sin_contenido_js.py --resumen       # solo el resumen
  python3 pruebas/prueba_sin_contenido_js.py --max-por-archivo 20
  python3 pruebas/prueba_sin_contenido_js.py --permitidos    # lista también los permitidos
  python3 pruebas/prueba_sin_contenido_js.py --autoprueba    # casos sintéticos del propio detector

Salida: hallazgos «archivo:línea: motivo — literal» y resumen por archivo.
Código de salida: 0 sin hallazgos, 1 con hallazgos no permitidos, 2 error de uso/lectura.
"""
import argparse
import bisect
import re
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LIMITE_LARGO = 80
ARCHIVO_SEGURIDAD = 'js_byte_cerebro.js'
MARCA_INTERPOLACION = '\x00'  # sustituye a cada ${...} en el texto estático de una plantilla

# ---------------------------------------------------------------------------
# Lexer mínimo de JavaScript: extrae literales de cadena/plantilla/regex y los
# tramos de comentario, sin ejecutar nada. Distingue regex de división por el
# token significativo anterior, como hace el propio lenguaje.
# ---------------------------------------------------------------------------
PALABRAS_QUE_PERMITEN_REGEX = {
    'return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void',
    'instanceof', 'do', 'else', 'yield', 'await', 'throw',
}
ESCAPES = {'n': '\n', 't': '\t', 'r': '\r', 'b': '\b', 'f': '\f', 'v': '\v', '0': '\0'}


def _decodificar_escape(texto, i):
    """texto[i] es la barra invertida; devuelve (carácter decodificado, nuevo índice)."""
    if i + 1 >= len(texto):
        return '', i + 1
    c = texto[i + 1]
    if c == '\n':
        return '', i + 2  # continuación de línea
    if c in ESCAPES:
        return ESCAPES[c], i + 2
    if c == 'x':
        try:
            return chr(int(texto[i + 2:i + 4], 16)), i + 4
        except ValueError:
            return 'x', i + 2
    if c == 'u':
        if texto[i + 2:i + 3] == '{':
            fin = texto.find('}', i + 3)
            if fin > 0:
                try:
                    return chr(int(texto[i + 3:fin], 16)), fin + 1
                except ValueError:
                    return '', fin + 1
        try:
            return chr(int(texto[i + 2:i + 6], 16)), i + 6
        except ValueError:
            return 'u', i + 2
    return c, i + 2  # \' \" \\ \` \$ \/ y cualquier otro: el carácter tal cual


def extraer_literales(texto):
    """Devuelve (literales, comentarios). Cada literal: dict con tipo
    ('cadena'|'plantilla'|'regex'), valor, inicio y fin (desplazamientos)."""
    literales = []
    comentarios = []
    # Pila de marcos: código (con las llaves abiertas y si es bloque u objeto)
    # o plantilla (acumulando su texto estático).
    pila = [{'tipo': 'codigo', 'llaves': [], 'expr_plantilla': False}]
    anterior = 'operador'  # 'valor' si lo último puede cerrar una expresión (entonces / es división)
    i, n = 0, len(texto)
    while i < n:
        marco = pila[-1]
        c = texto[i]
        if marco['tipo'] == 'plantilla':
            if c == '\\':
                decodificado, i = _decodificar_escape(texto, i)
                marco['partes'].append(decodificado)
            elif c == '`':
                literales.append({'tipo': 'plantilla', 'valor': ''.join(marco['partes']),
                                  'inicio': marco['inicio'], 'fin': i + 1})
                pila.pop()
                anterior = 'valor'
                i += 1
            elif c == '$' and texto[i + 1:i + 2] == '{':
                marco['partes'].append(MARCA_INTERPOLACION)
                pila.append({'tipo': 'codigo', 'llaves': [], 'expr_plantilla': True})
                anterior = 'operador'
                i += 2
            else:
                marco['partes'].append(c)
                i += 1
            continue
        # --- marco de código ---
        if c in ' \t\r\n':
            i += 1
        elif texto.startswith('//', i):
            fin = texto.find('\n', i)
            fin = n if fin < 0 else fin
            comentarios.append((i, fin))
            i = fin
        elif texto.startswith('/*', i):
            fin = texto.find('*/', i + 2)
            fin = n if fin < 0 else fin + 2
            comentarios.append((i, fin))
            i = fin
        elif c in '\'"':
            inicio, i, partes = i, i + 1, []
            while i < n and texto[i] != c and texto[i] != '\n':
                if texto[i] == '\\':
                    decodificado, i = _decodificar_escape(texto, i)
                    partes.append(decodificado)
                else:
                    partes.append(texto[i])
                    i += 1
            i = min(i + 1, n)  # comilla de cierre (o fin de línea si está mal formada)
            literales.append({'tipo': 'cadena', 'valor': ''.join(partes), 'inicio': inicio, 'fin': i})
            anterior = 'valor'
        elif c == '`':
            pila.append({'tipo': 'plantilla', 'partes': [], 'inicio': i})
            i += 1
        elif c == '/' and anterior != 'valor':
            inicio, i, en_clase = i, i + 1, False
            while i < n and texto[i] != '\n':
                if texto[i] == '\\':
                    i += 2
                    continue
                if texto[i] == '[':
                    en_clase = True
                elif texto[i] == ']':
                    en_clase = False
                elif texto[i] == '/' and not en_clase:
                    break
                i += 1
            patron = texto[inicio + 1:i]
            i += 1
            while i < n and texto[i].isalpha():  # banderas gimsuy
                i += 1
            literales.append({'tipo': 'regex', 'valor': patron, 'inicio': inicio, 'fin': i})
            anterior = 'valor'
        elif c == '{':
            # ¿Objeto o bloque? Tras operador de expresión es objeto; si no, bloque.
            marco['llaves'].append('objeto' if anterior == 'operador' else 'bloque')
            anterior = 'operador'
            i += 1
        elif c == '}':
            if marco['expr_plantilla'] and not marco['llaves']:
                pila.pop()  # se cierra el ${...} y sigue la plantilla
            else:
                clase = marco['llaves'].pop() if marco['llaves'] else 'bloque'
                anterior = 'valor' if clase == 'objeto' else 'operador'
            i += 1
        elif c.isalpha() or c in '_$':
            j = i
            while j < n and (texto[j].isalnum() or texto[j] in '_$'):
                j += 1
            palabra = texto[i:j]
            anterior = 'operador' if palabra in PALABRAS_QUE_PERMITEN_REGEX else 'valor'
            i = j
        elif c.isdigit() or (c == '.' and texto[i + 1:i + 2].isdigit()):
            j = i
            while j < n and (texto[j].isalnum() or texto[j] in '._'):
                j += 1
            anterior = 'valor'
            i = j
        elif texto.startswith('++', i) or texto.startswith('--', i):
            i += 2  # prefijo o sufijo: 'anterior' ya dice si había valor
        elif c in ')]':
            anterior = 'valor'
            i += 1
        else:
            anterior = 'operador'
            i += 1
    return literales, comentarios


def enmascarar(texto, literales, comentarios):
    """El código con literales y comentarios en blanco (mismos desplazamientos):
    permite buscar contexto y emparejar corchetes sin que una cadena engañe."""
    caracteres = list(texto)
    for inicio, fin in comentarios + [(lit['inicio'], lit['fin']) for lit in literales]:
        for k in range(inicio, min(fin, len(caracteres))):
            if caracteres[k] != '\n':
                caracteres[k] = ' '
    return ''.join(caracteres)


def tramos_seguridad(nombre_archivo, enmascarado):
    """Tramos [inicio, fin) de las declaraciones RAICES_*/PATRONES_* del cerebro.
    Solo en ese archivo: la categoría no se extiende a ningún otro."""
    if nombre_archivo != ARCHIVO_SEGURIDAD:
        return []
    tramos = []
    for m in re.finditer(r'\b(?:const|let|var)\s+(?:RAICES|PATRONES)_\w*\s*=\s*\[', enmascarado):
        profundidad, i = 0, m.end() - 1
        while i < len(enmascarado):
            if enmascarado[i] == '[':
                profundidad += 1
            elif enmascarado[i] == ']':
                profundidad -= 1
                if profundidad == 0:
                    break
            i += 1
        tramos.append((m.start(), i + 1))
    return tramos


def tramos_error_arranque(nombre_archivo, enmascarado):
    """Tramo de mostrarErrorContenido() en js_contenido.js (aviso si el JSON no carga)."""
    if nombre_archivo != 'js_contenido.js':
        return []
    m = re.search(r'\bfunction\s+mostrarErrorContenido\s*\([^)]*\)\s*\{', enmascarado)
    if not m:
        return []
    profundidad, i = 0, m.end() - 1
    while i < len(enmascarado):
        if enmascarado[i] == '{':
            profundidad += 1
        elif enmascarado[i] == '}':
            profundidad -= 1
            if profundidad == 0:
                break
        i += 1
    return [(m.start(), i + 1)]


def tramos_reserva_materia(nombre_archivo, enmascarado):
    """Tramo de textoReservaProgresoRecuperado() en js_materia_generica.js."""
    if nombre_archivo != 'js_materia_generica.js':
        return []
    m = re.search(r'\bfunction\s+textoReservaProgresoRecuperado\s*\([^)]*\)\s*\{', enmascarado)
    if not m:
        return []
    profundidad, i = 0, m.end() - 1
    while i < len(enmascarado):
        if enmascarado[i] == '{':
            profundidad += 1
        elif enmascarado[i] == '}':
            profundidad -= 1
            if profundidad == 0:
                break
        i += 1
    return [(m.start(), i + 1)]


DECLARACIONES_RECONOCIMIENTO = {
    'js_byte_cerebro.js': ('reglasDeByte', 'PREGUNTAS_DE_INFORMACION', 'PIDE_FACIL',
                           'JERGA_ABREVIADA', 'NO_CONFUNDIR', 'VERBOS_DE_ORDEN'),
    'js_herramientas_logica.js': ('PATRONES_DE_DATOS', 'CRITERIOS_DE_INSTRUCCION', 'PATRONES_PEDIR_DEBERES'),
}


def tramos_reconocimiento(nombre_archivo, enmascarado):
    """Tramos de las declaraciones de vocabulario de reconocimiento (código de detección)."""
    nombres = DECLARACIONES_RECONOCIMIENTO.get(nombre_archivo, ())
    tramos = []
    for nombre in nombres:
        for m in re.finditer(r'\b(?:const|let|var)\s+' + nombre + r'\s*=\s*([\[{])?', enmascarado):
            apertura = m.group(1) or '/'; cierre = {'[': ']', '{': '}', '/': ';'}[apertura]
            profundidad, i = 0, m.end() - 1
            while i < len(enmascarado):
                if apertura == '/' and enmascarado[i] == ';':
                    break
                if enmascarado[i] == apertura:
                    profundidad += 1
                elif enmascarado[i] == cierre:
                    profundidad -= 1
                    if profundidad == 0:
                        break
                i += 1
            tramos.append((m.start(), i + 1))
    return tramos


# ---------------------------------------------------------------------------
# ¿Tiene pinta de contenido? y ¿encaja en alguna categoría permitida?
# ---------------------------------------------------------------------------
def palabras_de(valor):
    """Palabras alfabéticas de 2+ letras, token a token. Un token con guiones,
    dígitos o símbolos ('estado-criterio', 'misiones.length') no es palabra."""
    palabras = []
    for token in valor.replace(MARCA_INTERPOLACION, ' ').split():
        limpio = token.strip('.,;:!?¡¿()[]{}«»"\'“”‘’—–-…<>')
        if len(limpio) >= 2 and limpio.isalpha():
            palabras.append(limpio)
    return palabras


def motivo_sospecha(literal):
    """Definición «motivo sospecha» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    valor = literal['valor']
    if literal['tipo'] == 'regex':
        # Fuera de clases [...] y escapes: ¿hay una frase de palabras con espacios?
        # Se sustituyen por un marcador sin espacio: si fuera un espacio, /^es[-_]ES$/
        # parecería la frase «es ES».
        sin_clases = re.sub(r'\[[^\]]*\]|\\.', MARCA_INTERPOLACION, valor)
        if re.search(r'[^\W\d_]{2,}(?: [^\W\d_]{2,})+', sin_clases, re.UNICODE):
            return 'frase dentro de una expresión regular (vocabulario de reconocimiento)'
        return None
    estatico = valor.replace(MARCA_INTERPOLACION, '')
    palabras = palabras_de(valor)
    if len(estatico) > LIMITE_LARGO:
        return 'literal largo (%d caracteres > %d)' % (len(estatico), LIMITE_LARGO)
    if '<' in valor or '="' in valor:
        # En markup, la frase puede ir pegada a etiquetas/atributos y no contar
        # como palabras sueltas: se mira el texto visible y el de aria-label & cía.
        visible = _texto_visible_markup(valor)
        if len(palabras_de(visible)) >= 2 or re.search(r'[¡¿]', visible):
            return 'texto visible o en atributo leído dentro de markup'
    if len(palabras) >= 2:
        return 'frase de %d palabras' % len(palabras)
    if palabras and re.search(r'[¡¿]|[!?…]\s*$', valor.strip()):
        return 'exclamación/interrogación/elipsis con palabra'
    return None


ETIQUETAS_HTML = {
    'a', 'abbr', 'article', 'aside', 'audio', 'b', 'blockquote', 'body', 'br', 'button',
    'canvas', 'caption', 'circle', 'code', 'dd', 'details', 'div', 'dl', 'dt', 'em',
    'fieldset', 'figcaption', 'figure', 'footer', 'form', 'g', 'h1', 'h2', 'h3', 'h4',
    'h5', 'h6', 'header', 'hr', 'html', 'i', 'img', 'input', 'label', 'legend', 'li',
    'line', 'main', 'nav', 'ol', 'option', 'p', 'path', 'pre', 'progress', 'rect',
    'section', 'select', 'small', 'span', 'strong', 'sub', 'summary', 'sup', 'svg',
    'table', 'tbody', 'td', 'text', 'textarea', 'tfoot', 'th', 'thead', 'tr', 'ul',
    'video', '*',
}
TOKENS_REL = {
    'alternate', 'author', 'bookmark', 'canonical', 'external', 'help', 'icon',
    'license', 'manifest', 'modulepreload', 'next', 'nofollow', 'noopener',
    'noreferrer', 'preload', 'prev', 'search', 'stylesheet', 'tag',
}
PROPIEDADES_CSS = {
    'align-items', 'animation', 'background', 'background-color', 'background-position',
    'background-repeat', 'background-size', 'border', 'border-bottom', 'border-color',
    'border-left', 'border-radius', 'border-right', 'border-style', 'border-top',
    'border-width', 'bottom', 'box-shadow', 'box-sizing', 'color', 'cursor', 'display',
    'fill', 'flex', 'flex-direction', 'flex-wrap', 'float', 'font', 'font-family',
    'font-size', 'font-style', 'font-weight', 'gap', 'grid-template-columns', 'height',
    'justify-content', 'left', 'letter-spacing', 'line-height', 'list-style', 'margin',
    'margin-bottom', 'margin-left', 'margin-right', 'margin-top', 'max-height',
    'max-width', 'min-height', 'min-width', 'object-fit', 'opacity', 'outline',
    'overflow', 'overflow-x', 'overflow-y', 'padding', 'padding-bottom', 'padding-left',
    'padding-right', 'padding-top', 'pointer-events', 'position', 'right', 'stroke',
    'stroke-width', 'text-align', 'text-anchor', 'text-decoration', 'top', 'transform',
    'transform-origin', 'transition', 'user-select', 'vertical-align', 'visibility',
    'white-space', 'width', 'word-break', 'z-index',
}
FUNCIONES_CSS = (
    'translate', 'translatex', 'translatey', 'scale', 'scalex', 'scaley', 'rotate',
    'skew', 'skewx', 'skewy', 'matrix', 'rgb', 'rgba', 'hsl', 'hsla', 'var', 'calc',
    'min', 'max', 'clamp', 'linear-gradient', 'radial-gradient', 'cubic-bezier',
    'url', 'blur', 'brightness', 'contrast', 'drop-shadow', 'inset', 'circle',
    'polygon', 'path',
)
ATRIBUTOS_CON_TEXTO = ('aria-label', 'aria-description', 'title', 'alt', 'placeholder')


def _es_selector(valor):
    """Definición « es selector» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    texto = valor.strip()
    if not texto or not re.search(r'[.#\[:>*+~]', texto):
        return False  # sin marca de selector no se distingue de una frase
    for grupo in texto.split(','):
        for token in re.split(r'\s*[>+~]\s*|\s+', grupo.strip()):
            if not token:
                continue
            resto = token
            m = re.match(r'^(\*|[a-zA-Z][\w-]*)', resto)
            if m:
                if m.group(1) not in ETIQUETAS_HTML:
                    return False  # palabra suelta que no es etiqueta: es frase
                resto = resto[m.end():]
            while resto:
                m = re.match(r'^([.#][\w-]+|\[[a-zA-Z-]+(?:[~|^$*]?=[\w-]+)?\]'
                             r'|::?[\w-]+(?:\([^()]*\))?)', resto)
                if not m:
                    return False
                resto = resto[m.end():]
    return True


def _texto_visible_markup(valor):
    """Texto que acabaría leyéndose: el de fuera de las etiquetas más el de los
    atributos que se leen (aria-label, title, alt, placeholder…)."""
    partes = [m.group(1) for atributo in ATRIBUTOS_CON_TEXTO
              for m in re.finditer(atributo + r'\s*=\s*"([^"]*)"', valor)]
    sin_etiquetas = re.sub(r'<[^>]*>?', ' ', valor)
    # Fragmentos de atributos sueltos: class="…" data-…="…" sin texto fuera.
    partes.append(re.sub(r'[\w-]+\s*=\s*"[^"]*"?', ' ', sin_etiquetas))
    return ' '.join(partes).replace(MARCA_INTERPOLACION, ' ')


def _es_markup_puro(valor):
    """Definición « es markup puro» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    if '<' not in valor and '="' not in valor:
        return False
    visible = _texto_visible_markup(valor)
    return len(palabras_de(visible)) < 2 and not re.search(r'[¡¿]', visible)


def _es_css(valor):
    """Definición « es css» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    texto = valor.strip()
    if re.search(r'["\'][^"\']*[^\W\d_]{2,} [^\W\d_]{2,}[^"\']*["\']', texto, re.UNICODE):
        return False  # valor entrecomillado con frase: puede ser content visible
    declaraciones = re.fullmatch(
        r'(?:--[\w-]+|[a-z-]+)\s*:[^;{}]+(?:;\s*(?:--[\w-]+|[a-z-]+)\s*:[^;{}]+)*;?', texto)
    if declaraciones:
        propiedades = re.findall(r'(?:^|;)\s*(--[\w-]+|[a-z-]+)\s*:', texto)
        if all(p.startswith('--') or p in PROPIEDADES_CSS for p in propiedades):
            return True
    if re.fullmatch(r'[\w\s,.\-%#()/:]+', texto) and \
            re.match(r'(?:' + '|'.join(FUNCIONES_CSS) + r')\s*\(', texto):
        return True  # translate(…) scale(…), linear-gradient(…), rgb(…)…
    if ',' in texto and re.search(r'\b(sans-serif|serif|monospace|system-ui|cursive|fantasy)\b', texto) \
            and re.fullmatch(r"[\w\s,'\"-]+", texto):
        return True  # pila de fuentes
    return False


def categoria_por_valor(valor):
    """Categoría permitida según el propio texto del literal, o None."""
    texto = valor.strip()
    if texto == 'use strict':
        return 'directiva-js'
    if re.match(r'^(?:https?|data|blob|mailto|tel):', texto) or \
            re.fullmatch(r'[\w.\-~%]+(?:/[\w.\-~%]*)+/?(?:[?#][\w=&%.\-]*)?', texto) or \
            re.fullmatch(r'[\w\-]+\.(?:json|js|css|html?|png|jpe?g|gif|svg|webp|ico|'
                         r'mp3|mp4|webm|woff2?|ttf|txt|md|pdf)(?:[?#][\w=&%.\-]*)?', texto) or \
            re.fullmatch(r'[#?][\w=&%.\-/]*', texto):
        return 'url-ruta-archivo'
    # Un solo token identificador/dato; con signos de frase (¡Genial!) no vale.
    if re.fullmatch(r'[\w\-.:/#?&=%+@~]+', texto.replace(MARCA_INTERPOLACION, '')):
        return 'token-sin-espacios'
    if _es_selector(texto):
        return 'selector-css'
    if _es_markup_puro(valor):
        return 'markup-puro'
    if _es_css(texto):
        return 'css'
    if re.fullmatch(r'[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-+eE]+', texto) and re.search(r'\d', texto) \
            and (re.search(r'[MmLlHhVvCcSsQqTtAaZz]', texto) or re.fullmatch(r'[\d\s,.\-+]+', texto)):
        return 'datos-numericos-svg'
    tokens = texto.split()
    if tokens and all(t in TOKENS_REL for t in tokens):
        return 'tokens-rel'
    return None


def _llamada_abierta(segmento, patron):
    """¿El literal cae dentro de una llamada patron( … aún sin cerrar?"""
    for m in re.finditer(patron, segmento):
        resto = segmento[m.end():]
        if resto.count('(') >= resto.count(')'):
            return True
    return False


def categoria_por_contexto(literal, enmascarado, literal_anterior):
    """Categoría permitida según dónde está el literal en la sentencia actual."""
    inicio = literal['inicio']
    segmento = enmascarado[max(0, inicio - 300):inicio]
    corte = max(segmento.rfind(';'), segmento.rfind('{'), segmento.rfind('}'))
    segmento = segmento[corte + 1:]
    if _llamada_abierta(segmento, r'\bconsole\s*\.\s*(?:log|warn|error|info|debug)\s*\(') or \
            _llamada_abierta(segmento, r'\bnew\s+(?:Error|TypeError|RangeError)\s*\('):
        return 'consola-error-tecnico'
    tokens = literal['valor'].strip().split()
    lista_de_tokens = bool(tokens) and all(re.fullmatch(r'[\w-]+', t) for t in tokens)
    if not lista_de_tokens:
        return None
    if _llamada_abierta(segmento, r'\bclassList\s*\.\s*(?:add|remove|toggle|contains|replace)\s*\('):
        return 'contexto-clases'
    # Asignación directa (con ternario/concatenación, sin llamadas por medio).
    asignacion = re.search(r'\.(className|rel|style\s*\.\s*[\w$]+)\s*=(?!=)([^=]*)$', segmento)
    if asignacion and re.fullmatch(r'[\s\w$?.:+\-]*', asignacion.group(2)):
        return 'contexto-clases' if asignacion.group(1) == 'className' else 'contexto-rel-estilo'
    # setAttribute('class'|'rel', …) y style.setProperty('propiedad', …):
    # el nombre va en el literal inmediatamente anterior.
    if literal_anterior is not None and \
            re.fullmatch(r'\s*,\s*', enmascarado[literal_anterior['fin']:inicio]):
        if literal_anterior['valor'] in ('class', 'rel') and \
                _llamada_abierta(segmento, r'\bsetAttribute\s*\('):
            return 'contexto-clases' if literal_anterior['valor'] == 'class' else 'contexto-rel-estilo'
        if _llamada_abierta(segmento, r'\bsetProperty\s*\('):
            return 'contexto-rel-estilo'
    return None


def analizar_texto(nombre_archivo, texto):
    """Devuelve (hallazgos, permitidos, total_literales). Cada hallazgo/permitido:
    dict con linea, motivo o categoria, y extracto del literal."""
    literales, comentarios = extraer_literales(texto)
    enmascarado = enmascarar(texto, literales, comentarios)
    seguridad = tramos_seguridad(nombre_archivo, enmascarado)
    reconocimiento = tramos_reconocimiento(nombre_archivo, enmascarado)
    error_arranque = tramos_error_arranque(nombre_archivo, enmascarado)
    reserva_materia = tramos_reserva_materia(nombre_archivo, enmascarado)
    inicios_linea = [0] + [m.end() for m in re.finditer('\n', texto)]
    hallazgos, permitidos = [], []
    anterior = None
    for literal in literales:
        motivo = motivo_sospecha(literal)
        if motivo is not None:
            if any(a <= literal['inicio'] < b for a, b in seguridad):
                categoria = 'seguridad-chat'
            elif any(a <= literal['inicio'] < b for a, b in error_arranque):
                categoria = 'error-arranque'
            elif any(a <= literal['inicio'] < b for a, b in reserva_materia):
                categoria = 'reserva-materia'
            elif any(a <= literal['inicio'] < b for a, b in reconocimiento):
                categoria = 'reconocimiento'
            else:
                categoria = categoria_por_contexto(literal, enmascarado, anterior) \
                    or categoria_por_valor(literal['valor'])
            registro = {
                'linea': bisect.bisect_right(inicios_linea, literal['inicio']),
                'extracto': literal['valor'].replace(MARCA_INTERPOLACION, '${…}')
                                            .replace('\n', '\\n')[:110],
            }
            if categoria:
                permitidos.append(dict(registro, categoria=categoria))
            else:
                hallazgos.append(dict(registro, motivo=motivo))
        anterior = literal
    return hallazgos, permitidos, len(literales)


# ---------------------------------------------------------------------------
# Autoprueba: casos sintéticos que fijan el comportamiento del detector.
# ---------------------------------------------------------------------------
def autoprueba():
    """Definición «autoprueba» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    casos = [
        # (archivo, código, hallazgos esperados, descripción)
        ('x.js', "// 'Esto es un comentario con frase larga'\nvar a = 'clave';", 0, 'los comentarios no cuentan'),
        ('x.js', "el.textContent = 'Hola alumnado, esto es contenido.';", 1, 'frase visible'),
        ('x.js', "el.textContent = '¡Genial!';", 1, 'exclamación corta'),
        ('x.js', "var s = 'una cadena larguisima sin espacios ni puntuacion que supera de sobra los ochenta caracteres del limite';", 1, 'largo con espacios'),
        ('x.js', "document.querySelector('.tarjeta .titulo-principal > button[data-accion=guardar]:first-child');", 0, 'selector CSS'),
        ('x.js', "fetch('modulos/ai-criterio/datos/misiones/mision-01.json');", 0, 'ruta de archivo'),
        ('x.js', "localStorage.getItem('byte-ia-almacen-v2');", 0, 'clave de almacenamiento'),
        ('x.js', "'use strict'; var r = 'noopener noreferrer';", 0, 'directiva y tokens rel'),
        ('x.js', "el.className = 'tarjeta grande';", 0, 'clases en contexto'),
        ('x.js', "var etiqueta = 'tarjeta grande';", 1, 'la misma frase fuera de contexto'),
        ('x.js', "el.style.backgroundPosition = 'center center';", 0, 'valor CSS en contexto'),
        ('x.js', "el.setAttribute('class', 'tarjeta grande');", 0, 'setAttribute class'),
        ('x.js', "console.warn('Algo ha ido mal cargando el modulo');", 0, 'consola técnica'),
        ('x.js', "throw new Error('Falta el campo obligatorio');", 0, 'error técnico'),
        ('x.js', "el.innerHTML = '<div class=\"tarjeta\" data-origen=\"json\"></div>';", 0, 'markup puro'),
        ('x.js', "el.innerHTML = '<button aria-label=\"Guardar los cambios\">' + icono + '</button>';", 1, 'aria-label con frase'),
        ('x.js', "el.innerHTML = '<p>Texto para el alumnado</p>';", 1, 'texto dentro de markup'),
        ('x.js', "el.style.cssText = 'font-size: 1.2rem; color: red;';", 0, 'declaraciones CSS'),
        ('x.js', "var nota = 'Nota: esto es importante; recuerdalo siempre';", 1, 'frase con dos puntos no es CSS'),
        ('js_contenido.js', "function mostrarErrorContenido(n) { aviso.textContent = 'Ha habido un problema al cargar'; }", 0, 'aviso de arranque si el JSON no carga'),
        ('js_otro.js', "function mostrarErrorContenido(n) { aviso.textContent = 'Ha habido un problema al cargar'; }", 1, 'la misma frase fuera de js_contenido.js sí es hallazgo'),
        ('js_materia_generica.js', "function textoReservaProgresoRecuperado() { return 'El progreso guardado no se podía leer entero'; }", 0, 'aviso de reserva de materia antigua sin texto'),
        ('js_otro.js', "function textoReservaProgresoRecuperado() { return 'El progreso guardado no se podía leer entero'; }", 1, 'la misma frase fuera de js_materia_generica.js sí es hallazgo'),
        (ARCHIVO_SEGURIDAD, "const RAICES_GRAVES = ['no quiero vivir', 'quitarme la vida'];", 0, 'raíces de seguridad'),
        (ARCHIVO_SEGURIDAD, "const PATRONES_GRAVES_CA = [/no vull viure/, /em vull morir/];", 0, 'patrones de seguridad ca'),
        (ARCHIVO_SEGURIDAD, "const PIDE_FACIL = ['no lo entiendo', 'otra vez'];", 0, 'vocabulario de reconocimiento en el cerebro'),
        ('otro.js', "const RAICES_GRAVES = ['no quiero vivir'];", 1, 'RAICES_ fuera del cerebro no vale'),
        ('x.js', "var re = /quiero desaparecer para siempre/;", 1, 'frase en regex'),
        ('x.js', "var re = /[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$/i;", 0, 'regex técnica'),
        ('x.js', "var re = /^es[-_]ES$/i;", 0, 'regex de idioma: la clase no crea una frase'),
        ('x.js', "var mitad = total / 2; var s = 'frase de prueba';", 1, 'la división no se confunde con regex'),
        ('x.js', "var s = `Hola ${nombre}, bienvenido al curso`;", 1, 'plantilla con frase'),
        ('x.js', "var s = `<div class=\"tarjeta\">${contenido}</div>`;", 0, 'plantilla markup puro'),
    ]
    fallos = 0
    for archivo, codigo, esperados, descripcion in casos:
        hallazgos, _, _ = analizar_texto(archivo, codigo)
        ok = len(hallazgos) == esperados
        fallos += 0 if ok else 1
        print('  %s  %s (hallazgos %d, esperados %d)' %
              ('PASA ' if ok else 'FALLA', descripcion, len(hallazgos), esperados))
    print('\n=== AUTOPRUEBA ===\nPASA: %d  FALLA: %d' % (len(casos) - fallos, fallos))
    return 0 if fallos == 0 else 1


def main(argv=None):
    """Definición «main» de prueba sin contenido js: cumple su papel en la suite y se describe en el código que la usa."""
    parser = argparse.ArgumentParser(
        description='Auditoría: ningún contenido educativo/UI incrustado en fuente/js/*.js '
                    '(debe vivir en contenido/*.json). Ver la cabecera del script.')
    parser.add_argument('rutas', nargs='*', help='archivos .js o carpetas (por defecto, fuente/js)')
    parser.add_argument('--resumen', action='store_true', help='imprime solo el resumen por archivo')
    parser.add_argument('--max-por-archivo', type=int, default=0,
                        help='máximo de hallazgos a imprimir por archivo (0 = todos)')
    parser.add_argument('--permitidos', action='store_true',
                        help='lista también los literales sospechosos permitidos y su categoría')
    parser.add_argument('--autoprueba', action='store_true', help='ejecuta los casos sintéticos y sale')
    args = parser.parse_args(argv)
    if args.autoprueba:
        return autoprueba()

    archivos = []
    for ruta in args.rutas or [str(RAIZ / 'fuente' / 'js')]:
        camino = Path(ruta)
        if camino.is_dir():
            archivos.extend(sorted(camino.glob('*.js')))
        elif camino.is_file():
            archivos.append(camino)
        else:
            print('ERROR: no existe %s' % ruta, file=sys.stderr)
            return 2
    if not archivos:
        print('ERROR: no se ha encontrado ningún archivo .js que auditar', file=sys.stderr)
        return 2

    total_hallazgos = 0
    filas_resumen = []
    for archivo in archivos:
        try:
            texto = archivo.read_text(encoding='utf-8')
        except (OSError, UnicodeDecodeError) as error:
            print('ERROR: no se puede leer %s: %s' % (archivo, error), file=sys.stderr)
            return 2
        hallazgos, permitidos, total = analizar_texto(archivo.name, texto)
        try:
            nombre = str(archivo.resolve().relative_to(RAIZ))
        except ValueError:
            nombre = str(archivo)
        total_hallazgos += len(hallazgos)
        categorias = Counter(p['categoria'] for p in permitidos)
        filas_resumen.append((nombre, total, len(hallazgos), categorias))
        if not args.resumen:
            visibles = hallazgos[:args.max_por_archivo] if args.max_por_archivo > 0 else hallazgos
            for h in visibles:
                print('%s:%d: %s — %r' % (nombre, h['linea'], h['motivo'], h['extracto']))
            if len(visibles) < len(hallazgos):
                print('%s: … y %d hallazgos más (ver resumen; --max-por-archivo 0 para verlos todos)'
                      % (nombre, len(hallazgos) - len(visibles)))
            if args.permitidos:
                for p in permitidos:
                    print('%s:%d: permitido [%s] — %r' % (nombre, p['linea'], p['categoria'], p['extracto']))

    print('\n=== RESUMEN POR ARCHIVO ===')
    for nombre, total, num_hallazgos, categorias in filas_resumen:
        detalle = ', '.join('%s: %d' % (c, categorias[c]) for c in sorted(categorias)) or '—'
        print('%-45s literales %6d  hallazgos %6d  permitidos %6d  (%s)'
              % (nombre, total, num_hallazgos, sum(categorias.values()), detalle))
    print('TOTAL: %d archivos, %d hallazgos no permitidos' % (len(archivos), total_hallazgos))
    if total_hallazgos:
        print('FALLA: queda contenido incrustado en JS; debe vivir en contenido/*.json '
              '(o justificarse una categoría permitida nueva en la cabecera de esta prueba).')
        return 1
    print('PASA: ningún literal de contenido incrustado en los JS auditados.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
