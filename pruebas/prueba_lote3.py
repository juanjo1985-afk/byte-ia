"""Lote 3 del plan de mejora: evaluación y aprendizaje. C-06 (cuatro opciones y la correcta no casi siempre la más larga), retos aplicados,
rúbrica, mensajes que no afirman dominio, modo rápido sin tiempo y vista por edad de la guía de herramientas."""
import asyncio, re
from comun import *

async def abrir_teoria(pag, n):
    await pag.evaluate(f"() => {{ estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAMision({n}); }}"); await pag.wait_for_timeout(250)
    await pag.evaluate("(m) => { const t = document.querySelector('#vista-mision-' + m + ' details.teoria'); if (t) { t.open = true; } }", n)
    await pag.locator(f'#vista-mision-{n} details.quiero-saber-mas summary').first.click(); await pag.wait_for_timeout(200)

async def principal():
    fuente = (RAIZ / 'index.html').read_text(encoding='utf-8')
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(0))

        print('\nC-06. CUATRO OPCIONES Y LA CORRECTA NO ES CASI SIEMPRE LA MÁS LARGA')
        mapa = {}
        for n in range(1, 42):
            m = re.search(r'reiniciadoresMision\[%d\] =' % n, fuente)
            if not m: continue
            trozo = fuente[m.start():m.start() + 1800]; sig = trozo.find('reiniciadoresMision[', 10)
            r = re.search(r'rondas:\s*(\w+)', trozo[:sig] if sig > 0 else trozo)
            if r: mapa[str(n)] = r.group(1)
        datos = await pag.evaluate("""(mapa) => { const out = {}; for (const [n, nombre] of Object.entries(mapa)) { const lista = (0, eval)(nombre);
          out[n] = lista.map(r => { const ops = r.opciones || r.afirmaciones; const ok = ops.find(o => o.correcta); return { n: ops.length, larga: ops.filter(o => !o.correcta).every(o => o.texto.length < ok.texto.length) }; }); } return out; }""", mapa)
        malas = []; no4 = []
        for n, rondas in datos.items():
            if any(r['n'] != 4 for r in rondas): no4.append(n)
            if sum(1 for r in rondas if r['larga']) / len(rondas) >= 0.35: malas.append((n, sum(1 for r in rondas if r['larga']), len(rondas)))
        prueba(f'las {len(datos)} misiones de elección tienen cuatro opciones en todas sus rondas', not no4, no4)
        prueba('en ninguna misión la correcta es la más larga en el 35 % o más de las rondas', not malas, malas)

        print('\n3-02. RETOS APLICADOS OPCIONALES')
        estrellas0 = await pag.evaluate("() => JSON.stringify(estadoJuego.estrellasPorMision) + JSON.stringify(estadoJuego.completadas)")
        await abrir_teoria(pag, 27)
        reto = pag.locator('#vista-mision-27 .reto-aplicado')
        prueba('misión 27: el reto opcional aparece al abrir «Quiero saber más» con un cuadro de texto y 4 criterios', await reto.locator('textarea').count() == 1 and await reto.locator('input[type=checkbox]').count() == 4)
        await reto.locator('button').click(); msj = await reto.locator('.retroalimentacion').inner_text()
        prueba('con el cuadro vacío pide escribir primero', msj.startswith('Escribe primero'), msj)
        secreto = 'texto-de-prueba-9f3a7'
        await reto.locator('textarea').fill(secreto + ' Para 1.º de ESO, 5 diapositivas.'); await reto.locator('input[type=checkbox]').nth(0).check(); await reto.locator('input[type=checkbox]').nth(1).check()
        await reto.locator('button').click(); msj = await reto.locator('.retroalimentacion').inner_text()
        prueba('con dos criterios marcados dice cuáles faltan', msj.startswith('Te falta') and 'límites' in msj.lower() and 'revisar' in msj.lower(), msj)
        await reto.locator('input[type=checkbox]').nth(2).check(); await reto.locator('input[type=checkbox]').nth(3).check(); await reto.locator('button').click()
        prueba('con los cuatro marcados felicita y recuerda la idea clave', (await reto.locator('.retroalimentacion').inner_text()).startswith('Muy completo'))
        prueba('el reto no da estrellas ni completa misiones', estrellas0 == await pag.evaluate("() => JSON.stringify(estadoJuego.estrellasPorMision) + JSON.stringify(estadoJuego.completadas)"))
        guardado = await pag.evaluate("() => JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage))")
        prueba('lo que se escribe en el reto no se guarda en el navegador', secreto not in guardado)
        await abrir_teoria(pag, 22)
        prueba('misión 22: el reto de dos versiones aparece con su cuadro de texto', await pag.locator('#vista-mision-22 .reto-aplicado textarea').count() == 1)
        await abrir_teoria(pag, 23)
        mini = pag.locator('#vista-mision-23 .mini-pregunta[data-mini="retoM23"] button')
        prueba('misión 23: el caso de dos pasos tiene 4 opciones y solo una correcta', await mini.count() == 4 and await pag.locator('#vista-mision-23 .mini-pregunta[data-mini="retoM23"] [data-correcta="si"]').count() == 1)

        print('\n3-03. RÚBRICA DE EVALUACIÓN')
        guia = (RAIZ / 'docs' / 'guia-docente.md').read_text(encoding='utf-8')
        prueba('la guía docente remite a la rúbrica, que está en la carpeta privada docente/', 'rubrica-evaluacion.md' in guia and 'docente/' in guia)
        ruta_rubrica = RAIZ / 'docente' / 'rubrica-evaluacion.md'
        if ruta_rubrica.exists():
            rubrica = ruta_rubrica.read_text(encoding='utf-8')
            prueba('la rúbrica trae las seis preguntas escritas (15 a 20) y la advertencia de que no sustituye al docente', all(f'### Pregunta {n} ' in rubrica for n in range(15, 21)) and 'la puntuación la decide siempre el docente' in rubrica)
        prueba('la rúbrica no está en docs/ (lleva las respuestas modelo)', not (RAIZ / 'docs' / 'rubrica-evaluacion.md').exists())
        fuente_correccion = (RAIZ / 'fuente' / 'js' / 'examen_docente.js').read_text(encoding='utf-8')   # el informe se escribe desde este archivo público; no hace falta la página privada
        prueba('el informe del docente dice que mide aciertos y no comprensión', 'Qué mide este informe: los aciertos de este examen' in fuente_correccion)
        prueba('el examen del alumno recuerda que la nota cuenta aciertos', 'Tu nota cuenta los aciertos de este examen' in (RAIZ / 'examen.html').read_text(encoding='utf-8'))

        print('\n3-04. LOS MENSAJES NO AFIRMAN DOMINIO')
        for f in ('Ya sabes manejar el semáforo', 'Ya sabes distinguir qué se comparte', 'Ya sabes qué tipo de herramienta', 'Ya sabes dónde fallan las imágenes', 'Ya sabes qué usar para cada cosa'):
            prueba(f'no aparece «{f}»', f not in fuente)

        print('\n3-05. MODO RÁPIDO SIN TIEMPO')
        record0 = await pag.evaluate("() => estadoJuego.recordRapido")
        await pag.evaluate("() => irAlRapido()"); await pag.wait_for_timeout(250)
        prueba('el modo rápido ofrece «Practicar sin tiempo»', await pag.locator('#boton-rapido-sin-tiempo').count() == 1)
        await pag.click('#boton-rapido-sin-tiempo'); await pag.wait_for_timeout(1600)
        prueba('sin tiempo no hay cuenta atrás ni barra de tiempo y la partida no termina sola', (await pag.locator('#tiempo-rapido').inner_text()) == 'Sin tiempo' and await pag.locator('#barra-tiempo-rapido').count() == 0 and await pag.locator('#boton-terminar-rapido').count() == 1)
        await pag.locator('#zona-tarjeta-rapido [data-valor]').first.click(); await pag.wait_for_timeout(100)
        await pag.click('#boton-terminar-rapido'); await pag.wait_for_timeout(200)
        final = await pag.locator('#juego-rapido .panel-final').inner_text()
        prueba('al terminar dice que la práctica no cuenta para el récord y el récord no cambia', 'no cuenta para él' in final and record0 == await pag.evaluate("() => estadoJuego.recordRapido"), final[:120])

        print('\n3-06. GUÍA DE HERRAMIENTAS: VISTA POR EDAD')
        await pag.evaluate("() => { irAMision(10); }"); await pag.wait_for_timeout(300)
        botones = pag.locator('#zona-mapa-ia [data-permiso]')
        prueba('hay tres botones de edad', await botones.count() == 3)
        reparto = await pag.evaluate("() => { const r = {}; listaHerramientasIA.forEach(h => { r[h.permiso] = (r[h.permiso] || 0) + 1; }); return r; }")
        prueba('todas las herramientas tienen permiso asignado y se reparten en 7 con permiso de la familia, 5 para adultos y 7 por consultar', reparto == {'familia': 7, 'adultos': 5, 'consultar': 7}, reparto)
        await pag.click('#zona-mapa-ia [data-permiso="adultos"]'); await pag.wait_for_timeout(150)
        nombres = await pag.locator('#zona-mapa-ia .tarjeta-herramienta h4').all_inner_texts()
        prueba('«Solo para personas adultas» muestra Claude y las demás de adultos, y avisa de que no se cree cuenta', len(nombres) == 5 and any('Claude' in n for n in nombres) and 'no te crees cuenta' in await pag.locator('#zona-mapa-ia .caja-aviso[aria-live]').inner_text())
        prueba('el botón elegido queda marcado como pulsado', await pag.locator('#zona-mapa-ia [data-permiso="adultos"]').get_attribute('aria-pressed') == 'true')
        await pag.locator('#zona-mapa-ia [data-categoria]').first.click(); await pag.wait_for_timeout(150)
        prueba('al volver a una categoría se quita la vista por edad', await pag.locator('#zona-mapa-ia [data-permiso="adultos"]').get_attribute('aria-pressed') == 'false' and await pag.locator('#zona-mapa-ia .caja-aviso[aria-live]').is_hidden())

        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
