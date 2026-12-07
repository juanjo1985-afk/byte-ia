# -*- coding: utf-8 -*-
"""Pruebas de la etapa 15, «Criterio con IA» (misiones 38 a 41): contenido, independencia, juego, glosario y examen de bloque."""
import asyncio
from playwright.async_api import async_playwright
from comun import *


# Juega bien una misión (laboratorio o elecciones) y espera al panel final.
async def jugar(pag, numero):
    tipo = await pag.evaluate(f"typeof laboratorioMision{numero} !== 'undefined' ? 'laboratorio' : 'elecciones'")
    await pag.evaluate(f"irAMision({numero})"); await pag.wait_for_selector(f'#vista-mision-{numero}:not([hidden])')
    if tipo == 'laboratorio':
        for identificador in await pag.evaluate(f"laboratorioMision{numero}.variable.opciones.map(o => o.id)"):
            await pag.click(f'#juego-mision-{numero} [data-lab-opcion="{identificador}"]')
            await pag.click(f'#juego-mision-{numero} [data-lab-probar]')
        correcta = await pag.evaluate(f"laboratorioMision{numero}.conclusion.opciones.findIndex(o => o.correcta)")
        await pag.click(f'#juego-mision-{numero} [data-lab-conclusion="{correcta}"]')
        await pag.click(f'#juego-mision-{numero} [data-lab-terminar]')
    else:
        for i in range(await pag.evaluate(f"listaRondasMision{numero}.length")):
            posicion = await pag.evaluate(f"listaRondasMision{numero}[{i}].opciones.findIndex(o => o.correcta)")
            await pag.locator(f'#juego-mision-{numero} .afirmacion[data-correcta="si"]').click()
            await pag.click(f'#juego-mision-{numero} .zona-siguiente button')
    await pag.wait_for_selector(f'#juego-mision-{numero} .panel-final')
    return tipo


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. CONTENIDO BIEN FORMADO')
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        peticiones = []; pag.on('request', lambda r: peticiones.append(r.url))
        d = await pag.evaluate("""() => ({ etapa: listaEtapas[14], banco: EXAMENES_DE_BLOQUE[15].length, intento: (() => { const t = prepararIntentoDeExamen(15, 5); return [t.length, [...new Set(t.map(x => x.pregunta.mision))].length]; })(),
            bien: EXAMENES_DE_BLOQUE[15].every(q => q.explicacion && (q.tipo === 'vf' ? typeof q.correcta === 'boolean' : (q.opciones.length === 4 && new Set(q.opciones).size === 4))),
            misiones: listaMisiones.slice(37).map(m => [m.numero, m.etapa, m.icono.startsWith('<svg'), m.explicacion.includes('caja-aviso'), (m.explicacion.match(/<li>/g) || []).length]) })""")
        prueba('la etapa 15 se llama «Criterio con IA» y agrupa las misiones 38 a 41', d['etapa']['numero'] == 15 and d['etapa']['nombre'] == 'Etapa 15: Criterio con IA' and d['etapa']['misiones'] == [38, 39, 40, 41], d['etapa'])
        prueba('su resumen no presume de ninguna academia', 'Inspirado' not in d['etapa']['resumen'], d['etapa'])
        prueba('hay 12 preguntas de examen y cada intento saca 8 de las 4 misiones', d['banco'] == 12 and d['intento'] == [8, 4], d)
        prueba('todas las preguntas tienen explicación y 4 opciones distintas (o son verdadero/falso)', d['bien'], d)
        prueba('las 4 misiones tienen icono, aviso final y 4 puntos de teoría', d['misiones'] == [[n, 15, True, True, 4] for n in (38, 39, 40, 41)], d['misiones'])

        print('\n2. SE PUEDE JUGAR Y SE OBTIENEN LAS ESTRELLAS')
        tipos = [await jugar(pag, n) for n in (38, 39, 40, 41)]
        prueba('las 4 misiones se juegan hasta el final (2 laboratorios y 2 de elecciones)', tipos == ['laboratorio', 'laboratorio', 'elecciones', 'elecciones'], tipos)
        e = await pag.evaluate('estadoJuego.estrellasPorMision.slice(37, 41)')
        prueba('jugando bien se consiguen 3 estrellas en cada una', e == [3, 3, 3, 3], e)

        print('\n3. ES INDEPENDIENTE DE LAS DEMÁS ETAPAS')
        await ctx.close()
        ctx, pag, errores = await abrir(nav, estado(0), 390, 844)
        await pag.evaluate('irAlMapa()')
        prueba('un perfil nuevo la ve bloqueada', 'etapa-bloqueada' in await pag.get_attribute('.etapa-15', 'class'))
        await ctx.close()
        ctx, pag, errores = await abrir(nav, estado(42), 390, 844)
        await pag.evaluate('irAlMapa()')
        prueba('con el examen del bloque 4 superado se abre, sin pasar por las etapas 5 a 14', 'etapa-bloqueada' not in await pag.get_attribute('.etapa-15', 'class'))

        print('\n4. GLOSARIO Y BYTE')
        t = await pag.evaluate("({ m39: terminosDeLaMision(39).map(x => x.termino), m40: terminosDeLaMision(40).map(x => x.termino) })")
        prueba('«Centro de datos» sale en la misión 39 y «Deepfake» en la 40, sin términos repetidos', 'Centro de datos' in t['m39'] and any(x.startswith('Deepfake') for x in t['m40']) and len(set(t['m40'])) == len(t['m40']), t)
        await abrir_chat(pag)
        r = await preguntar(pag, 'qué es un centro de datos')
        prueba('Byte explica qué es un centro de datos con la definición del glosario', r.startswith('Centro de datos'), r[:80])

        print('\n5. EXAMEN DEL BLOQUE 15 Y PRIVACIDAD')
        await pag.click('#chat-cerrar')
        for n in (38, 39, 40, 41):
            await pag.evaluate(f"estadoJuego.completadas[{n - 1}] = true; estadoJuego.estrellasPorMision[{n - 1}] = 3;")
        await pag.evaluate("guardarProgreso(); irAlMapa()")
        await aprobar_examen(pag, 15)
        prueba('se puede aprobar el examen del bloque 15', await pag.evaluate("bloqueSuperado(15)"))
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('la etapa 15 no pide nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close(); await nav.close()
    resumen()


asyncio.run(principal())
