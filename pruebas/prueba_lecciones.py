"""Lecciones A, B y C (auditoría P-14): cada lección tiene una prueba rápida con 4 opciones, una sola correcta, comentario por cada opción incorrecta,
orden barajado y sin estrellas. Se pinta al abrir «Quiero saber más»."""
import asyncio
from comun import *

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(0))

        print('\n1. DATOS')
        d = await pag.evaluate("""() => Object.entries(listaMiniPreguntas).map(([k, v]) => ({ k: k, n: v.preguntas.length,
          cuatro: v.preguntas.every(q => q.opciones.length === 4 && new Set(q.opciones.map(o => o.texto)).size === 4),
          unaCorrecta: v.preguntas.every(q => q.opciones.filter(o => o.correcta).length === 1),
          comentarios: v.preguntas.every(q => q.opciones.filter(o => !o.correcta).every(o => o.comentario && o.comentario.length > 10)),
          explicacion: v.preguntas.every(q => q.explicacion && q.explicacion.length > 20),
          larga: v.preguntas.filter(q => q.opciones.filter(o => !o.correcta).every(o => o.texto.length < q.opciones.find(x => x.correcta).texto.length)).length })) """)
        prueba('hay prueba rápida para las 3 lecciones (A, B y C)', {x['k'] for x in d} == {'leccionA', 'leccionB', 'leccionC'}, d)
        prueba('todas las preguntas tienen 4 opciones distintas y una sola correcta', all(x['cuatro'] and x['unaCorrecta'] for x in d), d)
        prueba('cada opción incorrecta lleva su comentario y cada pregunta su explicación', all(x['comentarios'] and x['explicacion'] for x in d), d)
        total = sum(x['n'] for x in d); largas = sum(x['larga'] for x in d)
        prueba('la correcta es la más larga en menos del 40 % de las preguntas', largas / total < 0.40, f'{largas} de {total}')

        print('\n2. EN PANTALLA')
        for mision, clave in ((5, 'leccionA'), (13, 'leccionC'), (27, 'leccionB')):
            await pag.evaluate(f"() => {{ estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAMision({mision}); }}"); await pag.wait_for_timeout(250)
            vista = f'#vista-mision-{mision}'
            desplegable = pag.locator(f'{vista} details.quiero-saber-mas')
            prueba(f'misión {mision}: hay un «Quiero saber más» con la prueba rápida de la {clave}', await desplegable.count() >= 1 and await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"]').count() == 1)
            vacio = await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] button').count()
            await pag.evaluate("(m) => { const t = document.querySelector('#vista-mision-' + m + ' details.teoria'); if (t) { t.open = true; } }", mision)  # la teoría de la misión va plegada
            await desplegable.first.locator('summary').click(); await pag.wait_for_timeout(200)
            botones = await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] button').count()
            esperados = 4 * len(await pag.evaluate(f"listaMiniPreguntas.{clave}.preguntas"))
            prueba(f'misión {mision}: la prueba se pinta al abrir el desplegable ({botones} botones)', vacio == 0 and botones == esperados, (vacio, botones, esperados))
            estrellas_antes = await pag.evaluate("() => JSON.stringify(estadoJuego.estrellasPorMision) + JSON.stringify(estadoJuego.completadas)")
            malo = pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] [data-correcta="no"]').first
            await malo.click()
            texto = await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] .retroalimentacion').first.inner_text()
            prueba(f'misión {mision}: una opción incorrecta muestra su comentario y se puede probar otra', texto.startswith('Casi.') and 'Prueba con otra opción' in texto and await malo.is_disabled(), texto)
            await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] [data-correcta="si"]').first.click()
            texto = await pag.locator(f'{vista} .mini-pregunta[data-mini="{clave}"] .retroalimentacion').first.inner_text()
            prueba(f'misión {mision}: la correcta muestra la explicación', texto.startswith('Correcto.'), texto)
            prueba(f'misión {mision}: responder no cambia estrellas ni misiones completadas', estrellas_antes == await pag.evaluate("() => JSON.stringify(estadoJuego.estrellasPorMision) + JSON.stringify(estadoJuego.completadas)"))

        print('\n3. ORDEN BARAJADO')
        cuenta = await pag.evaluate("""() => { const c = [0, 0, 0, 0]; for (let i = 0; i < 80; i++) { const div = document.createElement('div'); div.setAttribute('data-mini', 'leccionC'); pintarMiniPregunta(div);
          const b = [...div.querySelectorAll('.mini-bloque')][0].querySelectorAll('button'); c[[...b].findIndex(x => x.dataset.correcta === 'si')]++; } return c; }""")
        prueba('la correcta no cae casi siempre en el mismo sitio (ninguna posición pasa del 40 %)', max(cuenta) / 80 < 0.40, cuenta)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
