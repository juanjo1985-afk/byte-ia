"""Lote 4 del plan de mejora: UX/UI y accesibilidad. Enunciado del examen dentro de la tarjeta, semáforo común y en orden fijo, objetivos de 44 px,
mapa más corto, microcopy y ancho máximo en escritorio."""
import asyncio, re
from comun import *

VISIBLES = """(selector) => [...document.querySelectorAll(selector)].filter(e => { if (e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false;
  return e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.offsetParent !== null; }).map(e => { const r = e.getBoundingClientRect(); return [(e.id || e.className || e.tagName) + '', Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; })"""

async def principal():
    fuente = (RAIZ / 'index.html').read_text(encoding='utf-8'); examen = (RAIZ / 'examen.html').read_text(encoding='utf-8')
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(), 390, 844)   # perfil con la etapa 1 hecha, para poder abrir su examen

        print('\n4-01. EL ENUNCIADO DEL EXAMEN QUEDA DENTRO DE LA TARJETA')
        await pag.evaluate("() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; abrirExamenDeBloque(1, 31); }"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        pos = await pag.evaluate("() => { const f = document.querySelector('#contenido-examen-bloque fieldset'), l = f.querySelector('legend'); return [f.getBoundingClientRect().top, l.getBoundingClientRect().top, f.getBoundingClientRect().left, l.getBoundingClientRect().left]; }")
        # con el título sobre el borde (comportamiento por defecto de un fieldset), el título empieza en el mismo punto que el recuadro; dentro de la tarjeta empieza al menos el grosor del borde más abajo
        prueba('el título de la pregunta empieza dentro del recuadro y no sobre su borde', pos[1] >= pos[0] + 1 and pos[3] >= pos[2], pos)

        print('\n4-02. SEMÁFORO COMÚN Y EN ORDEN FIJO')
        for n, esperado in ((4, ['verde', 'ambar', 'rojo', 'ajeno']), (8, ['verde', 'ambar', 'rojo'])):
            await pag.evaluate(f"() => {{ estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAMision({n}); }}"); await pag.wait_for_timeout(250)
            cont = f'#juego-mision-{n}'; ordenes = []
            for _ in range(4):
                ordenes.append(await pag.locator(f'{cont} [data-valor]').evaluate_all("els => els.map(e => e.getAttribute('data-valor'))"))
                await pag.locator(f'{cont} [data-correcta="si"]').first.click(); await pag.wait_for_timeout(60)
                sig = pag.locator(f'{cont} .zona-siguiente button')
                if await sig.count(): await sig.first.click(); await pag.wait_for_timeout(60)
            prueba(f'misión {n}: los botones salen siempre en el orden {esperado} en 4 tarjetas seguidas', all(o == esperado for o in ordenes), ordenes)
            clase = await pag.evaluate("(n) => (document.querySelector('#juego-mision-' + n + ' [data-valor=\"ambar\"]') || {}).className", n)
            prueba(f'misión {n}: «Depende» usa el color ámbar común', clase is None or 'boton-ambar' in clase, clase)
        prueba('la figura de la misión 4 dice «Dedos de más» sin números delante', 'Dedos de más' in fuente and '1 dedos de más' not in fuente)

        print('\n4-03. OBJETIVOS TÁCTILES DE 44 PX EN LO ACORDADO')
        selector = 'input[type=checkbox], input[type=radio], summary, .globo-cerrar'
        mal = []
        await pag.evaluate("() => irAlMapa()"); await pag.wait_for_timeout(200); mal += [('mapa', x) for x in await pag.evaluate(VISIBLES, selector) if x[1] < 43.5 or x[2] < 43.5]
        await pag.evaluate("() => { irAMision(1); document.querySelectorAll('#vista-mision-1 details').forEach(d => { d.open = true; }); }"); await pag.wait_for_timeout(250)
        mal += [('misión 1', x) for x in await pag.evaluate(VISIBLES, selector) if x[1] < 43.5 or x[2] < 43.5]
        await pag.evaluate("() => irAlMapa()"); await pag.evaluate("() => abrirDialogo('ventana-ajustes')"); await pag.wait_for_timeout(250)
        mal += [('ajustes', x) for x in await pag.evaluate(VISIBLES, selector) if x[1] < 43.5 or x[2] < 43.5]
        await pag.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
        await pag.evaluate("() => { abrirExamenDeBloque(1, 31); }"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        mal += [('examen', x) for x in await pag.evaluate(VISIBLES, selector) if x[1] < 43.5 or x[2] < 43.5]
        prueba('casillas, botones de opción, «Quiero saber más» y cierre del globo miden al menos 44 × 44 px en el mapa, una misión, los ajustes y el examen', not mal, mal[:4])

        print('\n4-04. MAPA: «NUEVA» SOLO EN LA SIGUIENTE, TARJETAS COMPACTAS E ÍNDICE')
        await pag.evaluate("() => irAlMapa()"); await pag.wait_for_timeout(200)
        texto = await pag.locator('#lista-etapas').inner_text()
        prueba('con progreso normal no sale «Nueva» y hay una sola misión «★ Recomendada»', 'Nueva' not in texto and texto.count('★ Recomendada') == 1, (texto.count('Nueva'), texto.count('★ Recomendada')))
        await pag.set_viewport_size({'width': 360, 'height': 640})
        altura = await pag.evaluate("() => { almacen.ajustes.desbloquearTodo = true; estadoJuego.desbloquearTodo = true; pintarMapa(); document.getElementById('grupo-academias').open = true; return document.documentElement.scrollHeight; }")
        prueba('con todo desbloqueado y «Más caminos» abierto, el mapa mide menos de 19.000 px a 360 px (antes, 24.495)', altura < 19000, altura)
        botones = pag.locator('.indice-etapas button')
        prueba('«Más caminos» tiene un índice con un botón por etapa (de la 5 a la 15)', await botones.count() == 11, await botones.count())
        y0 = await pag.evaluate("() => window.scrollY"); await botones.nth(4).click(); await pag.wait_for_timeout(300)
        prueba('pulsar «Etapa 9» lleva a esa etapa', await pag.evaluate("() => window.scrollY") > y0 + 200)

        print('\n4-04b. «MÁS CAMINOS» REFUERZA LA MISIÓN RECOMENDADA (SIN ETIQUETAS POR ETAPA)')
        await pag.set_viewport_size({'width': 390, 'height': 844}); await pag.evaluate("() => { irAlMapa(); document.getElementById('grupo-academias').open = true; }"); await pag.wait_for_timeout(250)
        nota = await pag.locator('#nota-ruta').inner_text()
        recomendada = await pag.evaluate("() => { const p = siguientePasoPendiente(); return p && p.tipo === 'mision' ? p.mision.numero : null; }")
        prueba('la primera cosa que se ve al abrir «Más caminos» es la nota de ruta y nombra la misión recomendada', recomendada is not None and f'la {recomendada},' in nota and '★ Recomendada' in nota, nota[:120])
        texto_etapas = await pag.locator('#lista-etapas').inner_text()
        prueba('no hay etiquetas por etapa («Ruta recomendada», «Ampliación», «Reto avanzado»)', not any(x in texto_etapas for x in ('Ruta recomendada', 'Ampliación', 'Reto avanzado')))
        if recomendada:
            await pag.click('#boton-ir-recomendada')
            previo = -1
            for _ in range(40):   # el desplazamiento puede ser suave: se espera a que la página deje de moverse
                await pag.wait_for_timeout(100); actual = await pag.evaluate("Math.round(window.scrollY)")
                if actual == previo: break
                previo = actual
            caja = await pag.evaluate("(n) => { const r = document.querySelector('.tarjeta-mision[data-numero-mision=\"' + n + '\"]').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; }", recomendada)
            prueba('«Ir a la misión recomendada» deja esa misión a la vista', caja[0] >= 0 and caja[1] <= caja[2] + 2, caja)

        print('\n4-05b. BOTONES CON TEXTO DESCRIPTIVO Y QUE CABEN EN UN MÓVIL PEQUEÑO (320 PX)')
        await pag.set_viewport_size({'width': 320, 'height': 568})
        fuera = []
        await pag.evaluate("() => { irAlMapa(); }"); await pag.evaluate("() => abrirAjustes()"); await pag.wait_for_selector('#ventana-ajustes[open]'); await pag.wait_for_timeout(200)
        ajustes = await pag.evaluate("() => { const b = document.getElementById('boton-guardar-ajustes'); const r = b.getBoundingClientRect(); return [b.textContent.trim(), r.left, r.right, innerWidth]; }")
        prueba('Ajustes: el botón dice «Guardar ajustes» y cabe en la pantalla', ajustes[0] == 'Guardar ajustes' and ajustes[1] >= 0 and ajustes[2] <= ajustes[3], ajustes)
        await pag.keyboard.press('Escape')
        await pag.evaluate("() => irAMision(1)"); await pag.wait_for_timeout(250)
        await pag.evaluate("() => { const d = document.querySelector('#vista-mision-1 details.teoria'); if (d) { d.open = true; } }")
        await pag.click('#vista-mision-1 [data-accion="abrir-video"]'); await pag.wait_for_selector('#ventana-video[open]'); await pag.wait_for_timeout(250)
        diap = await pag.evaluate("() => { const dlg = document.getElementById('ventana-video'); return ['boton-diapositiva-anterior', 'boton-diapositiva-siguiente'].map(i => { const b = document.getElementById(i); const r = b.getBoundingClientRect(); return [b.textContent.trim(), r.left, r.right, innerWidth]; }).concat([[dlg.scrollWidth, dlg.clientWidth]]); }")
        prueba('Diapositivas: «Diapositiva anterior» y «Siguiente diapositiva» caben a 320 px y el diálogo no se desborda hacia los lados', diap[0][0] == 'Diapositiva anterior' and diap[1][0] == 'Siguiente diapositiva' and all(d[1] >= 0 and d[2] <= d[3] for d in diap[:2]) and diap[2][0] <= diap[2][1], diap)
        await pag.keyboard.press('Escape')
        await pag.evaluate("() => irAlRapido()"); await pag.wait_for_timeout(250)
        await pag.click('#boton-rapido-sin-tiempo'); await pag.wait_for_timeout(300); await pag.click('#boton-terminar-rapido'); await pag.wait_for_timeout(300)
        otra = await pag.evaluate("() => { const b = [...document.querySelectorAll('#juego-rapido button')].find(x => /otra vez/i.test(x.textContent)); const r = b.getBoundingClientRect(); return [b.textContent.trim(), r.left, r.right, innerWidth]; }")
        prueba('Modo rápido: el botón dice «Jugar otra vez» y cabe en la pantalla', otra[0] == 'Jugar otra vez' and otra[1] >= 0 and otra[2] <= otra[3], otra)
        await pag.set_viewport_size({'width': 390, 'height': 844})

        print('\n4-05. MICROCOPY')
        for f in ('dibujitos', 'Mientras no haya vídeo', 'Herramientas para adolescentes', 'Con ejemplo:', 'os quitáis', 'Nivel instituto', 'nivel instituto)', 'la Etapa 1 (primaria)'):
            prueba(f'no aparece «{f}»', f not in fuente)
        prueba('aparecen «Herramientas de Byte» y «miles de millones de parámetros»', 'Herramientas de Byte' in fuente and 'miles de millones de parámetros' in fuente)

        print('\n4-06. CABECERA DESPUÉS DE FORZAR EL PROGRESO (CONTROL C-07)')
        cab = await pag.evaluate("() => { estadoJuego.completadas = estadoJuego.completadas.map(() => true); estadoJuego.estrellasPorMision = estadoJuego.estrellasPorMision.map(() => 3); actualizarMarcadores(); return [document.getElementById('texto-progreso').textContent, document.getElementById('contador-estrellas').textContent]; }")
        prueba('tras forzar el progreso y refrescar, la cabecera marca 41 de 41 y 123 estrellas', cab[0] == 'Misiones: 41 de 41' and cab[1].startswith('123'), cab)

        print('\n4-07. ESCRITORIO: ANCHO MÁXIMO')
        await pag.set_viewport_size({'width': 1920, 'height': 1080}); await pag.evaluate("() => irAlMapa()"); await pag.wait_for_timeout(300)
        ancho = await pag.evaluate("() => document.getElementById('vista-mapa').getBoundingClientRect().width")
        prueba('en un portátil de 1920 px el mapa no pasa de 1480 px de ancho', ancho <= 1480, ancho)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
