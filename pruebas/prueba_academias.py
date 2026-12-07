# -*- coding: utf-8 -*-
"""Pruebas de los bloques de academias (etapas 7 a 14): contenido bien formado, etapas independientes, las 16 misiones jugables y los 8 exámenes de bloque."""
import asyncio
from playwright.async_api import async_playwright
from comun import *

ETAPAS = list(range(7, 15))


# Juega bien una misión (de tarjetas o de elecciones, según sus datos) y espera al panel final.
async def jugar(pag, numero):
    tipo = await pag.evaluate(f"typeof listaTarjetasMision{numero} !== 'undefined' ? 'tarjetas' : (typeof listaRondasMision{numero} !== 'undefined' ? 'elecciones' : (typeof laboratorioMision{numero} !== 'undefined' ? 'laboratorio' : 'ninguno'))")
    await pag.evaluate(f"irAMision({numero})"); await pag.wait_for_selector(f'#vista-mision-{numero}:not([hidden])')
    if tipo == 'tarjetas':
        total = await pag.evaluate(f"listaTarjetasMision{numero}.length")
        for i in range(total):
            valor = await pag.evaluate(f"listaTarjetasMision{numero}[{i}].categoria")
            await pag.click(f'#juego-mision-{numero} [data-valor="{valor}"]')
            await pag.click(f'#juego-mision-{numero} .zona-siguiente button')
    elif tipo == 'laboratorio':
        for identificador in await pag.evaluate(f"laboratorioMision{numero}.variable.opciones.map(o => o.id)"):
            await pag.click(f'#juego-mision-{numero} [data-lab-opcion="{identificador}"]')
            await pag.click(f'#juego-mision-{numero} [data-lab-probar]')
        correcta = await pag.evaluate(f"laboratorioMision{numero}.conclusion.opciones.findIndex(o => o.correcta)")
        await pag.click(f'#juego-mision-{numero} [data-lab-conclusion="{correcta}"]')
        await pag.click(f'#juego-mision-{numero} [data-lab-terminar]')
    elif tipo == 'elecciones':
        total = await pag.evaluate(f"listaRondasMision{numero}.length")
        for i in range(total):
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
        d = await pag.evaluate("() => ({ etapas: listaEtapas.length, misiones: listaMisiones.length, estrellas: TOTAL_ESTRELLAS, "
                               "dosPorEtapa: [7, 8, 9, 10, 11, 12, 13, 14].every(e => listaEtapas[e - 1].misiones.length === 2), "
                               "bancos: [7, 8, 9, 10, 11, 12, 13, 14].map(e => EXAMENES_DE_BLOQUE[e].length), "
                               "intento: [7, 8, 9, 10, 11, 12, 13, 14].map(e => { const t = prepararIntentoDeExamen(e, 5); return [t.length, [...new Set(t.map(x => x.pregunta.mision))].length]; }), "
                               "bien: [7, 8, 9, 10, 11, 12, 13, 14].every(e => EXAMENES_DE_BLOQUE[e].every(q => q.explicacion && (q.tipo === 'vf' ? typeof q.correcta === 'boolean' : (q.opciones.length === 4 && new Set(q.opciones).size === 4 && q.correcta === 0)))), "
                               "iconos: listaMisiones.slice(21, 37).every(m => m.icono.startsWith('<svg') && m.insignia && m.explicacion.includes('caja-aviso')) })")
        prueba('las etapas, misiones y estrellas coinciden con el código', d['etapas'] == CIFRAS['etapas'] and d['misiones'] == CIFRAS['misiones'] and d['estrellas'] == CIFRAS['estrellas'], d)
        prueba('cada bloque de academia tiene 2 misiones', d['dosPorEtapa'], d)
        prueba('cada bloque tiene 12 preguntas de examen, 6 por misión', d['bancos'] == [12] * 8, d['bancos'])
        prueba('cada intento saca 8 preguntas de las 2 misiones del bloque', d['intento'] == [[8, 2]] * 8, d['intento'])
        prueba('todas las preguntas tienen explicación y 4 opciones distintas (o son verdadero/falso)', d['bien'], d)
        prueba('las 16 misiones nuevas tienen icono, insignia y su aviso final', d['iconos'], d)
        nombres = await pag.evaluate("listaEtapas.slice(6, 14).map(e => e.nombre + ' | ' + e.resumen)")
        prueba('cada bloque nombra a su academia en su resumen', all('Inspirado en' in n for n in nombres), nombres)
        marcas = await pag.evaluate("listaMisiones.slice(21, 37).every(m => !/(OpenAI|Microsoft|Google|AWS|NVIDIA|Hugging|IBM)/.test(m.explicacion + m.titulo))")
        prueba('el temario de las misiones no depende de ninguna marca', marcas)

        print('\n2. LAS ETAPAS DE ACADEMIAS SON INDEPENDIENTES')
        e = await pag.evaluate("() => ({ abiertas: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(n => etapaDesbloqueada(n)) })")
        prueba('con la etapa 4 superada, las etapas 5 a 14 están abiertas a la vez', all(e['abiertas']), e)
        datos = estado(12); datos['perfiles'][0]['examenes'] = {}
        ctx2, pag2, err2 = await abrir(nav, datos, 1366, 900)
        cerradas = await pag2.evaluate("() => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(n => etapaDesbloqueada(n))")
        prueba('sin superar la etapa 1 (sin examen), todas las demás siguen cerradas', not any(cerradas), cerradas)
        aviso = await pag2.evaluate("document.querySelectorAll('.etapa-14 .caja-aviso').length ? document.querySelector('.etapa-14 .caja-aviso').textContent : ''")
        prueba('una etapa de academia bloqueada explica que se abre con el examen del bloque 4', 'examen del bloque 4' in aviso, aviso)
        await ctx2.close()

        print('\n3. LAS 16 MISIONES SE JUEGAN Y LOS 8 EXÁMENES SE APRUEBAN (EN ORDEN INVERSO, PARA PROBAR LA INDEPENDENCIA)')
        for etapa in reversed(ETAPAS):
            misiones = await pag.evaluate(f"listaEtapas[{etapa - 1}].misiones")
            for numero in misiones:
                tipo = await jugar(pag, numero)
                estrellas = await pag.evaluate(f"estadoJuego.estrellasPorMision[{numero - 1}]")
                prueba(f'misión {numero} ({tipo}): contestando bien se completan las 3 estrellas', estrellas == 3, estrellas)
            await pag.evaluate("irAlMapa()"); await pag.wait_for_selector('#vista-mapa:not([hidden])')
            await aprobar_examen(pag, etapa)
            prueba(f'etapa {etapa}: aprobando su examen queda superada', await pag.evaluate(f"examenAprobado({etapa}) && bloqueSuperado({etapa})"))
        o = await pag.evaluate("() => ({ todas: [7, 8, 9, 10, 11, 12, 13, 14].every(n => bloqueSuperado(n)), estrellas: estadoJuego.estrellasPorMision.reduce((a, b) => a + b, 0) })")
        prueba('al terminar, las 8 etapas de academias están superadas', o['todas'], o)

        print('\n4. DIPLOMA, PRIVACIDAD Y ERRORES')
        prueba('el diploma menciona una etapa de academia superada', await pag.evaluate("(() => { pintarDiploma(); return document.getElementById('texto-logros').textContent.includes('Etapa 14'); })()"))
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('con los 8 bloques nuevos la web sigue sin pedir nada a otros dominios', not ajenas, ajenas)
        prueba('sin errores de JavaScript', not errores, errores)
        await ctx.close(); await nav.close()
    resumen()


asyncio.run(principal())
