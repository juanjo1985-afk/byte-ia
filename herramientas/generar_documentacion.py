# -*- coding: utf-8 -*-
"""Genera ``docs/DOCUMENTACION.md`` a partir del código real de Byte IA.

Las partes escritas a mano están en ``docs/plantillas/parte_a.md``, ``parte_b.md`` y ``parte_c.md``. Este script les rellena los marcadores
``{{NOMBRE}}`` con datos sacados del código (funciones, misiones, reglas de Byte, acciones, avatares, enlaces…) y comprueba que cada función o
constante citada en el texto existe de verdad, para que la documentación no se quede desfasada sin que nadie se dé cuenta.

Uso:

    python3 herramientas/ensamblar.py
    python3 herramientas/generar_documentacion.py
"""
import asyncio
import gzip
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'pruebas'))
from comun import URL, async_playwright  # noqa: E402  (arranca el servidor local de pruebas y sirve index.html)

HTML = (RAIZ / 'index.html').read_text(encoding='utf-8')
CSS = (RAIZ / 'fuente' / 'estilos.css').read_text(encoding='utf-8')
# El programa principal es el último <script> de la página (el primero solo aplica el tema antes de pintar)
PROGRAMA = re.findall(r'<script>(.*?)</script>', HTML, re.S)[-1]


# Bloques de JavaScript del examen (las dos páginas de examen.html y corregir.html se construyen con ellos)
BLOQUES_EXAMEN = ['examen_preguntas.js', 'examen_claves.js', 'examen_logica.js', 'examen_alumno.js', 'examen_docente.js']


def inventariar_examen():
    """Devuelve {bloque: [funciones]} con las funciones de primer nivel de los bloques del examen y el comentario que lleva cada una."""
    resultado = {}
    for nombre in BLOQUES_EXAMEN:
        lineas = (RAIZ / 'fuente' / 'js' / nombre).read_text(encoding='utf-8').split('\n')
        funciones = []
        for i, linea in enumerate(lineas):
            coincidencia = re.match(r'^function (\w+)\s*\(([^)]*)\)', linea)
            if not coincidencia:
                continue
            comentario, j = '', i - 1
            while j >= 0 and lineas[j].startswith('//'):
                comentario = lineas[j][2:].strip() + (' ' + comentario if comentario else '')
                j -= 1
            funciones.append({'nombre': coincidencia.group(1), 'parametros': coincidencia.group(2).strip(), 'comentario': comentario})
        resultado[nombre] = funciones
    return resultado


def escapar(texto):
    """Prepara un texto para meterlo dentro de una celda de tabla de Markdown."""
    return str(texto).replace('|', '\\|').replace('\n', ' ')


def tabla(cabecera, filas):
    """Construye una tabla de Markdown con la cabecera y las filas dadas."""
    lineas = ['| ' + ' | '.join(cabecera) + ' |', '|' + '|'.join(['---'] * len(cabecera)) + '|']
    return '\n'.join(lineas + ['| ' + ' | '.join(escapar(c) for c in fila) + ' |' for fila in filas])


def es_titulo_de_seccion(linea):
    """Los comentarios del estilo «// ---------- Título ----------» separan secciones; no describen ninguna función."""
    return bool(re.match(r'^//\s*-{3,}', linea.strip()))


def inventariar():
    """Devuelve (secciones, funciones, anidadas) del programa: títulos numerados, funciones de primer nivel con su comentario y cuántas hay anidadas."""
    lineas = PROGRAMA.split('\n')
    secciones = []
    for i, linea in enumerate(lineas):
        if re.match(r'\s*/\* =+\s*$', linea) and i + 1 < len(lineas):
            titulo = lineas[i + 1].strip()
            if titulo and not titulo.startswith('====') and not titulo.startswith('*/'):
                secciones.append((i + 1, titulo))
    funciones = []
    for i, linea in enumerate(lineas):
        coincidencia = re.match(r'^    function (\w+)\s*\(([^)]*)\)', linea)
        if not coincidencia:
            continue
        comentario, j = '', i - 1
        while j >= 0 and lineas[j].strip().startswith('//') and not es_titulo_de_seccion(lineas[j]):
            comentario = lineas[j].strip()[2:].strip() + (' ' + comentario if comentario else '')
            j -= 1
        seccion = ''
        for numero, titulo in secciones:
            if numero <= i + 1:
                seccion = titulo
        funciones.append({'nombre': coincidencia.group(1), 'parametros': coincidencia.group(2).strip(), 'comentario': comentario, 'seccion': seccion})
    anidadas = len(re.findall(r'^ {5,}function \w+\s*\(', PROGRAMA, re.M))
    return secciones, funciones, anidadas


async def leer_datos_de_la_aplicacion():
    """Abre la web en Chromium y lee de ella las listas que se citan en la documentación."""
    async with async_playwright() as p:
        navegador = await p.chromium.launch()
        pagina = await navegador.new_page()
        await pagina.goto(URL)
        datos = await pagina.evaluate("""() => ({
          misiones: listaMisiones.map(m => [m.numero, m.etapa, m.titulo]),
          etapas: listaEtapas.map(e => [e.numero, e.nombre, e.misiones]),
          reglas: reglasDeByte.map(r => [r.id, r.descripcion]),
          glosario: listaGlosario.map(g => g.termino),
          herramientasIA: listaHerramientasIA.map(h => [h.nombre, h.categoria]),
          tiposDato: Object.entries(TIPOS_DE_DATO).map(([k, v]) => [k, v.nombre, v.gravedad]),
          criterios: CRITERIOS_DE_INSTRUCCION.map(c => c.nombre),
          avatar: { cabezas: cabezasAvatar.map(x => [x.id, x.nivel]), caras: carasAvatar.map(x => [x.id, x.nivel]), colores: coloresAvatar.map(x => [x.id, x.nivel]),
                    efectos: efectosAvatar.map(x => [x.id, x.nivel]), aspectos: aspectosAvatar.map(s => [s.id, s.rareza, s.avatar]) },
          niveles: listaNivelesJugador.map(n => [n.minimo, n.nombre]),
          variablesCss: [...new Set([...document.styleSheets[0].cssRules].filter(r => r.selectorText === ':root').flatMap(r => [...r.style]).filter(x => x.startsWith('--')))]
        })""")
        await navegador.close()
        return datos


def generar():
    """Compone el documento: rellena los marcadores de las plantillas y lo escribe en docs/DOCUMENTACION.md."""
    datos = asyncio.run(leer_datos_de_la_aplicacion())
    secciones, funciones, anidadas = inventariar()
    examen = inventariar_examen()
    nombres = {f['nombre'] for f in funciones} | {f['nombre'] for lista in examen.values() for f in lista}
    texto_examen = ''.join((RAIZ / 'fuente' / 'js' / b).read_text(encoding='utf-8') for b in BLOQUES_EXAMEN)
    bytes_html, comprimido = len(HTML.encode('utf-8')), len(gzip.compress(HTML.encode('utf-8'), 9))
    con_punto = lambda n: f'{n:,}'.replace(',', '.')  # 482410 → 482.410
    sin_comentario = sum(1 for f in funciones if not f['comentario'])

    valores = {
        'TAM_HTML': f'{round(bytes_html / 1024)} KB ({con_punto(bytes_html)} bytes, unos {round(comprimido / 1024)} KB comprimidos con gzip y {con_punto(HTML.count(chr(10)) + 1)} líneas)',
        'N_REGLAS': len(datos['reglas']), 'MAX_PERFILES': re.search(r'const MAXIMO_PERFILES = (\d+)', PROGRAMA).group(1),
        'N_VARIABLES_CSS': len(datos['variablesCss']), 'N_MEDIA': CSS.count('@media'), 'N_KEYFRAMES': CSS.count('@keyframes'),
        'N_TIPOS_DATO': len(datos['tiposDato']), 'N_CRITERIOS': len(datos['criterios']), 'N_FUNCIONES': len(funciones), 'N_ANIDADAS': anidadas,
        'N_FUNCIONES_TOTAL': len(funciones) + anidadas, 'N_GLOSARIO': len(datos['glosario']), 'N_HERRAMIENTAS_IA': len(datos['herramientasIA']),
        'N_LET': len(re.findall(r'^    let (\w+)', PROGRAMA, re.M)), 'N_SIN_COMENTARIO': sin_comentario,
        'N_FUNCIONES_EXAMEN': sum(len(lista) for lista in examen.values()), 'N_SIN_COMENTARIO_EXAMEN': sum(1 for lista in examen.values() for f in lista if not f['comentario']),
        'N_INNERHTML': len(re.findall(r'\.innerHTML\s*[+]?=', PROGRAMA)),
        'N_ASSERT_COMPLETA': len(re.findall(r'^\s*assert ', (RAIZ / 'pruebas' / 'prueba_completa.py').read_text(encoding='utf-8'), re.M)),
    }

    motores = {int(n): f for n, f in re.findall(r'reiniciadoresMision\[(\d+)\] = (\w+)\(', PROGRAMA)}
    motores[9] = 'reiniciarMision9'
    gravedad = {1: 'cuidado', 2: 'importante', 3: 'muy grave'}
    av = datos['avatar']
    nivel_de = {(grupo, i): n for grupo in ('cabezas', 'caras', 'colores', 'efectos') for i, n in av[grupo]}

    # Nivel necesario para llevar un aspecto: el mayor de los niveles de sus cuatro piezas
    def nivel_del_aspecto(combinacion):
        cabeza, cara, color, efecto = combinacion.split('.')
        return max(nivel_de[('cabezas', cabeza)], nivel_de[('caras', cara)], nivel_de[('colores', color)], nivel_de[('efectos', efecto)])

    acciones = []
    for linea in (RAIZ / 'fuente' / 'js' / 'js_eventos.js').read_text(encoding='utf-8').split('\n'):
        m = re.search(r"accion === '([\w-]+)'\) \{ (.*) \}\s*$", linea)
        if m:
            acciones.append(['`' + m.group(1) + '`', '`' + m.group(2).strip().rstrip(';') + '`'])
    recursos = re.findall(r"titulo: '([^']+)',\s*entidad: '([^']+)',[^}]*?url: '([^']+)'", PROGRAMA, re.S)

    tablas = {
        'TABLA_NIVELES': tabla(['Nivel', 'Nombre', 'Estrellas mínimas'], [[i + 1, n[1], n[0]] for i, n in enumerate(datos['niveles'])]),
        'TABLA_ETAPAS': tabla(['Etapa', 'Nombre', 'Misiones'], [[e[0], e[1], ', '.join(map(str, e[2]))] for e in datos['etapas']]),
        'TABLA_MISIONES': tabla(['Misión', 'Etapa', 'Título', 'Motor'], [[m[0], m[1], m[2], '`' + motores[m[0]] + '`'] for m in datos['misiones']]),
        'TABLA_REGLAS': tabla(['#', 'Id', 'Qué hace'], [[i + 1, '`' + r[0] + '`', r[1]] for i, r in enumerate(datos['reglas'])]),
        'TABLA_TIPOS_DATO': tabla(['Tipo', 'Nombre', 'Gravedad'], [['`' + t[0] + '`', t[1], gravedad[t[2]]] for t in datos['tiposDato']]),
        'TABLA_ACCIONES': tabla(['`data-accion`', 'Qué ejecuta'], acciones),
        'TABLA_RECURSOS': tabla(['Título', 'Entidad', 'URL'], [[t, e, '`' + u + '`'] for t, e, u in recursos]),
        'LISTA_SECCIONES': '\n'.join('- ' + titulo for _, titulo in secciones),
        'TABLA_AVATAR': tabla(['Pieza', 'Opciones (nivel que exige cada una)'], [
            ['Cabeza', ', '.join(f'`{i}` (nivel {n})' for i, n in av['cabezas'])], ['Cara', ', '.join(f'`{i}` ({n})' for i, n in av['caras'])],
            ['Color', ', '.join(f'`{i}` ({n})' for i, n in av['colores'])], ['Efecto', ', '.join(f'`{i}` ({n})' for i, n in av['efectos'])]])
            + '\n\nAspectos ya montados (`aspectosAvatar`):\n\n'
            + tabla(['Aspecto', 'Rareza', 'Combinación', 'Nivel necesario'], [[a[0], a[1], '`' + a[2] + '`', nivel_del_aspecto(a[2])] for a in av['aspectos']]),
    }
    por_seccion = {}
    for f in funciones:
        por_seccion.setdefault(f['seccion'], []).append(f)
    apendice = []
    for _, titulo in secciones:
        if titulo in por_seccion:
            apendice.append('### ' + escapar(titulo) + '\n')
            apendice.append(tabla(['Función', 'Descripción'], [[f"`{f['nombre']}({f['parametros']})`", f['comentario'] or '—'] for f in por_seccion[titulo]]) + '\n')
    tablas['APENDICE_FUNCIONES'] = '\n'.join(apendice)
    apendice_examen = []
    for bloque, lista in examen.items():
        if lista:
            apendice_examen.append('### ' + bloque + '\n')
            apendice_examen.append(tabla(['Función', 'Descripción'], [[f"`{f['nombre']}({f['parametros']})`", f['comentario'] or '—'] for f in lista]) + '\n')
    tablas['APENDICE_EXAMEN'] = '\n'.join(apendice_examen)

    texto = ''.join((RAIZ / 'docs' / 'plantillas' / f'parte_{p}.md').read_text(encoding='utf-8') + '\n' for p in 'abc')
    for clave, valor in {**valores, **tablas}.items():
        texto = texto.replace('{{' + clave + '}}', str(valor))
    pendientes = re.findall(r'\{\{[A-Z_]+\}\}', texto)
    if pendientes:
        sys.exit('Marcadores sin rellenar: ' + str(sorted(set(pendientes))))

    # Comprobación: todo lo que el texto cita con «nombre(» o con nombre de constante o lista debe existir en el código
    prosa = texto.split('## Apéndice A.')[0]
    permitidas = {'execCommand', 'showModal', 'leer_bloque', 'prueba', 'hallazgo'}
    citadas = {n for n in re.findall(r'`([A-Za-z_]\w*)\(', prosa)}
    faltan = sorted(n for n in citadas if n not in nombres and n not in permitidas)
    sueltas = {t for t in re.findall(r'`([A-Za-z_]\w*)`', prosa) if (re.search(r'[a-z][A-Z]', t) or re.fullmatch(r'[A-Z][A-Z0-9_]+', t) or t.startswith('lista')) and t not in nombres}
    sin_encontrar = sorted(t for t in sueltas if not re.search(r'\b' + re.escape(t) + r'\b', PROGRAMA + texto_examen))
    print('funciones citadas en la prosa:', len(citadas), '| que NO existen:', faltan)
    print('identificadores citados que no están en el código del navegador:', sin_encontrar)
    (RAIZ / 'docs' / 'DOCUMENTACION.md').write_text(texto, encoding='utf-8')
    print('Documento escrito en docs/DOCUMENTACION.md (' + str(texto.count('\n')) + ' líneas)')


if __name__ == '__main__':
    generar()
