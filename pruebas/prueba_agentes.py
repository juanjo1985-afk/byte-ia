# -*- coding: utf-8 -*-
"""Pruebas de la etapa 5 (agentes): las tres misiones, su examen de bloque, el constructor de agentes y que todo siga sin salir del dispositivo."""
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

        print('\n1. LA ETAPA 5 EXISTE Y SE ABRE PARA QUIEN YA TENÍA TODO HECHO')
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        peticiones = []; pag.on('request', lambda r: peticiones.append(r.url))
        d = await pag.evaluate("() => ({ etapas: listaEtapas.length, misiones: listaMisiones.length, total: TOTAL_MISIONES, estrellas: TOTAL_ESTRELLAS, e5: etapaDesbloqueada(5), de5: listaEtapas[4].misiones, perfil: estadoJuego.completadas.length })")
        prueba('las etapas, misiones y estrellas coinciden con el código', d['etapas'] == CIFRAS['etapas'] and d['misiones'] == CIFRAS['misiones'] and d['total'] == CIFRAS['misiones'] and d['estrellas'] == CIFRAS['estrellas'], d)
        prueba('la etapa 5 agrupa las misiones 15, 16 y 17', d['de5'] == [15, 16, 17], d)
        prueba('un perfil anterior (14 misiones) se amplía a todas las misiones actuales sin perder nada y la etapa 5 queda abierta', d['perfil'] == CIFRAS['misiones'] and d['e5'], d)
        prueba('en el mapa hay tarjetas para las misiones 15, 16 y 17', all([await pag.locator(f'[data-numero-mision="{n}"]').count() == 1 for n in (15, 16, 17)]))
        prueba('el progreso dice 14 de todas las misiones', f'14 de {CIFRAS['misiones']}' in await pag.inner_text('#texto-progreso'), await pag.inner_text('#texto-progreso'))

        print('\n2. LAS TRES MISIONES SE JUEGAN Y DAN 3 ESTRELLAS')
        for numero, motor, lista in ((15, jugar_tarjetas, 'listaTarjetasAgentes'), (16, jugar_elecciones, 'listaSituacionesAgente'), (17, jugar_tarjetas, 'listaTarjetasMemoria')):
            await pag.evaluate(f"irAMision({numero})"); await pag.wait_for_selector(f'#vista-mision-{numero}:not([hidden])')
            await motor(pag, numero, lista)
            estrellas = await pag.evaluate(f"estadoJuego.estrellasPorMision[{numero - 1}]")
            prueba(f'misión {numero}: contestando bien todo se completan las 3 estrellas', estrellas == 3, estrellas)
        s = await pag.evaluate("() => ({ e5: etapaCompletada(5), pendiente: !examenAprobado(5) })")
        prueba('al completar las tres misiones, la etapa 5 queda completa y su examen pendiente', s['e5'] and s['pendiente'], s)

        print('\n3. EXAMEN DEL BLOQUE 5')
        i = await pag.evaluate("() => { const t = prepararIntentoDeExamen(5, 7); return { n: t.length, misiones: [...new Set(t.map(x => x.pregunta.mision))].sort(), banco: EXAMENES_DE_BLOQUE[5].length, bien: EXAMENES_DE_BLOQUE[5].every(q => q.explicacion && (q.tipo === 'vf' ? typeof q.correcta === 'boolean' : (q.opciones.length === 4 && new Set(q.opciones).size === 4))) }; }")
        prueba('el examen tiene 8 preguntas de las misiones 15, 16 y 17, y el banco (12) está bien formado', i['n'] == 8 and i['misiones'] == [15, 16, 17] and i['banco'] == 12 and i['bien'], i)
        await pag.evaluate("irAlMapa && irAlMapa()") if await pag.evaluate("typeof irAlMapa === 'function'") else None
        await pag.click('[data-accion="ir-mapa"]') if await pag.locator('[data-accion="ir-mapa"]:visible').count() else None
        await pag.wait_for_selector('#vista-mapa:not([hidden])')
        await aprobar_examen(pag, 5)
        prueba('aprobando el examen, el bloque 5 queda superado', await pag.evaluate("examenAprobado(5) && bloqueSuperado(5)"))

        print('\n4. CONSTRUCTOR DE AGENTES (PESTAÑA DE LAS HERRAMIENTAS DE BYTE)')
        r = await pag.evaluate("() => ({ seguro: simularAgente({ personalidad: 'directa', instrucciones: 'preguntas', memoria: 'tarea', herramientas: ['biblioteca', 'correo'], limites: ['permiso', 'datos'] }).riesgos, "
                               "peligroso: simularAgente({ personalidad: 'humor', instrucciones: 'solucion', memoria: 'todo', herramientas: ['correo', 'borrar'], limites: [] }).riesgos, vacio: simularAgente({}).pasos.length > 3 })")
        prueba('con límites claros no hay momentos de riesgo', r['seguro'] == 0, r)
        prueba('sin biblioteca, con solución directa, memoria total y sin permisos hay 5 momentos de riesgo', r['peligroso'] == 5, r)
        prueba('una configuración vacía no da error y devuelve la misión', r['vacio'], r)
        await pag.evaluate("abrirHerramientas('agentes')"); await pag.wait_for_selector('#panel-herramienta fieldset')
        prueba('la ventana tiene 6 pestañas y «Agentes» está elegida', await pag.locator('#pestanas-herramientas button').count() == 6 and await pag.get_attribute('#pestanas-herramientas button:has-text("Agentes")', 'aria-pressed') == 'true')
        prueba('hay 5 grupos de opciones: personalidad, instrucciones, memoria, herramientas y límites', await pag.locator('#panel-herramienta fieldset').count() == 5)
        await pag.click('#panel-herramienta button:has-text("Lanzar la misión")')
        prueba('con los valores por defecto, la misión sale sin avisos de riesgo', await pag.locator('#panel-herramienta .retroalimentacion-mal').count() == 0 and 'límites claros' in await pag.inner_text('#panel-herramienta .resultado-herramienta'))
        await pag.uncheck('input[name="agente-limites"][value="permiso"]'); await pag.check('input[name="agente-herramientas"][value="correo"]')
        await pag.click('#panel-herramienta button:has-text("Lanzar la misión")')
        prueba('quitando el permiso y dándole el correo, aparece un aviso de riesgo', await pag.locator('#panel-herramienta .retroalimentacion-mal').count() >= 1)

        print('\n5. BYTE Y EL GLOSARIO CONOCEN A LOS AGENTES')
        await pag.evaluate("cerrarDialogo('ventana-herramientas')")
        await abrir_chat(pag)
        r1 = await preguntar(pag, '¿qué es un agente?')
        prueba('Byte explica qué es un agente de IA', 'agente' in r1.lower() and ('herramientas' in r1.lower() or 'objetivo' in r1.lower()), r1)
        r2 = await preguntar(pag, '¿qué es la inyección de instrucciones?')
        prueba('Byte explica la inyección de instrucciones', 'orden' in r2.lower() and 'escondida' in r2.lower(), r2)

        print('\n6. PRIVACIDAD Y ERRORES')
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('con la etapa 5 la web sigue sin pedir nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close()
        await nav.close()
    resumen()


asyncio.run(principal())
