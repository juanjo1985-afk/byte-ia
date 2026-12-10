# -*- coding: utf-8 -*-
"""Pruebas de la página de cada misión: el glosario con solo los términos de esa página, las ilustraciones de las misiones 1 a 4 y el aprovechamiento del ancho de pantalla.

Glosario: se comprueba qué términos salen en cada una de las 14 misiones, y además se calcula en Python, leyendo el texto de la página de otra manera
(el texto que se ve, con sus saltos de línea), qué términos deberían salir; las dos listas tienen que coincidir.
Ilustraciones: tienen que ser dibujos de verdad (no un recuadro con texto), con su descripción accesible y sin sustituir a la imagen que suba el docente.
Ancho: el contenido ocupa casi todo el ancho en un portátil, las misiones se reparten sin dejar una suelta y nada se desborda.
"""
import re
import unicodedata
import urllib.parse

from comun import *

# Términos que deben salir en cada misión (los que aparecen de verdad en el texto de su página)
ESPERADOS = {
    1: {'Dataset', 'IA', 'Machine learning'},
    2: {'IA', 'Prompt'},
    3: {'Alucinación', 'IA'},
    4: {'Datos personales', 'Deepfake', 'IA'},
    5: {'Dataset', 'Entrenamiento', 'Falso positivo', 'Feature', 'IA', 'Machine learning', 'Modelo', 'Parámetro', 'Predicción', 'Red neuronal', 'Spam', 'Phishing'},
    6: {'LLM', 'Modelo', 'Prompt'},
    7: {'Alucinación', 'Bulo', 'IA', 'LLM', 'Lectura lateral', 'Modelo', 'Token'},
    8: {'Chatbot', 'Datos personales', 'Deepfake', 'Huella digital', 'IA', 'Phishing'},
    9: {'Entrenamiento', 'IA', 'Reconocimiento de voz', 'Sesgo', 'Dataset'},
    10: {'Agente de IA', 'Chatbot', 'IA', 'IA generativa', 'Modelo', 'Modelo abierto'},
    11: {'Algoritmo', 'Entrenamiento', 'Filtro burbuja', 'IA', 'Modelo', 'Sistema de recomendación', 'Machine learning'},   # la frase de la ficha BIA-M11 habla de un «modelo entrenado» (plan, tarea 2-07)
    12: {'IA'},
    13: {'Deepfake'},  # la Lección C aprobada con el niño ya no dice «creadas con IA»
    14: {'Prompt'},
    15: {'Agente de IA', 'Chatbot', 'IA'},
    16: {'Agente de IA', 'Herramienta de un agente', 'Humano al mando', 'IA', 'Inyección de instrucciones', 'Prompt'},
    17: {'Agente de IA', 'Memoria de un agente', 'Datos personales', 'Ventana de contexto', 'IA', 'Modelo'},   # el matiz contexto/memoria de la propuesta de auditoría se explica ya en M17
    18: {'IA', 'Método 4D'},
    19: {'LLM', 'Modelo', 'Prompt', 'Token', 'Ventana de contexto', 'Predicción'},
    20: {'IA', 'Prompt', 'Skill'},
    21: {'Agente de IA', 'IA', 'MCP', 'Prompt', 'Subagente'},
    22: {'IA', 'Prompt'},
    23: {'IA', 'Datos personales'},
    24: {'IA', 'IA generativa', 'Prompt', 'Modelo'},
    25: {'Agente de IA'},
    26: {'IA'},
    27: {'IA'},
    28: {'Centro de datos', 'Computación en la nube', 'Escalabilidad', 'IA', 'Modelo', 'Entrenamiento'},
    29: {'Computación en la nube', 'IA', 'Modelo'},   # «Ejecutar modelos consume recursos» (BIA-M29)
    30: {'Aprendizaje profundo', 'Red neuronal', 'Entrenamiento', 'Parámetro', 'Modelo'},   # «Modelo» sale desde que la teoría dice «es un modelo matemático» (consolidación de auditorías, pregunta 12)
    31: {'CPU', 'Cálculo en paralelo', 'Entrenamiento', 'GPU', 'IA', 'Modelo'},
    32: {'Licencia de un modelo', 'Modelo', 'Modelo abierto', 'Tarjeta de modelo'},
    33: {'Licencia de un modelo', 'Modelo', 'Token', 'Transformer', 'Entrenamiento'},   # «un token tras otro» (BIA-M33)
    34: {'Caso de prueba', 'Prompt'},
    35: {'Agente de IA', 'Modelo', 'RAG'},
    36: {'Gobernanza de datos', 'Modelo', 'Sesgo', 'Datos personales', 'IA'},
    37: {'IA'},
    38: {'IA', 'LLM', 'Modelo', 'Predicción', 'Token'},   # la misión 38 ya habla de tokens (plan de mejora, tarea 1-05)
    39: {'Centro de datos', 'Entrenamiento', 'IA', 'Modelo'},
    40: {'Deepfake', 'IA'},
    41: {'IA', 'Datos personales'}
}


# Normaliza un texto como lo hace la web: minúsculas, sin tildes y sin signos, con un espacio a cada lado para buscar palabras completas
def normalizar(texto):
    sin_tildes = ''.join(c for c in unicodedata.normalize('NFD', texto.lower()) if unicodedata.category(c) != 'Mn')
    return ' ' + re.sub(r'[^a-z0-9]+', ' ', sin_tildes).strip() + ' '


# Nombre corto de un término del glosario: lo que hay antes del paréntesis
def nombre_corto(termino):
    return termino.split(' (')[0]


# Abre el glosario desde el botón de la misión indicada y devuelve los nombres de los términos que se ven
async def terminos_desde_la_mision(pag, numero):
    await pag.evaluate(f"irAMision({numero})")
    await pag.wait_for_timeout(150)
    boton = pag.locator(f'#vista-mision-{numero} .enlace-glosario button')
    await boton.scroll_into_view_if_needed()
    await boton.click()
    await pag.wait_for_selector('#ventana-glosario[open]')
    return await pag.evaluate("[...document.querySelectorAll('#lista-glosario h3')].map(h => h.textContent)")


# Cierra el glosario
async def cerrar_glosario(pag):
    await pag.click('#ventana-glosario [data-accion="cerrar-glosario"]')


# Texto que se ve en la página de una misión, leído con innerText (con saltos de línea entre bloques): título, teoría sin el botón del glosario ni los enlaces, y cabecera de la actividad
async def texto_visible_de_la_mision(pag, numero):
    # Hay que estar en la misión: en una página oculta, innerText devuelve el texto pegado, sin los saltos de los bloques
    await pag.evaluate(f"irAMision({numero})")
    await pag.wait_for_timeout(120)
    return await pag.evaluate("""(n) => { const vista = document.getElementById('vista-mision-' + n); const partes = [vista.querySelector('h2').innerText];
        [...vista.querySelector('.teoria-contenido').children].filter(e => !e.matches('.enlace-glosario, .recursos-externos')).forEach(e => partes.push(e.matches('details') ? e.textContent : e.innerText));  // el desplegable «Quiero saber más» también cuenta: está a un clic
        const actividad = vista.querySelectorAll('.tarjeta-seccion')[1]; partes.push(actividad.querySelector('h3').innerText);
        [...actividad.children].filter(e => e.tagName === 'P').forEach(e => partes.push(e.innerText)); return partes.join('\\n'); }""", numero)


# Mide cómo se reparte la página en ese tamaño de pantalla: anchos, columnas de misiones y de «Hoy», y si algo se desborda
MEDIDAS = """() => {
  const rect = e => e.getBoundingClientRect();
  const filas = lista => new Set(lista.map(e => Math.round(rect(e).top))).size;
  const columnas = lista => new Set(lista.map(e => Math.round(rect(e).left))).size;
  const principal = document.querySelector('.principal'); const estilo = getComputedStyle(principal);
  const relleno = parseFloat(estilo.paddingLeft);
  const barra = document.querySelector('.barra-contenido');
  const etapa1 = [...document.querySelectorAll('.etapa')][0].querySelectorAll('.tarjeta-mision');
  const etapa4 = [...document.querySelectorAll('.etapa')][3].querySelectorAll('.tarjeta-mision');
  const hoy = [...document.querySelectorAll('.tarjeta-hoy')];
  return { ventana: innerWidth, contenido: Math.round(principal.clientWidth - 2 * relleno), izquierdaContenido: Math.round(rect(principal).left + relleno), derechaContenido: Math.round(rect(principal).right - relleno),
           izquierdaBarra: Math.round(rect(barra).left), derechaBarra: Math.round(rect(barra).right),
           columnasEtapa1: columnas([...etapa1]), filasEtapa1: filas([...etapa1]), filasEtapa4: filas([...etapa4]), columnasHoy: columnas(hoy), filasHoy: filas(hoy),
           desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}"""


# Ejecuta todas las comprobaciones de la página de misión.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        datos_libres = estado(42); datos_libres['ajustes']['desbloquearTodo'] = True  # las misiones de las etapas 5 y 6 se abren sin pasar por sus exámenes
        contexto, pag, errores_pagina = await abrir(nav, datos_libres, 1366, 800)

        print('\n1. EL GLOSARIO DE CADA MISIÓN SOLO TIENE LOS TÉRMINOS DE ESA PÁGINA')
        distintos = []
        for numero in range(1, CIFRAS['misiones'] + 1):
            terminos = {nombre_corto(t) for t in await terminos_desde_la_mision(pag, numero)}
            if terminos != ESPERADOS[numero]:
                distintos.append((numero, sorted(terminos ^ ESPERADOS[numero])))
            await cerrar_glosario(pag)
        prueba(f'en las {CIFRAS['misiones']} misiones salen exactamente los términos esperados (y ninguno de más)', not distintos, distintos)
        glosario = await pag.evaluate("listaGlosario.map(e => ({ termino: e.termino, alias: e.alias }))")
        diferencias = []
        for numero in range(1, CIFRAS['misiones'] + 1):
            texto = normalizar(await texto_visible_de_la_mision(pag, numero))
            esperados_py = set()
            for entrada in glosario:
                nombres = [entrada['termino'].split('(')[0], entrada['termino'].split('(')[1].rstrip(')') if '(' in entrada['termino'] else '']
                candidatos = [normalizar(n).strip() for n in nombres + entrada['alias']]
                if any(c and (' ' + c + ' ') in texto for c in candidatos):
                    esperados_py.add(nombre_corto(entrada['termino']))
            if esperados_py != ESPERADOS[numero]:
                diferencias.append((numero, sorted(esperados_py ^ ESPERADOS[numero])))
        prueba(f'comprobación independiente: calculando en Python con el texto visible de cada página sale la misma lista en las {CIFRAS["misiones"]} misiones', not diferencias, diferencias)
        prueba('«Datos personales» sale en las misiones 4 y 8, donde aparece pegado a una negrita («personales» y «Tu»)', 'Datos personales' in ESPERADOS[4] and 'Datos personales' in ESPERADOS[8])
        # «NPC» es el nombre del nivel 1 (no sale en el temario de ninguna misión) y se explica solo en el glosario general
        todos = {nombre_corto(entrada['termino']) for entrada in glosario} - {'NPC'}
        reunidos = set().union(*ESPERADOS.values())
        prueba(f'los {len(todos)} términos del glosario aparecen en el temario de alguna misión (no falta ni sobra ninguno)', reunidos == todos, sorted(todos ^ reunidos))
        prueba('los términos que se añadieron al temario salen en su misión: Algoritmo (11), Parámetro y Red neuronal (5), Token y Lectura lateral (7), Phishing (8), IA generativa (10)', all(t in ESPERADOS[m] for t, m in [('Algoritmo', 11), ('Parámetro', 5), ('Red neuronal', 5), ('Falso positivo', 5), ('Token', 7), ('Lectura lateral', 7), ('Phishing', 8), ('IA generativa', 10)]))

        print('\n2. LA VENTANA DEL GLOSARIO DE UNA MISIÓN')
        await terminos_desde_la_mision(pag, 5)
        prueba('el título dice de qué misión es el glosario', await pag.inner_text('#titulo-glosario') == 'Glosario de la misión 5')
        aviso = await pag.inner_text('#texto-glosario-mision')
        prueba('un aviso dice que solo son los términos de esa misión y cuántos hay en total', 'Solo los 12 términos que aparecen en esta misión' in aviso and f'el glosario completo tiene {CIFRAS['terminos']}' in aviso, aviso)
        prueba('el recuento coincide: 12 términos', await pag.inner_text('#recuento-glosario') == '12 términos')
        await pag.fill('#campo-glosario', 'spam')
        prueba('el buscador filtra dentro de los términos de la misión', await pag.evaluate("[...document.querySelectorAll('#lista-glosario h3')].map(h => h.textContent.split(' (')[0])") == ['Spam'])
        await pag.fill('#campo-glosario', 'deepfake')
        mensaje = await pag.inner_text('#recuento-glosario')
        prueba('si se busca algo que no está en esa misión, lo dice y sugiere mirar todo el glosario', 'No hay ningún término con eso en esta misión' in mensaje and 'todo el glosario' in mensaje, mensaje)
        await pag.click('#ventana-glosario [data-accion="glosario-completo"]')
        prueba('«Ver todo el glosario» conserva lo escrito: aparece Deepfake, que solo está en el glosario completo', await pag.inner_text('#titulo-glosario') == 'Glosario' and not await pag.is_visible('#zona-glosario-mision') and await pag.evaluate("[...document.querySelectorAll('#lista-glosario h3')].map(h => h.textContent.split(' (')[0])") == ['Deepfake'])
        await pag.fill('#campo-glosario', '')
        prueba(f'sin filtro, el glosario completo tiene los {CIFRAS['terminos']} términos', await pag.locator('#lista-glosario h3').count() == CIFRAS['terminos'] and await pag.inner_text('#recuento-glosario') == f'{CIFRAS['terminos']} términos')
        await cerrar_glosario(pag)
        await terminos_desde_la_mision(pag, 6); await cerrar_glosario(pag)   # se acaba de ver el glosario de una misión, sin pasar por «Ver todo»
        await pag.evaluate("irAlMapa()"); await pag.click('#heroe-jugador button:has-text("Glosario")'); await pag.wait_for_selector('#ventana-glosario[open]')
        prueba('el botón «Glosario» de la pantalla principal sigue abriendo el glosario completo', await pag.inner_text('#titulo-glosario') == 'Glosario' and not await pag.is_visible('#zona-glosario-mision') and await pag.locator('#lista-glosario h3').count() == CIFRAS['terminos'])
        await cerrar_glosario(pag)
        await terminos_desde_la_mision(pag, 3); await cerrar_glosario(pag)
        terminos_4 = {nombre_corto(t) for t in await terminos_desde_la_mision(pag, 4)}
        prueba('al pasar de una misión a otra no se queda el glosario de la anterior', terminos_4 == ESPERADOS[4], terminos_4)
        await cerrar_glosario(pag)
        await terminos_desde_la_mision(pag, 12)
        prueba('si solo sale un término, el aviso lo dice en singular', 'Solo el término que aparece en esta misión' in await pag.inner_text('#texto-glosario-mision'))
        await pag.evaluate("abrirGlosario('', 99)")
        prueba('una misión sin ningún término lo dice y no deja un recuento confuso', 'En esta misión no aparece ningún término' in await pag.inner_text('#texto-glosario-mision') and await pag.inner_text('#recuento-glosario') == '' and await pag.locator('#lista-glosario h3').count() == 0)
        await cerrar_glosario(pag)
        await terminos_desde_la_mision(pag, 8)
        await pag.locator('#lista-glosario .entrada-glosario', has_text='Huella digital').get_by_role('button').click(); await pag.wait_for_timeout(300)
        prueba('«Verlo en la misión N» sigue llevando a esa misión', await pag.is_visible('#vista-mision-8') and not await pag.evaluate("document.getElementById('ventana-glosario').open"))
        await pag.evaluate("abrirGlosario('prompt')")
        prueba('abrir el glosario con un término (como hace Byte en el chat) enseña el glosario completo filtrado', await pag.inner_text('#titulo-glosario') == 'Glosario' and not await pag.is_visible('#zona-glosario-mision'))
        await cerrar_glosario(pag)
        prueba('el botón de cada misión dice que es el glosario de esa misión', all('glosario de esta misión' in t for t in await pag.evaluate("[...document.querySelectorAll('.enlace-glosario button')].map(b => b.textContent)")))

        print('\n3. LAS ILUSTRACIONES DE LAS MISIONES 1 A 4 SON DIBUJOS DE VERDAD')
        palabras = {1: ['RECETA', 'Machine learning', 'Programa tradicional'], 2: ['IA', 'Un dragón'], 3: ['DATO INVENTADO', '412 huesos'], 4: ['REAL', 'FALSA', 'Dedos']}
        for numero in (1, 2, 3, 4):
            await pag.evaluate(f"irAMision({numero})"); await pag.wait_for_timeout(300)
            datos = await pag.evaluate("""(n) => { const i = document.querySelector('#vista-mision-' + n + ' figure img'); const leyenda = document.querySelector('#vista-mision-' + n + ' figcaption').textContent;
                return { src: i.getAttribute('src'), alt: i.alt, leyenda: leyenda, ancho: i.naturalWidth, alto: i.naturalHeight, visible: i.getBoundingClientRect().width > 100 }; }""", numero)
            svg = urllib.parse.unquote(datos['src'].split(',', 1)[1]) if datos['src'].startswith('data:image/svg+xml') else ''
            elementos = len(re.findall(r'<(circle|rect|path|ellipse|line|polygon)\b', svg))
            prueba(f'misión {numero}: la imagen es un dibujo con muchas figuras ({elementos}) y con su proporción, no un recuadro con texto', datos['src'].startswith('data:image/svg+xml') and elementos >= 15 and datos['alto'] > 0 and abs(datos['ancho'] / datos['alto'] - 640 / 300) < 0.1 and datos['visible'], (datos['src'][:40], elementos, datos['ancho'], datos['alto']))
            prueba(f'misión {numero}: no es el marcador de antes (sin recuadro de rayas ni robot de relleno)', 'stroke-dasharray="14 10"' not in svg and '🤖' not in svg)
            prueba(f'misión {numero}: el dibujo contiene sus rótulos ({", ".join(palabras[numero])})', all(w in svg for w in palabras[numero]), [w for w in palabras[numero] if w not in svg])
            prueba(f'misión {numero}: la descripción accesible describe lo que se ve y el pie de foto lo explica', len(datos['alt']) > 80 and len(datos['leyenda']) > 50 and not datos['leyenda'].startswith('Ilustración'), (datos['alt'][:50], datos['leyenda'][:50]))
        generico = await pag.evaluate("""() => { const i = document.createElement('img'); i.alt = 'Una imagen cualquiera'; i.setAttribute('data-imagen-docente', 'imagenes/otra-cosa.png'); usarImagenDeRespaldo(i); return decodeURIComponent(i.src.split(',')[1]); }""")
        prueba('una imagen sin ilustración propia sigue teniendo su recuadro de respaldo con la descripción', 'stroke-dasharray' in generico and 'Una imagen cualquiera' in generico)

        print('\n4. EL CONTENIDO USA EL ANCHO DE LA PANTALLA')
        resultados = {}
        for ancho, alto in [(1366, 768), (1440, 900), (1920, 1080), (2560, 1440), (1100, 800), (1024, 768), (820, 1100), (390, 844)]:
            ctx_t, pag_t, _ = await abrir(nav, estado(42), ancho, alto)
            await pag_t.wait_for_timeout(250)
            resultados[ancho] = await pag_t.evaluate(MEDIDAS)
            await ctx_t.close()
        r = resultados
        prueba('portátil (1366): el contenido ocupa casi todo el ancho (más del 92 %)', r[1366]['contenido'] / 1366 > 0.92, r[1366])
        prueba('portátil (1440): también (más del 92 %)', r[1440]['contenido'] / 1440 > 0.92, r[1440])
        prueba('pantalla grande (1920): el contenido crece hasta 1480 px y queda centrado', 1300 <= r[1920]['contenido'] + 80 <= 1480 and abs(r[1920]['izquierdaContenido'] - (1920 - r[1920]['derechaContenido'])) <= 2, r[1920])
        prueba('pantalla muy grande (2560): no se estira sin límite (como mucho 1480 px) y sigue centrado', r[2560]['contenido'] <= 1480 and abs(r[2560]['izquierdaContenido'] - (2560 - r[2560]['derechaContenido'])) <= 2, r[2560])
        prueba('la barra de arriba queda alineada con el contenido (mismo borde izquierdo y derecho) en todos los tamaños', all(abs(m['izquierdaBarra'] - m['izquierdaContenido']) <= 1 and abs(m['derechaBarra'] - m['derechaContenido']) <= 1 for m in r.values()), {a: (m['izquierdaBarra'], m['izquierdaContenido']) for a, m in r.items()})
        prueba('ordenador (1100 o más): las 4 misiones de una etapa van en una sola fila', all(r[a]['columnasEtapa1'] == 4 and r[a]['filasEtapa1'] == 1 for a in (1100, 1366, 1440, 1920, 2560)), {a: (r[a]['columnasEtapa1'], r[a]['filasEtapa1']) for a in (1100, 1366, 1920)})
        prueba('tableta (entre 640 y 1099): 2 + 2, sin dejar una misión suelta', all(r[a]['columnasEtapa1'] == 2 and r[a]['filasEtapa1'] == 2 for a in (1024, 820)), {a: (r[a]['columnasEtapa1'], r[a]['filasEtapa1']) for a in (1024, 820)})
        prueba('móvil: una misión por fila', r[390]['columnasEtapa1'] == 1 and r[390]['filasEtapa1'] == 4, r[390])
        prueba('la etapa de 2 misiones va en una sola fila en ordenador y en tableta', all(r[a]['filasEtapa4'] == 1 for a in (820, 1024, 1366, 1920)), {a: r[a]['filasEtapa4'] for a in (820, 1024, 1366)})
        prueba('reto, modo rápido y herramientas: 3 tarjetas en una fila desde 1000 px; 2 columnas en tableta; 1 en móvil', all(r[a]['columnasHoy'] == 3 and r[a]['filasHoy'] == 1 for a in (1024, 1366, 1920)) and r[820]['columnasHoy'] == 2 and r[390]['columnasHoy'] == 1, {a: (r[a]['columnasHoy'], r[a]['filasHoy']) for a in (820, 1024, 1366, 390)})
        prueba('en ningún tamaño se desborda la página', all(m['desborde'] <= 0 for m in r.values()), {a: m['desborde'] for a, m in r.items()})

        print('\n5. LA PÁGINA DE UNA MISIÓN Y LAS PANTALLAS ESTRECHAS')
        for ancho, alto, dos_columnas in [(1366, 768, True), (1920, 1080, True), (1024, 768, True), (820, 1100, False)]:
            ctx_t, pag_t, _ = await abrir(nav, estado(42), ancho, alto)
            await pag_t.evaluate("irAMision(5)"); await pag_t.wait_for_timeout(300)
            columnas = await pag_t.evaluate("""() => { const t = document.querySelector('#vista-mision-5 .tarjeta-teoria').getBoundingClientRect(); const a = document.querySelectorAll('#vista-mision-5 .tarjeta-seccion')[1].getBoundingClientRect();
                return { lado: Math.abs(t.top - a.top) < 4, anchoTeoria: Math.round(t.width), anchoActividad: Math.round(a.width) }; }""")
            prueba(f'{ancho}×{alto}: teoría y actividad ' + ('van una al lado de otra, cada una con ancho suficiente' if dos_columnas else 'van una debajo de otra'),
                   (columnas['lado'] and columnas['anchoTeoria'] >= 440 and columnas['anchoActividad'] >= 440) if dos_columnas else not columnas['lado'], columnas)
            await ctx_t.close()
        ctx_t, pag_t, _ = await abrir(nav, estado(42), 1920, 1080)
        await pag_t.evaluate("irAPerfiles()"); await pag_t.wait_for_timeout(300)
        perfiles = await pag_t.evaluate("() => Math.round(document.querySelector('#vista-perfiles').getBoundingClientRect().width)")
        prueba('las pantallas de formulario (perfiles) se quedan estrechas aunque la pantalla sea enorme (como mucho 820 px)', perfiles <= 820, perfiles)
        await ctx_t.close()

        prueba('sin errores en la página', not errores_pagina, errores_pagina)
        await contexto.close()
        await nav.close()
    resumen()


asyncio.run(principal())
