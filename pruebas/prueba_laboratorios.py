# -*- coding: utf-8 -*-
"""Pruebas de los laboratorios (misiones 24, 31, 34 y 36): experimentos con resultados escritos a mano, conclusión y estrellas."""
import asyncio
from playwright.async_api import async_playwright
from comun import *

LABORATORIOS = [24, 26, 28, 30, 31, 34, 36, 38, 39]


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        peticiones = []; pag.on('request', lambda r: peticiones.append(r.url))

        print('\n1. LOS DATOS ESTÁN BIEN FORMADOS')
        d = await pag.evaluate("""() => [24, 26, 28, 30, 31, 34, 36, 38, 39].map(n => { const l = window['laboratorioMision' + n] || eval('laboratorioMision' + n); return {
            n, opciones: l.variable.opciones.length, minimo: l.minimoPruebas, conclusiones: l.conclusion.opciones.length, buenas: l.conclusion.opciones.filter(o => o.correcta).length,
            comentarios: l.conclusion.opciones.every(o => o.comentario && o.comentario.length > 20), barrasOk: l.variable.opciones.every(o => o.resultado.barras.every(b => b.valor >= 0 && b.valor <= 100)),
            textos: l.variable.opciones.every(o => o.resultado.texto && o.resultado.medida), aviso: /simulaci|escritos a mano/i.test(l.aviso) }; })""")
        prueba('hay 9 laboratorios con al menos 3 opciones y 4 conclusiones (una sola buena)', all(x['opciones'] >= 3 and x['conclusiones'] == 4 and x['buenas'] == 1 for x in d), d)
        prueba('cada laboratorio exige probar entre 2 y todas sus opciones antes de concluir', all(2 <= x['minimo'] <= x['opciones'] for x in d), d)
        prueba('todas las conclusiones explican por qué y las barras van de 0 a 100', all(x['comentarios'] and x['barrasOk'] and x['textos'] for x in d), d)
        prueba('todos avisan de que son simulaciones con resultados escritos a mano', all(x['aviso'] for x in d), d)

        print('\n2. EL EXPERIMENTO DE LA MISIÓN 24, PASO A PASO')
        await pag.evaluate('irAMision(24)'); await pag.wait_for_selector('#vista-mision-24:not([hidden])')
        raiz = '#juego-mision-24'
        prueba('al empezar, «Probar esto» está desactivado y no se ve ninguna conclusión', await pag.is_disabled(f'{raiz} [data-lab-probar]') and await pag.locator(f'{raiz} [data-lab-conclusion]').count() == 0)
        await pag.click(f'{raiz} [data-lab-opcion="a"]'); await pag.click(f'{raiz} [data-lab-probar]')
        prueba('tras una prueba aparece su resultado y pide probar otra opción más', await pag.locator(f'{raiz} .resultado-laboratorio').count() == 1 and 'una opción más' in await pag.inner_text(raiz))
        prueba('la opción ya probada no se puede probar dos veces', await pag.is_disabled(f'{raiz} [data-lab-probar]'))
        await pag.click(f'{raiz} [data-lab-opcion="c"]'); await pag.click(f'{raiz} [data-lab-probar]')
        prueba('con dos pruebas aparece la conclusión con 4 opciones', await pag.locator(f'{raiz} [data-lab-conclusion]').count() == 4)
        mala = await pag.evaluate("laboratorioMision24.conclusion.opciones.findIndex(o => !o.correcta)")
        await pag.click(f'{raiz} [data-lab-conclusion="{mala}"]')
        prueba('una conclusión equivocada se explica y se desactiva, pero deja probar otra', 'retroalimentacion-mal' in await pag.get_attribute(f'{raiz} .retroalimentacion', 'class') and await pag.is_disabled(f'{raiz} [data-lab-conclusion="{mala}"]') and await pag.locator(f'{raiz} [data-lab-terminar]').count() == 0)
        buena = await pag.evaluate("laboratorioMision24.conclusion.opciones.findIndex(o => o.correcta)")
        await pag.click(f'{raiz} [data-lab-conclusion="{buena}"]')
        prueba('la conclusión buena se explica y permite terminar', 'retroalimentacion-bien' in await pag.get_attribute(f'{raiz} .retroalimentacion', 'class') and await pag.locator(f'{raiz} [data-lab-terminar]').count() == 1)
        await pag.click(f'{raiz} [data-lab-terminar]'); await pag.wait_for_selector(f'{raiz} .panel-final')
        e = await pag.evaluate('estadoJuego.estrellasPorMision[23]')
        prueba('con un fallo antes de acertar se consiguen 2 estrellas', e == 2, e)
        await pag.click(f'{raiz} button:has-text("Repetir para practicar")')
        prueba('al repetir se empieza de cero: sin pruebas ni conclusión', await pag.locator(f'{raiz} .resultado-laboratorio').count() == 0 and await pag.locator(f'{raiz} [data-lab-conclusion]').count() == 0)
        for i in await pag.evaluate("laboratorioMision24.variable.opciones.map(o => o.id)"):
            await pag.click(f'{raiz} [data-lab-opcion="{i}"]'); await pag.click(f'{raiz} [data-lab-probar]')
        await pag.click(f'{raiz} [data-lab-conclusion="{buena}"]'); await pag.click(f'{raiz} [data-lab-terminar]'); await pag.wait_for_selector(f'{raiz} .panel-final')
        e = await pag.evaluate('estadoJuego.estrellasPorMision[23]')
        prueba('acertando a la primera se llega a 3 estrellas', e == 3, e)

        print('\n3. EL RESTO DE LABORATORIOS')
        await pag.evaluate('irAMision(31)'); await pag.wait_for_selector('#vista-mision-31:not([hidden])')
        for i in ('a', 'b'):
            await pag.click(f'#juego-mision-31 [data-lab-opcion="{i}"]'); await pag.click('#juego-mision-31 [data-lab-probar]')
        prueba('en la carrera CPU contra GPU hacen falta 3 pruebas: con 2 aún no hay conclusión', await pag.locator('#juego-mision-31 [data-lab-conclusion]').count() == 0)
        await pag.click('#juego-mision-31 [data-lab-opcion="d"]'); await pag.click('#juego-mision-31 [data-lab-probar]')
        prueba('con 3 pruebas ya hay conclusión', await pag.locator('#juego-mision-31 [data-lab-conclusion]').count() == 4)
        await pag.evaluate('irAMision(36)'); await pag.wait_for_selector('#vista-mision-36:not([hidden])')
        for i in ('a', 'b'):
            await pag.click(f'#juego-mision-36 [data-lab-opcion="{i}"]'); await pag.click('#juego-mision-36 [data-lab-probar]')
        barras = await pag.evaluate("[...document.querySelectorAll('#juego-mision-36 .barra-laboratorio')].map(b => [b.getAttribute('role'), b.getAttribute('aria-label')])")
        prueba('las barras de datos buenos y malos son imágenes con su porcentaje en texto', len(barras) == 4 and all(r == 'img' and '%' in t for r, t in barras), barras)
        await pag.evaluate('irAMision(34)'); await pag.wait_for_selector('#vista-mision-34:not([hidden])')
        await pag.click('#juego-mision-34 [data-lab-opcion="c"]'); await pag.click('#juego-mision-34 [data-lab-probar]')
        texto = await pag.inner_text('#juego-mision-34 .resultado-laboratorio')
        dato = await pag.evaluate("laboratorioMision34.variable.opciones[2].resultado.texto")
        prueba('el resultado se muestra tal cual está en los datos (como texto)', dato in texto, texto[:120])

        print('\n4. PRIVACIDAD Y ERRORES')
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('los laboratorios no piden nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close(); await nav.close()
    resumen()


asyncio.run(principal())
