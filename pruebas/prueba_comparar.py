# -*- coding: utf-8 -*-
"""Pruebas del mapa de IA ampliado (modelos abiertos y agentes), del duelo de las inteligencias y del punto de control de 6 de 8."""
import asyncio
from playwright.async_api import async_playwright
from comun import *


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        peticiones = []; pag.on('request', lambda r: peticiones.append(r.url))

        print('\n1. MAPA DE LAS IA: MODELOS ABIERTOS Y AGENTES')
        m = await pag.evaluate("() => ({ categorias: listaCategoriasIA.map(c => c.id), huecas: listaCategoriasIA.filter(c => !listaHerramientasIA.some(h => h.categoria === c.id)).map(c => c.id), "
                               "sinCampos: listaHerramientasIA.filter(h => !(h.nombre && h.sirve && h.ojo && h.edad && h.empresa)).map(h => h.nombre), rondasIntactas: listaRondasHerramientas.length })")
        prueba('hay 8 categorías, entre ellas «abiertos» y «agentes»', len(m['categorias']) == 8 and 'abiertos' in m['categorias'] and 'agentes' in m['categorias'], m)
        prueba('todas las categorías tienen al menos una herramienta', not m['huecas'], m)
        prueba('todas las herramientas traen qué hacen, qué vigilar, empresa y edad', not m['sinCampos'], m)
        prueba('Hugging Face queda en modelos abiertos y avisa de que cualquiera sube cosas', await pag.evaluate("(() => { const h = listaHerramientasIA.find(x => x.nombre === 'Hugging Face'); return h.categoria === 'abiertos' && /cualquiera puede subir/i.test(h.ojo); })()"))
        await pag.evaluate("irAMision(10)"); await pag.wait_for_selector('#vista-mision-10:not([hidden])')
        texto = await pag.evaluate("document.getElementById('vista-mision-10').textContent")
        prueba('la misión 10 muestra los botones «Modelos abiertos» y «Agentes»', 'Modelos abiertos' in texto and 'Agentes' in texto, texto[:120])
        await pag.click('#vista-mision-10 button:has-text("Modelos abiertos")'); await pag.wait_for_timeout(150)
        abiertos = await pag.inner_text('#vista-mision-10')
        prueba('al elegir «Modelos abiertos» aparece Hugging Face con lo que hay que vigilar', 'Hugging Face' in abiertos and 'Cualquiera puede subir' in abiertos, abiertos[-300:])

        print('\n2. DUELO DE LAS INTELIGENCIAS (LÓGICA)')
        d = await pag.evaluate("() => ({ n: DUELOS_DE_IA.length, bien: DUELOS_DE_IA.every(x => x.respuestas.length === 3 && x.respuestas.filter(r => r.mejor).length === 1 && x.afirmaciones.length === 3 && x.afirmaciones.some(a => a.comprobar) && x.afirmaciones.some(a => !a.comprobar) && x.respuestas.every(r => r.nota)), "
                               "perfecto: valorarDuelo(DUELOS_DE_IA[0], 'A', [1, 2]), fallo: valorarDuelo(DUELOS_DE_IA[0], 'B', [0]), vacio: valorarDuelo(DUELOS_DE_IA[0], undefined, undefined) })")
        prueba('hay 3 retos bien formados: 3 respuestas con una sola mejor y afirmaciones para comprobar', d['n'] == 3 and d['bien'], d)
        prueba('elegir la mejor y marcar las dudosas lo da todo por bueno', d['perfecto']['todoBien'] and d['perfecto']['bien'] == [1, 2], d['perfecto'])
        prueba('elegir una mala y marcar de más se detecta', not d['fallo']['elegidaBien'] and d['fallo']['deMas'] == [0] and d['fallo']['faltan'] == [1, 2], d['fallo'])
        prueba('sin responder nada no da error y no cuenta como bien', not d['vacio']['todoBien'] and d['vacio']['faltan'] == [1, 2], d['vacio'])

        print('\n3. DUELO DE LAS INTELIGENCIAS (PANTALLA)')
        await pag.evaluate("abrirHerramientas('duelo')"); await pag.wait_for_selector('#panel-herramienta fieldset')
        prueba('la pestaña «Comparar IA» está elegida y avisa de que las respuestas no son de ninguna IA real', await pag.get_attribute('#pestanas-herramientas button:has-text("Comparar IA")', 'aria-pressed') == 'true' and 'no son de ninguna IA real' in await pag.inner_text('#panel-herramienta'))
        panel = await pag.inner_text('#panel-herramienta')
        prueba('se ven tres respuestas, Modelo A, B y C', all(f'Modelo {x}:' in panel for x in 'ABC'))
        await pag.click('#panel-herramienta button:has-text("Comprobar mi análisis")')
        prueba('sin elegir modelo pide elegir primero', 'Elige primero' in await pag.inner_text('#panel-herramienta .resultado-herramienta'))
        await pag.check('input[name="duelo-mejor"][value="A"]'); await pag.check('input[name="duelo-comprobar"][value="1"]'); await pag.check('input[name="duelo-comprobar"][value="2"]')
        await pag.click('#panel-herramienta button:has-text("Comprobar mi análisis")')
        zona = await pag.inner_text('#panel-herramienta .resultado-herramienta')
        prueba('con el análisis correcto todo sale en verde y llega el mensaje final', await pag.locator('#panel-herramienta .retroalimentacion-mal').count() == 0 and 'qué IA es la mejor' in zona, zona[:160])
        await pag.click('#panel-herramienta button:has-text("Reto 2")'); await pag.wait_for_timeout(100)
        prueba('se puede pasar al reto 2 y cambia la pregunta', 'huesos' in await pag.inner_text('#panel-herramienta'))
        await pag.check('input[name="duelo-mejor"][value="B"]'); await pag.click('#panel-herramienta button:has-text("Comprobar mi análisis")')
        prueba('elegir una respuesta mala se marca y se explica cuál era la mejor', await pag.locator('#panel-herramienta .retroalimentacion-mal').count() >= 1 and 'Modelo A' in await pag.inner_text('#panel-herramienta .resultado-herramienta'))

        print('\n4. PUNTO DE CONTROL: 6 DE 8')
        c = await pag.evaluate("() => ({ aprobar: ACIERTOS_PARA_APROBAR, de: PREGUNTAS_POR_EXAMEN })")
        prueba('se aprueba con 6 de 8', c['aprobar'] == 6 and c['de'] == 8, c)
        await pag.evaluate("cerrarDialogo('ventana-herramientas')")
        datos = estado(12); datos['perfiles'][0]['examenes'] = {}
        ctx2, pag2, err2 = await abrir(nav, datos, 1366, 900)
        tarjeta = await pag2.inner_text('[data-examen-etapa="1"]')
        prueba('la tarjeta del examen dice que se aprueba con 6 de 8 aciertos', 'con 6 de 8' in tarjeta, tarjeta[:240])
        await ctx2.close()

        print('\n5. PRIVACIDAD Y ERRORES')
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('el duelo y el mapa nuevo no piden nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close(); await nav.close()
    resumen()


asyncio.run(principal())
