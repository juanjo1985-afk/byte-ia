# -*- coding: utf-8 -*-
"""Accesibilidad y UX móvil automatizables (QA-08, VIS-02, ACC-01 a ACC-08).

Sin axe (no está en las dependencias fijadas): comprobaciones propias en
Chromium sobre las páginas ensambladas: jerarquía de encabezados sin saltos
ni vacíos, ningún aria-label en spans sin rol, objetivos táctiles >= 24 px
(principales >= 44), foco visible con teclado, tab stops hasta la misión 1
con perfil nuevo (<= 40), globo de Byte sin tapar los botones finales en
360x640 y 390x844, cabecera de 360 px sin desbordar, reflow de perfiles
(editor de avatar incluido) a 256 y 320 px en es y ca (caso 20), presupuesto de bytes de
cada página y flujo completo de la materia de prueba (UX-08) en es y ca.
No sustituye lector de pantalla ni dispositivos físicos (ACC-10, humano).
"""
import asyncio
import sys

from comun import RAIZ, aviso, opciones_lanzamiento, prueba, resumen
from comun_navegador import arrancar_servidor

# Presupuesto de bytes por página ensamblada (QA-08): si crece, se revisa.
PRESUPUESTO = {'index.html': 2_200_000, 'examen.html': 1_100_000,
               'materia-prueba.html': 60_000}

JS_ENCABEZADOS = """() => {
  const visibles = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
    .filter(e => e.getClientRects().length && !e.closest('[hidden]'));
  const niveles = visibles.map(e => Number(e.tagName[1]));
  const vacios = visibles.filter(e => !e.textContent.trim()).length;
  let saltos = 0;
  for (let i = 1; i < niveles.length; i++) {
    if (niveles[i] > niveles[i - 1] + 1) saltos++;
  }
  return { niveles, vacios, saltos };
}"""

JS_ARIA_SPANS = """() => [...document.querySelectorAll('span[aria-label]')]
  .filter(e => !e.getAttribute('role')).length"""

# WCAG 2.5.3 (ACC4-01): en un control con aria-label, el texto visible
# (sin símbolos) debe estar dentro del nombre accesible, para que quien
# usa control por voz pueda decir lo que ve.
JS_NOMBRE_VISIBLE = """() => {
  const limpiar = s => (s || '').toLowerCase()
    .replace(/[^\\p{L}\\p{N} ]/gu, ' ').replace(/\\s+/g, ' ').trim();
  return [...document.querySelectorAll('button[aria-label], a[aria-label], [role="button"][aria-label]')]
    .filter(e => e.getClientRects().length && !e.closest('[hidden]'))
    .map(e => ({ visible: limpiar(e.innerText), nombre: limpiar(e.getAttribute('aria-label')) }))
    .filter(c => c.visible.length >= 2 && !c.nombre.includes(c.visible))
    .slice(0, 8);
}"""

JS_OBJETIVOS = """() => {
  const visibles = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
    .filter(e => e.getClientRects().length && !e.closest('[hidden]') && !e.disabled && !e.classList.contains('oculto-visualmente'));
  const pequenos = visibles.map(e => {
    const r = e.getBoundingClientRect();
    return { texto: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40),
             ancho: Math.round(r.width), alto: Math.round(r.height) };
  }).filter(o => o.ancho < 24 || o.alto < 24);
  return { total: visibles.length, pequenos: pequenos.slice(0, 8) };
}"""


# Reflow (caso 20, UX4-01): ningún elemento visible de perfiles se sale
# del ancho de la ventana a 256/320 px (antes +43 px a 256 en el editor).
JS_REFLOW = """() => {
  const vw = window.innerWidth;
  const fuera = [...document.querySelectorAll('#vista-perfiles *')]
    .filter(e => e.getClientRects().length && !e.closest('[hidden]'))
    .map(e => { const r = e.getBoundingClientRect();
      return { clase: (e.className.baseVal ?? e.className ?? '').toString().slice(0, 40),
               left: Math.round(r.left), right: Math.round(r.right) }; })
    .filter(o => o.right > vw + 1 || o.left < -1)
    .slice(0, 6);
  return { ancho: document.documentElement.scrollWidth, ventana: vw, fuera };
}"""


async def comprobar_pagina(pag, nombre):
    """Encabezados, aria-label en spans y objetivos de la vista actual."""
    enc = await pag.evaluate(JS_ENCABEZADOS)
    prueba(nombre + ': encabezados sin saltos de nivel', enc['saltos'] == 0, enc)
    prueba(nombre + ': un solo H1 visible y es el primero (caso 19)',
           enc['niveles'][:1] == [1] and enc['niveles'].count(1) == 1, enc)
    prueba(nombre + ': sin encabezados vacíos', enc['vacios'] == 0, enc)
    prueba(nombre + ': sin aria-label en spans sin rol (ACC-02)',
           await pag.evaluate(JS_ARIA_SPANS) == 0)
    desajustes = await pag.evaluate(JS_NOMBRE_VISIBLE)
    prueba(nombre + ': nombre accesible contiene el texto visible (2.5.3, ACC4-01)',
           not desajustes, desajustes)
    obj = await pag.evaluate(JS_OBJETIVOS)
    prueba(nombre + ': objetivos visibles >= 24 px', not obj['pequenos'], obj)


async def principal():
    """Ejecuta las comprobaciones en Chromium; omite con aviso sin Playwright."""
    for nombre, limite in PRESUPUESTO.items():
        ruta = RAIZ / nombre
        prueba(nombre + ' dentro del presupuesto de bytes (%d)' % limite,
               ruta.is_file() and ruta.stat().st_size <= limite,
               ruta.stat().st_size if ruta.is_file() else 'no existe')
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        aviso('Playwright no está instalado: se omite la parte de navegador')
        return
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        # --- Perfil nuevo: tab stops hasta la misión 1 y foco visible ---
        ctx = await nav.new_context(viewport={'width': 360, 'height': 640})
        pag = await ctx.new_page()
        errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto((RAIZ / 'index.html').as_uri())
        await pag.wait_for_selector('#vista-perfiles:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'perfiles 360px')
        cabecera = await pag.evaluate(
            "() => ({ ancho: document.documentElement.scrollWidth,"
            " ventana: window.innerWidth })")
        prueba('cabecera/página 360 px sin desbordamiento horizontal',
               cabecera['ancho'] <= cabecera['ventana'] + 1, cabecera)
        # Crear perfil y entrar al mapa solo con teclado contando tab stops.
        await pag.fill('#campo-nuevo-nombre', 'Ana')
        await pag.click('#boton-crear-perfil')
        await pag.wait_for_selector('#vista-mapa:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'mapa 360px')
        tabs = 0
        alcanzado = False
        for _ in range(60):
            await pag.keyboard.press('Tab')
            tabs += 1
            alcanzado = await pag.evaluate(
                "() => { const e = document.activeElement;"
                " return !!e && (e.dataset.mision === '1' ||"
                " /misi/i.test(e.textContent || '') &&"
                " (e.textContent || '').includes('1')); }")
            if alcanzado:
                break
        prueba('misión 1 alcanzable con teclado en <= 40 tab stops (perfil nuevo)',
               alcanzado and tabs <= 40, tabs)
        foco = await pag.evaluate(
            "() => { const e = document.activeElement;"
            " const s = getComputedStyle(e);"
            " return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; }")
        prueba('foco visible al navegar con teclado', foco)
        # Globo de Byte: no tapa los botones finales tras hacer scroll.
        await pag.evaluate("() => { if (typeof mostrarGlobo === 'function') mostrarGlobo(); }")
        for ancho, alto in ((360, 640), (390, 844)):
            await pag.set_viewport_size({'width': ancho, 'height': alto})
            await pag.evaluate('window.scrollTo(0, document.body.scrollHeight)')
            await pag.wait_for_function(
                "() => window.scrollY + window.innerHeight >= document.body.scrollHeight - 2",
                timeout=5000)
            tapado = await pag.evaluate(r"""() => {
              const globo = document.querySelector('.asistente-globo:not([hidden])');
              if (!globo) return 'sin-globo';
              const g = globo.getBoundingClientRect();
              const botones = [...document.querySelectorAll('#vista-mapa button, #vista-mapa a')]
                .filter(e => e.getClientRects().length);
              const ultimo = botones[botones.length - 1];
              if (!ultimo) return 'sin-botones';
              const b = ultimo.getBoundingClientRect();
              const solapa = b.top < g.bottom && b.bottom > g.top &&
                             b.left < g.right && b.right > g.left;
              return solapa ? 'tapado' : 'libre';
            }""")
            prueba('globo no tapa el último botón del mapa en %dx%d (VIS-02)'
                   % (ancho, alto), tapado in ('libre', 'sin-globo'), tapado)
        # --- Misión, reto y rápido (caso 19): jerarquía en la vista real ---
        await pag.click('button[data-accion="ir-mision"][data-numero="1"]')
        await pag.wait_for_selector('#vista-mision-1:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'misión 1')
        await pag.click('#vista-mision-1 button[data-accion="ir-mapa"]')
        await pag.wait_for_selector('#vista-mapa:not([hidden])', timeout=10000)
        await pag.click('button[data-accion="ir-reto"]')
        await pag.wait_for_selector('#vista-reto:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'reto del día')
        await pag.click('#vista-reto button[data-accion="ir-mapa"]')
        await pag.wait_for_selector('#vista-mapa:not([hidden])', timeout=10000)
        await pag.click('button[data-accion="ir-rapido"]')
        await pag.wait_for_selector('#vista-rapido:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'modo rápido')
        prueba('index.html sin errores de página', not errores, errores[:2])
        await ctx.close()
        # --- Misión en catalán (caso 19) ---
        ctx = await nav.new_context(viewport={'width': 360, 'height': 640})
        pag = await ctx.new_page()
        errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(arrancar_servidor() + '?idioma=ca')
        await pag.wait_for_selector('#vista-perfiles:not([hidden])', timeout=10000)
        await pag.fill('#campo-nuevo-nombre', 'Anna')
        await pag.click('#boton-crear-perfil')
        await pag.wait_for_selector('#vista-mapa:not([hidden])', timeout=10000)
        await pag.click('button[data-accion="ir-mision"][data-numero="1"]')
        await pag.wait_for_selector('#vista-mision-1:not([hidden])', timeout=10000)
        await comprobar_pagina(pag, 'missió 1 (ca)')
        prueba('index.html en catalán sin errores de página', not errores, errores[:2])
        await ctx.close()
        # --- Examen ---
        ctx = await nav.new_context(viewport={'width': 360, 'height': 640})
        pag = await ctx.new_page()
        await pag.goto((RAIZ / 'examen.html').as_uri())
        await pag.wait_for_selector('#campo-nombre', timeout=10000)
        await comprobar_pagina(pag, 'examen 360px')
        await ctx.close()
        # --- Reflow perfiles/avatar 256 y 320 px, es y ca (caso 20) ---
        for idioma in ('es', 'ca'):
            for ancho in (256, 320):
                ctx = await nav.new_context(
                    viewport={'width': ancho, 'height': 640})
                pag = await ctx.new_page()
                await pag.goto(arrancar_servidor() + '?idioma=ca' if idioma == 'ca'
                               else (RAIZ / 'index.html').as_uri())
                await pag.wait_for_selector('#vista-perfiles:not([hidden])',
                                            timeout=10000)
                # Piezas desplegadas: también deben caber.
                await pag.evaluate(
                    "() => document.querySelectorAll("
                    "'#vista-perfiles details').forEach(d => { d.open = true; })")
                reflow = await pag.evaluate(JS_REFLOW)
                prueba('perfiles %s %d px sin desborde horizontal (caso 20)'
                       % (idioma, ancho),
                       reflow['ancho'] <= reflow['ventana'] + 1
                       and not reflow['fuera'], reflow)
                await ctx.close()

        # --- Auditoría fases 0-7: táctil/teclado (11), Escape (12),
        # movimiento reducido (14) y contraste claro/oscuro (15) ---
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844},
                                    has_touch=True, is_mobile=True)
        pag = await ctx.new_page()
        errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto((RAIZ / 'index.html').as_uri())
        await pag.wait_for_selector('#vista-perfiles:not([hidden])', timeout=10000)
        principales = await pag.evaluate("""() => [...document.querySelectorAll(
          '#boton-crear-perfil, .boton-idioma, #asistente-orbe')]
          .filter(e => e.getClientRects().length)
          .map(e => { const r = e.getBoundingClientRect();
            return { id: e.id || e.textContent.trim(), alto: Math.round(r.height) }; })""")
        prueba('acciones principales táctiles >= 44 px de alto (caso 11)',
               principales and all(o['alto'] >= 44 for o in principales), principales)
        # Teclado virtual: la ventana se encoge; campo y botón siguen alcanzables.
        await pag.focus('#campo-nuevo-nombre')
        await pag.set_viewport_size({'width': 390, 'height': 480})
        await pag.evaluate(
            "() => document.getElementById('boton-crear-perfil')"
            ".scrollIntoView({block: 'center'})")
        await pag.wait_for_timeout(800)  # desplazamiento suave
        alcanzable = await pag.evaluate("""() => {
          const r = document.getElementById('boton-crear-perfil').getBoundingClientRect();
          return r.top >= 0 && r.bottom <= window.innerHeight; }""")
        prueba('con teclado virtual (ventana encogida) el botón sigue alcanzable (caso 11)',
               alcanzable)
        await pag.set_viewport_size({'width': 390, 'height': 844})
        await pag.fill('#campo-nuevo-nombre', 'Teclado')
        await pag.click('#boton-crear-perfil')
        await pag.wait_for_selector('#vista-mapa:not([hidden])', timeout=10000)
        for llamada, ventana in (('abrirAjustes()', 'ventana-ajustes'),
                                 ('abrirEditorAvatar()', 'ventana-avatar'),
                                 ("abrirGlosario('')", 'ventana-glosario'),
                                 ('abrirPrivacidad()', 'ventana-privacidad'),
                                 ('abrirFamilias()', 'ventana-familias'),
                                 ('abrirCompartir()', 'ventana-compartir'),
                                 ("abrirHerramientas('datos')", 'ventana-herramientas')):
            await pag.evaluate('() => { %s }' % llamada)
            await pag.wait_for_selector('#%s[open]' % ventana, timeout=5000)
            await pag.keyboard.press('Escape')
            await pag.wait_for_timeout(200)
            cerrado = await pag.evaluate(
                "(id) => !document.getElementById(id).open", ventana)
            prueba('Escape cierra %s (caso 12)' % ventana, cerrado)
        await pag.evaluate('() => abrirChat()')
        await pag.wait_for_selector('#chat-panel:not([hidden])', timeout=5000)
        await pag.keyboard.press('Escape')
        await pag.wait_for_timeout(200)
        prueba('Escape cierra el chat (caso 12)',
               await pag.evaluate("() => document.getElementById('chat-panel').hidden"))
        movimiento = await pag.evaluate("""() => {
          document.documentElement.setAttribute('data-movimiento', 'reducido');
          const s = getComputedStyle(document.querySelector('.asistente-orbe'));
          return { animacion: s.animationDuration, transicion: s.transitionDuration }; }""")
        prueba('movimiento reducido atenúa animación y transición (caso 14)',
               movimiento['animacion'] in ('0.01ms', '0s', '1e-05s')
               or movimiento['transicion'] in ('0.01ms', '0s', '1e-05s'), movimiento)
        contraste = await pag.evaluate(r"""() => {
          const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
          const lum = (c) => { const [r, g, b] = rgb(c).map((v) => {
              v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
            return (x + 0.05) / (y + 0.05); };
          const salida = {};
          for (const tema of ['claro', 'oscuro']) {
            document.documentElement.setAttribute('data-tema', tema);
            const cuerpo = getComputedStyle(document.body);
            const boton = getComputedStyle(document.querySelector('.boton-primario'));
            salida[tema] = { cuerpo: ratio(cuerpo.color, cuerpo.backgroundColor),
                             boton: ratio(boton.color, boton.backgroundColor) };
          }
          return salida; }""")
        prueba('contraste texto/fondo >= 4.5 en claro y oscuro (caso 15)',
               all(v['cuerpo'] >= 4.5 and v['boton'] >= 4.5
                   for v in contraste.values()), contraste)
        prueba('sección teclado/Escape/contraste sin errores de página',
               not errores, errores[:2])
        await ctx.close()
        # --- Materia de prueba (UX-08): flujo completo es + selector ca ---
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844})
        pag = await ctx.new_page()
        errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(arrancar_servidor().replace('index.html', 'materia-prueba.html'))
        await pag.wait_for_selector('.tarjeta-mision-materia button', timeout=10000)
        await comprobar_pagina(pag, 'materia de prueba')
        prueba('materia de prueba: título desde el manifiesto',
               'Materia de prueba' in await pag.title(), await pag.title())
        # Misión 1 (tarjetas): 4 par, 7 impar, 10 par.
        await pag.locator('.tarjeta-mision-materia button').first.click()
        for categoria in ('Par', 'Impar', 'Par'):
            await pag.click('.opcion-materia:text-is("%s")' % categoria)
        await pag.wait_for_function(
            "() => document.querySelector('.aviso-materia').textContent.includes('completada')",
            timeout=5000)
        await pag.click('button:text-is("Volver a las misiones")')
        # Misión 2 (elecciones): 2+3=5, 4+4=8.
        await pag.locator('.tarjeta-mision-materia button').nth(1).click()
        for respuesta in ('5', '8'):
            await pag.click('.opcion-materia:text-is("%s")' % respuesta)
        await pag.wait_for_function(
            "() => document.querySelector('.aviso-materia').textContent.includes('completada')",
            timeout=5000)
        await pag.click('button:text-is("Volver a las misiones")')
        await pag.click('button:text-is("Examen de la materia")')
        await pag.wait_for_selector('.examen-materia', timeout=5000)
        await pag.locator('.pregunta-materia-examen').nth(0).locator(
            '.opcion-examen-materia', has_text='6').click()
        await pag.locator('.pregunta-materia-examen').nth(1).locator(
            '.opcion-examen-materia', has_text='5').click()
        await pag.click('button:text-is("Entregar examen")')
        await pag.wait_for_function(
            "() => document.querySelector('.aviso-materia').textContent.includes('2 de 2')",
            timeout=5000)
        await pag.click('button:text-is("Volver a las misiones")')
        prueba('materia de prueba: diploma tras aprobar el examen',
               await pag.locator('h2', has_text='Diploma').count() >= 1)
        await pag.click('[data-idioma-opcion="ca"]')
        await pag.wait_for_function(
            "() => document.documentElement.lang === 'ca'", timeout=10000)
        prueba('materia de prueba: selector ES|CA cambia a catalán',
               'Matèria de prova' in await pag.title(), await pag.title())
        prueba('materia de prueba sin errores de página', not errores, errores[:2])
        await ctx.close()
        await nav.close()


if __name__ == '__main__':
    asyncio.run(principal())
    sys.exit(0 if resumen() else 1)
