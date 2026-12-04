"""Pruebas de «Texto cómodo» y «Menos movimiento», de las órdenes de Byte para cambiarlos, del funcionamiento sin almacenamiento y de la maquetación con letra grande."""
import asyncio
from comun import *

JS_DESBORDE = """() => { const a = document.documentElement.clientWidth; const m = [];
  document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!r.width || !r.height || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('svg') || e.closest('.confeti') || e.closest('dialog:not([open])') || e.closest('.chat-sugerencias') || e.closest('.asistente')) return;
    if (r.right > a + 1 || r.left < -1) m.push(e.tagName.toLowerCase() + '.' + (e.className.baseVal || e.className).toString().split(' ')[0] + ' [' + Math.round(r.left) + '→' + Math.round(r.right) + ']'); });
  return { scroll: document.documentElement.scrollWidth - a, m: m.slice(0, 4) }; }"""

# Abre los ajustes, cambia «Texto cómodo» y/o «Menos movimiento» y guarda.
async def guardar_ajustes(pag, comodo=None, movimiento=None):
    await pag.click('#heroe-jugador button:has-text("Ajustes")'); await pag.wait_for_selector('#ventana-ajustes[open]')
    if comodo is not None: await pag.set_checked('#casilla-comodo', comodo)
    if movimiento is not None: await pag.set_checked('#casilla-movimiento', movimiento)
    await pag.click('#boton-guardar-ajustes'); await pag.wait_for_timeout(250)

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. TEXTO CÓMODO')
        contexto, pag, errores_pagina = await abrir(nav, estado())
        await pag.click('#heroe-jugador button:has-text("Ajustes")'); await pag.wait_for_selector('#ventana-ajustes[open]')
        prueba('Ajustes tiene las dos casillas nuevas, sin marcar', await pag.is_checked('#casilla-comodo') is False and await pag.is_checked('#casilla-movimiento') is False)
        t = await pag.inner_text('#ventana-ajustes')
        prueba('con su explicación («valen para todo el dispositivo»)', 'Texto cómodo' in t and 'Menos movimiento' in t and 'todo el dispositivo' in t, t[:160])
        await pag.keyboard.press('Escape')
        antes = await pag.evaluate("() => { const b = getComputedStyle(document.body); const h = getComputedStyle(document.querySelector('.heroe-saludo')); return { fuente: b.fontSize, interlineado: b.lineHeight, titulos: h.fontFamily, cuerpo: b.fontFamily }; }")
        await guardar_ajustes(pag, comodo=True)
        despues = await pag.evaluate("() => { const b = getComputedStyle(document.body); const h = getComputedStyle(document.querySelector('.heroe-saludo')); return { atributo: document.documentElement.getAttribute('data-texto'), fuente: parseFloat(b.fontSize), interlineado: parseFloat(b.lineHeight), letras: parseFloat(b.letterSpacing), palabras: parseFloat(b.wordSpacing), titulos: h.fontFamily, cuerpo: b.fontFamily }; }")
        prueba('al guardar, la página pasa a «texto cómodo»', despues['atributo'] == 'comodo')
        prueba('el interlineado pasa a ser de al menos 1,8 veces la letra', despues['interlineado'] / despues['fuente'] >= 1.8, despues)
        prueba('hay más espacio entre letras y entre palabras', despues['letras'] > 0 and despues['palabras'] > 0, despues)
        prueba('los títulos dejan la tipografía decorativa y usan la misma sencilla que el texto', despues['titulos'] == despues['cuerpo'] and antes['titulos'] != antes['cuerpo'], (antes, despues))
        guardado = await pag.evaluate("JSON.parse(localStorage.getItem('chispa-ia-comodidad'))")
        prueba('se guarda en el dispositivo', guardado == {'texto': True, 'movimiento': False}, guardado)
        await pag.goto(URL, wait_until='domcontentloaded')
        prueba('al recargar, la comodidad está aplicada ya antes de arrancar la app (sin parpadeo)', await pag.evaluate("document.documentElement.getAttribute('data-texto')") == 'comodo')
        await pag.wait_for_timeout(300)
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await guardar_ajustes(pag, comodo=False)
        prueba('se puede volver a desactivar', await pag.evaluate("document.documentElement.hasAttribute('data-texto')") is False and await pag.evaluate("JSON.parse(localStorage.getItem('chispa-ia-comodidad')).texto") is False)
        await contexto.close()

        print('\n2. MENOS MOVIMIENTO')
        contexto, pag, errores_pagina = await abrir(nav, estado())
        prueba('de partida, el orbe se anima y Byte «escribe»', await pag.evaluate("() => parseFloat(getComputedStyle(document.querySelector('.orbe-giro')).animationDuration) > 1 && !prefiereMenosMovimiento()"))
        await pag.evaluate("lanzarConfeti(30)"); prueba('y el confeti sale', await pag.locator('.confeti span').count() == 30)
        await pag.evaluate("document.querySelectorAll('.confeti').forEach(e => e.remove())")
        await guardar_ajustes(pag, movimiento=True)
        r = await pag.evaluate("() => ({ atributo: document.documentElement.getAttribute('data-movimiento'), orbe: parseFloat(getComputedStyle(document.querySelector('.orbe-giro')).animationDuration), reduce: prefiereMenosMovimiento(), transicion: parseFloat(getComputedStyle(document.querySelector('.boton')).transitionDuration) })")
        prueba('al guardar, las animaciones y transiciones quedan prácticamente a cero', r['atributo'] == 'reducido' and r['orbe'] < 0.001 and r['transicion'] < 0.001 and r['reduce'] is True, r)
        await pag.evaluate("lanzarConfeti(30)"); prueba('el confeti ya no sale', await pag.locator('.confeti span').count() == 0)
        await abrir_chat(pag); antes = await pag.evaluate("document.querySelectorAll('#chat-mensajes li').length")
        await pag.fill('#chat-campo', 'hola'); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(60)
        r = await pag.evaluate("() => ({ n: document.querySelectorAll('#chat-mensajes li').length, escribiendo: document.querySelectorAll('.mensaje-escribiendo').length })")
        prueba('Byte contesta al instante, sin «escribiendo…»', r['n'] == antes + 2 and r['escribiendo'] == 0, r)
        await pag.keyboard.press('Escape')
        guardado = await pag.evaluate("JSON.parse(localStorage.getItem('chispa-ia-comodidad'))")
        prueba('se guarda en el dispositivo', guardado == {'texto': False, 'movimiento': True}, guardado)
        await pag.goto(URL, wait_until='domcontentloaded')
        prueba('al recargar sigue aplicado antes de arrancar', await pag.evaluate("document.documentElement.getAttribute('data-movimiento')") == 'reducido')
        await contexto.close()

        print('\n3. BYTE CAMBIA LOS AJUSTES DE LECTURA')
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        r = await preguntar(pag, 'activa el texto comodo'); await pag.wait_for_timeout(500)
        prueba('«activa el texto cómodo» lo enciende', 'Texto cómodo activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-texto')") == 'comodo', r)
        r = await preguntar(pag, 'quita las animaciones'); await pag.wait_for_timeout(500)
        prueba('«quita las animaciones» activa menos movimiento', 'Menos movimiento activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-movimiento')") == 'reducido', r)
        r = await preguntar(pag, 'desactiva el texto comodo'); await pag.wait_for_timeout(500)
        prueba('«desactiva el texto cómodo» lo apaga', 'desactivado' in r and not await pag.evaluate("document.documentElement.hasAttribute('data-texto')"), r)
        r = await preguntar(pag, 'activa las animaciones'); await pag.wait_for_timeout(500)
        prueba('«activa las animaciones» las vuelve a poner (apaga «menos movimiento»)', 'Menos movimiento desactivado' in r and not await pag.evaluate("document.documentElement.hasAttribute('data-movimiento')"), r)
        r = await preguntar(pag, 'sin confeti'); await pag.wait_for_timeout(500)
        prueba('«sin confeti» activa menos movimiento', 'Menos movimiento activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-movimiento')") == 'reducido', r)
        r = await preguntar(pag, 'pon menos movimiento'); await pag.wait_for_timeout(500)
        prueba('«pon menos movimiento» lo deja activado', 'Menos movimiento activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-movimiento')") == 'reducido', r)
        r = await preguntar(pag, 'quita menos movimiento'); await pag.wait_for_timeout(500)
        prueba('«quita menos movimiento» lo desactiva (aquí la orden va sobre el propio ajuste)', 'Menos movimiento desactivado' in r and not await pag.evaluate("document.documentElement.hasAttribute('data-movimiento')"), r)
        r = await preguntar(pag, 'cambia las animaciones'); await pag.wait_for_timeout(500)
        prueba('«cambia las animaciones» alterna el ajuste', 'Menos movimiento activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-movimiento')") == 'reducido', r)
        await contexto.close()
        contexto, pag, errores_pagina = await abrir(nav); await abrir_chat(pag)
        r = await preguntar(pag, 'activa el texto comodo'); await pag.wait_for_timeout(500)
        prueba('esos dos ajustes valen aunque no haya perfil elegido', 'activado' in r and await pag.evaluate("document.documentElement.getAttribute('data-texto')") == 'comodo', r)
        await contexto.close()

        print('\n4. SIN ALMACENAMIENTO')
        contexto = await nav.new_context(viewport={'width': 390, 'height': 844}); await contexto.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqueado', 'SecurityError'); } });")
        pag = await contexto.new_page(); errores = []; pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(URL); await pag.fill('#campo-nuevo-nombre', 'Eva'); await pag.click('#boton-crear-perfil'); await guardar_ajustes(pag, comodo=True, movimiento=True)
        prueba('con el almacenamiento bloqueado, los ajustes de lectura funcionan en la visita y no dan error', await pag.evaluate("document.documentElement.getAttribute('data-texto')") == 'comodo' and not errores, errores)
        await contexto.close()

        print('\n5. MAQUETACIÓN CON TEXTO CÓMODO (letra grande y pantallas pequeñas)')
        for ancho, alto, zoom in [(320, 568, '100%'), (390, 844, '100%'), (390, 844, '200%')]:
            contexto, pag, errores_pagina = await abrir(nav, dict(estado(16), ajustes={'desbloquearTodo': True}), ancho, alto)
            await pag.evaluate("() => { document.documentElement.setAttribute('data-texto', 'comodo'); }")
            await pag.evaluate(f"document.documentElement.style.fontSize = '{zoom}'")
            problemas = []
            # Mide los desbordes de la pantalla actual y anota los problemas con su nombre.
            async def medir(n):
                d = await pag.evaluate(JS_DESBORDE)
                if d['scroll'] > 0 or d['m']: problemas.append((n, d))
            await medir('mapa')
            for n in [1, 7, 10]:
                await pag.evaluate(f"irAMision({n})"); await pag.click(f'#vista-mision-{n} summary'); await medir(f'misión {n}'); await pag.evaluate("irAlMapa()")
            for b in ['Glosario', 'Ajustes', 'Compartir', 'Mi avatar']:
                await pag.click(f'#heroe-jugador button:has-text("{b}")'); await pag.wait_for_timeout(150); await medir(b); await pag.keyboard.press('Escape')
            for pestana in ['datos', 'prompts', 'bulos', 'repaso']:
                await pag.evaluate(f"abrirHerramientas('{pestana}')"); await medir('herramientas ' + pestana); await pag.keyboard.press('Escape')
            await pag.click('.pie-pagina [data-accion="abrir-privacidad"]'); await medir('privacidad'); await pag.keyboard.press('Escape')
            prueba(f'{ancho}×{alto} con letra {zoom} y texto cómodo: sin desbordes', not problemas, problemas)
            await contexto.close()
        await nav.close()
asyncio.run(principal()); resumen()
