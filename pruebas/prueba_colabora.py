# -*- coding: utf-8 -*-
"""Pruebas de la etapa 6 (colabora con la IA): las cuatro misiones (4 D, límites de un modelo, proyectos y skills, conexiones), su examen y que todo siga sin salir del dispositivo."""
import asyncio
from playwright.async_api import async_playwright
from comun import *


# Contesta bien todas las tarjetas de una misión de tarjetas y espera al panel final.
async def jugar_tarjetas(pag, numero, lista):
    total = await pag.evaluate(f"{lista}.length")
    for i in range(total):
        valor = await pag.evaluate(f"{lista}[{i}].categoria")
        await pag.click(f'#juego-mision-{numero} [data-valor="{valor}"]')
        await pag.click(f'#juego-mision-{numero} .zona-siguiente button')
    await pag.wait_for_selector(f'#juego-mision-{numero} .panel-final')


# Contesta bien todas las situaciones de una misión de elecciones y espera al panel final.
async def jugar_elecciones(pag, numero, lista):
    total = await pag.evaluate(f"{lista}.length")
    for i in range(total):
        posicion = await pag.evaluate(f"{lista}[{i}].opciones.findIndex(o => o.correcta)")
        await pag.locator(f'#juego-mision-{numero} .afirmacion[data-correcta="si"]').click()
        await pag.click(f'#juego-mision-{numero} .zona-siguiente button')
    await pag.wait_for_selector(f'#juego-mision-{numero} .panel-final')


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. LA ETAPA 6 ES INDEPENDIENTE DE LA 5')
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        peticiones = []; pag.on('request', lambda r: peticiones.append(r.url))
        d = await pag.evaluate("() => ({ etapas: listaEtapas.length, de6: listaEtapas[5].misiones, nombre: listaEtapas[5].nombre, e6: etapaDesbloqueada(6), e5hecha: etapaCompletada(5) })")
        prueba('la etapa 6 agrupa las misiones 18 a 21', d['de6'] == [18, 19, 20, 21] and d['etapas'] == CIFRAS['etapas'], d)
        prueba('con la etapa 4 superada, la etapa 6 está abierta aunque no se haya hecho la 5', d['e6'] and not d['e5hecha'], d)

        print('\n2. LAS CUATRO MISIONES SE JUEGAN Y DAN 3 ESTRELLAS')
        for numero, motor, lista in ((18, jugar_tarjetas, 'listaTarjetas4D'), (19, jugar_elecciones, 'listaSituacionesModelo'), (20, jugar_tarjetas, 'listaTarjetasOrganizar'), (21, jugar_tarjetas, 'listaTarjetasConexion')):
            await pag.evaluate(f"irAMision({numero})"); await pag.wait_for_selector(f'#vista-mision-{numero}:not([hidden])')
            await motor(pag, numero, lista)
            estrellas = await pag.evaluate(f"estadoJuego.estrellasPorMision[{numero - 1}]")
            prueba(f'misión {numero}: contestando bien todo se completan las 3 estrellas', estrellas == 3, estrellas)
        s = await pag.evaluate("() => ({ e6: etapaCompletada(6), pendiente: !examenAprobado(6) })")
        prueba('al completar las cuatro misiones, la etapa 6 queda completa y su examen pendiente', s['e6'] and s['pendiente'], s)

        print('\n3. CONTENIDO: LAS 4 D, LOS LÍMITES Y LA ATRIBUCIÓN')
        e = await pag.evaluate("() => ({ cuatroD: new Set(listaTarjetas4D.map(t => t.categoria)).size, opciones: opciones4D.length, tipos3: [opcionesOrganizar.length, opcionesConexion.length], situaciones: listaSituacionesModelo.length, "
                               "unaBuena: listaSituacionesModelo.every(r => r.opciones.filter(o => o.correcta).length === 1), atribucion: /Dakan y Joseph Feller/.test(listaMisiones[17].explicacion) && /CC BY-NC-SA 4\\.0/.test(listaMisiones[17].explicacion), "
                               "simplifica: /simplificamos/.test(listaMisiones[20].explicacion) })")
        prueba('las 8 tarjetas de las 4 D cubren las cuatro D (2 de cada)', e['cuatroD'] == 4 and e['opciones'] == 4, e)
        prueba('la misión 19 tiene 5 situaciones y cada una una sola decisión buena', e['situaciones'] == 5 and e['unaBuena'], e)
        prueba('proyecto/artefacto/skill y herramienta/recurso/permiso tienen 3 opciones', e['tipos3'] == [3, 3], e)
        prueba('la misión 18 atribuye el marco AI Fluency a sus autores y a su licencia', e['atribucion'], e)
        prueba('la misión 21 avisa de que simplifica las piezas de MCP', e['simplifica'], e)

        print('\n4. EXAMEN DEL BLOQUE 6')
        i = await pag.evaluate("() => { const t = prepararIntentoDeExamen(6, 3); return { n: t.length, misiones: [...new Set(t.map(x => x.pregunta.mision))].sort((a, b) => a - b), banco: EXAMENES_DE_BLOQUE[6].length, bien: EXAMENES_DE_BLOQUE[6].every(q => q.explicacion && (q.tipo === 'vf' ? typeof q.correcta === 'boolean' : (q.opciones.length === 4 && new Set(q.opciones).size === 4))) }; }")
        prueba('el examen tiene 8 preguntas de las misiones 18 a 21 y el banco (16) está bien formado', i['n'] == 8 and i['misiones'] == [18, 19, 20, 21] and i['banco'] == 16 and i['bien'], i)
        await pag.evaluate("irAlMapa()")
        await pag.wait_for_selector('#vista-mapa:not([hidden])')
        await aprobar_examen(pag, 6)
        prueba('aprobando el examen, el bloque 6 queda superado', await pag.evaluate("examenAprobado(6) && bloqueSuperado(6)"))
        prueba('el diploma menciona la etapa 6 al superarla', await pag.evaluate("(() => { pintarDiploma(); return document.getElementById('texto-logros').textContent.includes('Etapa 6'); })()"))

        print('\n5. GLOSARIO, BYTE, PRIVACIDAD Y ERRORES')
        g = await pag.evaluate("() => ['Método 4D', 'Ventana de contexto', 'Skill (habilidad reutilizable)', 'MCP (Model Context Protocol)', 'Subagente'].every(t => listaGlosario.some(x => x.termino === t && x.facil && x.facil !== x.definicion))")
        prueba('los 5 términos nuevos están en el glosario con su explicación fácil', g)
        await abrir_chat(pag)
        r1 = await preguntar(pag, '¿qué es el método 4D?')
        prueba('Byte explica el método 4D', 'delegación' in r1.lower() or 'hábitos' in r1.lower(), r1)
        r2 = await preguntar(pag, '¿qué es MCP?')
        prueba('Byte explica qué es MCP', 'enchufe' in r2.lower() or 'conectar' in r2.lower(), r2)
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('con la etapa 6 la web sigue sin pedir nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close(); await nav.close()
    resumen()


asyncio.run(principal())
