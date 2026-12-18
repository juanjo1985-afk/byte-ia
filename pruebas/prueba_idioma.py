# -*- coding: utf-8 -*-
"""Idioma de la interfaz (castellano / català): el selector ES|CA se ve, al pasar a catalán se traducen los textos clave
de la interfaz y de una misión, el idioma persiste tras recargar (sin parámetro en la dirección) y al volver a castellano
todo se restaura; el lang del documento cambia; el examen también tiene selector y traduce; sin errores de página ni
infracciones CSP en ninguna de las dos páginas.

Las cadenas clave son las que seguro tienen que estar traducidas (título principal, enlace de salto, crear perfil,
título y teoría de la misión 1, etiquetas del examen): si alguna sigue en castellano, la prueba FALLA de verdad
(por ejemplo, mientras el diccionario esté vacío o incompleto). Además se informa de la cobertura observada
(entradas del diccionario y cuántas cadenas de una muestra ya no aparecen en castellano), sin convertirla en un PASS."""
import asyncio, re
from comun import *
from comun_navegador import arrancar_servidor, cargar_misiones, estado_completo, CLAVE
from playwright.async_api import async_playwright

SEGUIMIENTO_CSP = "window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.effectiveDirective + ' ' + e.blockedURI));"
# Muestra de cadenas de interfaz para medir cobertura (no son aserciones: algunas podrían tardar en entrar en el diccionario)
MUESTRA_COBERTURA = ['Elige tu perfil', 'Saltar al contenido', 'Crear un perfil nuevo', 'Reto del día', 'Modo rápido',
                     'Privacidad', 'Glosario', 'Herramientas de Byte', 'Tu avatar', 'Volver al mapa', 'Para familias y docentes']

norm = lambda s: re.sub(r'\s+', ' ', s or '').strip()

async def texto_de(pag, selector):
    """Definición «texto de» de prueba idioma: cumple su papel en la suite y se describe en el código que la usa."""
    return norm(await pag.evaluate("(s) => { const e = document.querySelector(s); return e ? e.textContent : ''; }", selector))

async def idioma_documento(pag):
    """Definición «idioma documento» de prueba idioma: cumple su papel en la suite y se describe en el código que la usa."""
    return await pag.evaluate("() => ({ lang: document.documentElement.lang, datos: document.documentElement.getAttribute('data-idioma'), titulo: document.title })")

async def selector_visible(pag):
    """Botones ES y CA visibles (por data-idioma-opcion o, si no, por su texto exacto) y cuál está marcado."""
    return await pag.evaluate(r"""() => {
      const visible = e => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const buscar = codigo => {
        let e = document.querySelector('[data-idioma-opcion="' + codigo + '"]');
        if (!visible(e)) e = [...document.querySelectorAll('button, a, [role="button"]')].find(x => visible(x) && x.textContent.trim().toUpperCase() === codigo.toUpperCase());
        return visible(e) ? { visible: true, marcado: e.getAttribute('aria-pressed') } : { visible: false, marcado: null };
      };
      return { es: buscar('es'), ca: buscar('ca') }; }""")

async def pulsar_idioma(pag, codigo):
    """Pulsa ES o CA y espera la recarga que hace el cambio de idioma (si un día no recargara, espera un poco y sigue)."""
    boton = pag.locator(f'[data-idioma-opcion="{codigo}"]:visible').first
    if await boton.count() == 0:
        boton = pag.locator('button:visible, a:visible').filter(has_text=re.compile(r'^\s*' + codigo.upper() + r'\s*$')).first
    try:
        async with pag.expect_navigation(timeout=4000):
            await boton.click()
    except Exception:
        await pag.wait_for_timeout(600)
    await esperar_listo(pag)

# Texto visible de la página, sin el código: body.textContent incluiría el <script> entero con todas las cadenas en castellano
JS_TEXTO_VISIBLE = """() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const o = []; let n;
  while ((n = w.nextNode())) { if (n.parentElement && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) o.push(n.textContent); }
  return o.join(' ').replace(/\\s+/g, ' '); }"""

async def pulsar_idioma_con_aviso(pag, codigo, aceptar):
    """Pulsa ES o CA en el examen de bloque y responde al aviso de confirmación (caso 21); devuelve su texto."""
    mensajes = []
    async def responder(dialogo):
        """Guarda el texto del aviso y lo acepta o lo cancela según se pida."""
        mensajes.append(dialogo.message)
        await (dialogo.accept() if aceptar else dialogo.dismiss())
    pag.once('dialog', responder)
    boton = pag.locator(f'[data-idioma-opcion="{codigo}"]:visible').first
    if aceptar:
        try:
            async with pag.expect_navigation(timeout=4000):
                await boton.click()
        except Exception:
            await pag.wait_for_timeout(600)
        await esperar_listo(pag)
    else:
        await boton.click(); await pag.wait_for_timeout(300)
    return mensajes[0] if mensajes else ''

async def cobertura(pag):
    """Cuántas cadenas de la muestra ya no se ven en castellano y cuántas entradas tiene el diccionario (si se puede saber)."""
    cuerpo = await pag.evaluate(JS_TEXTO_VISIBLE)
    return await pag.evaluate(r"""(a) => {
      const cuerpo = a[0], muestra = a[1];
      const quedan = muestra.filter(s => cuerpo.includes(s));
      const diccionario = (typeof window.BYTE_IA_CA === 'object' && window.BYTE_IA_CA) ? Object.keys(window.BYTE_IA_CA).length : null;
      return { total: muestra.length, traducidas: muestra.length - quedan.length, quedan, diccionario }; }""", [cuerpo, MUESTRA_COBERTURA])

async def principal():
    """Definición «principal» de prueba idioma: cumple su papel en la suite y se describe en el código que la usa."""
    total = len(cargar_misiones()); url = arrancar_servidor(); url_examen = url.replace('index.html', 'examen.html')
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', locale='es-ES')
        await ctx.add_init_script(SEGUIMIENTO_CSP)
        pag = await ctx.new_page(); errores = []; pag.on('pageerror', lambda e: errores.append(str(e))); pag.on('console', lambda m: errores.append('consola: ' + m.text) if m.type == 'error' else None)
        print('\n0. PRODUCTO PUBLICADO: CATALÁN DESACTIVADO HASTA REVISIÓN (caso 1)')
        url_publicada = arrancar_servidor(catalan_activo=False)
        await pag.goto(url_publicada + '?idioma=ca'); await esperar_listo(pag)
        doc = await idioma_documento(pag); sel = await selector_visible(pag)
        prueba('con ?idioma=ca la web publicada sigue en castellano y sin botón CA',
               doc['lang'].startswith('es') and not sel['ca']['visible'], (doc, sel))
        await pag.evaluate("() => localStorage.setItem('byte-ia-idioma', 'ca')")
        await pag.goto(url_publicada); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('con catalán guardado también sigue en castellano', doc['lang'].startswith('es'), doc)
        await pag.goto(url)
        await pag.evaluate('(a) => localStorage.setItem(a[0], JSON.stringify(a[1]))', [CLAVE, estado_completo(total)])
        await pag.reload(); await esperar_listo(pag)

        print('\n1. EN CASTELLANO: SELECTOR VISIBLE Y TEXTOS DE PARTIDA')
        doc = await idioma_documento(pag); sel = await selector_visible(pag)
        prueba('el documento empieza en castellano (lang="es")', doc['lang'].startswith('es'), doc)
        prueba('el selector ES|CA se ve, con ES marcado', sel['es']['visible'] and sel['ca']['visible'] and sel['es']['marcado'] == 'true', sel)
        titulo_es = await texto_de(pag, '#titulo-perfiles')
        prueba('el título principal está en castellano («Elige tu perfil»)', titulo_es == 'Elige tu perfil', titulo_es)

        print('\n2. AL PASAR A CATALÀ SE TRADUCEN LOS TEXTOS CLAVE')
        await pulsar_idioma(pag, 'ca')
        doc = await idioma_documento(pag); sel = await selector_visible(pag)
        prueba('el lang del documento pasa a catalán (lang="ca")', doc['lang'].startswith('ca'), doc)
        prueba('el selector sigue visible, ahora con CA marcado', sel['es']['visible'] and sel['ca']['visible'] and sel['ca']['marcado'] == 'true', sel)
        titulo_ca = await texto_de(pag, '#titulo-perfiles')
        prueba('el título principal se traduce («Tria el teu perfil»)', titulo_ca.lower() == 'tria el teu perfil', titulo_ca)
        salto = await texto_de(pag, '.saltar-contenido')
        prueba('el enlace de salto se traduce («Saltar al contingut»)', salto.lower() == 'saltar al contingut', salto)
        cuerpo = norm(await pag.evaluate(JS_TEXTO_VISIBLE))
        prueba('«Crear un perfil nuevo» se traduce (perfil nou)', 'perfil nou' in cuerpo.lower() and 'Crear un perfil nuevo' not in cuerpo, cuerpo[:160])
        cob = await cobertura(pag)
        print('  cobertura observada: diccionario con %s entradas; %d de %d cadenas de la muestra ya no están en castellano%s'
              % (cob['diccionario'], cob['traducidas'], cob['total'], ('; quedan: ' + ', '.join(cob['quedan'])) if cob['quedan'] else ''))
        if 'aprende inteligencia artificial' in doc['titulo']:
            aviso('el título de la pestaña sigue en castellano', doc['titulo'])

        print('\n3. UNA MISIÓN EN CATALÀ')
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(300)
        await pag.evaluate('() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAlMapa(); irAMision(1); }')
        await pag.wait_for_timeout(600)
        titulo_mision = await texto_de(pag, '#titulo-mision-1')
        prueba('el título de la misión 1 se traduce («Missió 1: …», sin el castellano)',
               titulo_mision.startswith('Missió 1') and 'realmente' not in titulo_mision, titulo_mision)
        vista = norm(await pag.evaluate("() => document.querySelector('#vista-mision-1').textContent"))
        prueba('la teoría de la misión 1 se traduce (ya no dice «Sigue una receta de reglas fijas»)',
               'Sigue una receta de reglas fijas' not in vista, vista[:200])

        print('\n4. EL CATALÀ PERSISTE TRAS RECARGAR (sin parámetro en la dirección)')
        await pag.goto(url); await esperar_listo(pag)
        doc = await idioma_documento(pag); titulo_ca = await texto_de(pag, '#titulo-perfiles')
        prueba('al recargar sin ?idioma= sigue en catalán (lang y título)', doc['lang'].startswith('ca') and titulo_ca.lower() == 'tria el teu perfil', (doc, titulo_ca))

        print('\n4b. ?idioma= SIEMPRE MANDA SOBRE LO GUARDADO (casos 5 y 6)')
        await pag.goto(url + '?idioma=es'); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('?idioma=es gana al catalán guardado', doc['lang'].startswith('es'), doc)
        await pag.goto(url); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('y tras recargar sin parámetro sigue en castellano', doc['lang'].startswith('es'), doc)
        await pag.goto(url + '?idioma=ca'); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('?idioma=ca gana al castellano guardado', doc['lang'].startswith('ca'), doc)
        await pag.goto(url); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('y tras recargar sin parámetro sigue en catalán', doc['lang'].startswith('ca'), doc)

        print('\n5. AL VOLVER A CASTELLANO TODO SE RESTAURA')
        await pulsar_idioma(pag, 'es')
        doc = await idioma_documento(pag); titulo_es = await texto_de(pag, '#titulo-perfiles'); salto = await texto_de(pag, '.saltar-contenido')
        prueba('el lang vuelve a castellano y los textos clave también',
               doc['lang'].startswith('es') and titulo_es == 'Elige tu perfil' and salto == 'Saltar al contenido', (doc, titulo_es, salto))
        await pag.goto(url); await esperar_listo(pag)
        doc = await idioma_documento(pag)
        prueba('el castellano también persiste tras recargar sin parámetro', doc['lang'].startswith('es'), doc)
        infracciones = await pag.evaluate("() => window.__csp")
        prueba('index.html: sin infracciones CSP ni errores de página', not infracciones and not errores, (infracciones, errores[:2]))

        print('\n6. EL EXAMEN TAMBIÉN TIENE SELECTOR Y TRADUCE')
        await pag.goto(url_examen); await esperar_listo(pag, '#campo-nombre')
        doc = await idioma_documento(pag); sel = await selector_visible(pag)
        prueba('el examen abre en el idioma guardado (castellano) y su selector ES|CA se ve',
               doc['lang'].startswith('es') and sel['es']['visible'] and sel['ca']['visible'], (doc, sel))
        await pulsar_idioma(pag, 'ca')
        doc = await idioma_documento(pag)
        nombre = await texto_de(pag, 'label[for="campo-nombre"]'); curso = await texto_de(pag, 'label[for="campo-curso"]')
        empezar = await texto_de(pag, '#formulario-inicio button[type="submit"]')
        prueba('en el examen el lang pasa a catalán', doc['lang'].startswith('ca'), doc)
        prueba('las etiquetas del examen se traducen («Nom…», «Curs…»)',
               re.match(r'nom\b', nombre.lower()) and re.match(r'curs\b', curso.lower()), (nombre, curso))
        prueba('el botón de empezar el examen se traduce', empezar != 'Empezar examen' and 'examen' in empezar.lower(), empezar)
        await pag.goto(url_examen); await esperar_listo(pag, '#campo-nombre')
        doc = await idioma_documento(pag); nombre = await texto_de(pag, 'label[for="campo-nombre"]')
        prueba('el catalán del examen persiste tras recargar sin parámetro',
               doc['lang'].startswith('ca') and re.match(r'nom\b', nombre.lower()), (doc, nombre))
        await pulsar_idioma(pag, 'es')
        doc = await idioma_documento(pag); nombre = await texto_de(pag, 'label[for="campo-nombre"]')
        prueba('el examen vuelve a castellano con el selector', doc['lang'].startswith('es') and nombre.startswith('Nombre'), (doc, nombre))
        infracciones = await pag.evaluate("() => window.__csp")
        prueba('examen.html: sin infracciones CSP ni errores de página', not infracciones and not errores, (infracciones, errores[:2]))

        print('\n7. CAMBIAR DE IDIOMA EN EL EXAMEN DE BLOQUE AVISA ANTES (caso 21)')
        await pag.goto(url); await esperar_listo(pag)
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(300)
        await pag.evaluate('() => { almacen.ajustes.desbloquearTodo = true; abrirExamenDeBloque(1, 12345); }')
        await pag.wait_for_selector('#vista-examen:not([hidden])')
        await pag.click('#contenido-examen-bloque input[name="respuesta-examen"]')
        marcada = await pag.evaluate("() => document.querySelector('#contenido-examen-bloque input[name=\"respuesta-examen\"]:checked') !== null")
        aviso = await pulsar_idioma_con_aviso(pag, 'ca', aceptar=False)
        doc = await idioma_documento(pag)
        sigue = await pag.evaluate("() => ({ examen: !document.querySelector('#vista-examen').hidden, marcada: document.querySelector('#contenido-examen-bloque input[name=\"respuesta-examen\"]:checked') !== null })")
        prueba('con respuestas marcadas avisa en castellano y cancelar conserva idioma e intento',
               marcada and 'saldrás del examen de bloque' in aviso and doc['lang'].startswith('es') and sigue['examen'] and sigue['marcada'],
               (aviso, doc, sigue))
        aviso = await pulsar_idioma_con_aviso(pag, 'ca', aceptar=True)
        doc = await idioma_documento(pag)
        prueba('aceptar el aviso cambia a catalán', 'saldrás del examen de bloque' in aviso and doc['lang'].startswith('ca'), (aviso, doc))
        await pag.evaluate('() => { almacen.ajustes.desbloquearTodo = true; abrirExamenDeBloque(1); }')
        await pag.wait_for_selector('#vista-examen:not([hidden])')
        sigue = await pag.evaluate("() => ({ marcada: document.querySelector('#contenido-examen-bloque input[name=\"respuesta-examen\"]:checked') !== null, guardada: estadoJuego.examenEnCurso.elegidas[0] >= 0 })")
        prueba('al volver a entrar en catalán el intento sigue con su respuesta guardada', sigue['marcada'] and sigue['guardada'], sigue)
        aviso = await pulsar_idioma_con_aviso(pag, 'es', aceptar=False)
        doc = await idioma_documento(pag)
        sigue = await pag.evaluate("() => !document.querySelector('#vista-examen').hidden")
        prueba('en catalán avisa en catalán y cancelar conserva idioma e intento',
               "sortiràs de l'examen de bloc" in aviso and doc['lang'].startswith('ca') and sigue, (aviso, doc, sigue))
        aviso = await pulsar_idioma_con_aviso(pag, 'es', aceptar=True)
        doc = await idioma_documento(pag)
        prueba('aceptar el aviso en catalán vuelve a castellano (ES→CA→ES)',
               "sortiràs de l'examen de bloc" in aviso and doc['lang'].startswith('es'), (aviso, doc))
        await ctx.close(); await nav.close()
    return resumen()

import sys; sys.exit(0 if asyncio.run(principal()) else 1)
