"""Pruebas de la pantalla de las herramientas de Byte: pestañas, resultados, copiar, protección frente a HTML inyectado, tamaños de pantalla y nombres accesibles."""
import asyncio
from comun import *

JS_MEDIDAS = """() => { const dlg = document.getElementById('ventana-herramientas'); const malos = []; const sinNombre = [];
  dlg.querySelectorAll('button, summary, label.opcion-bulo, textarea, input').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]')) return;
    if (e.tagName === 'INPUT' && e.type === 'radio') return; if (e.tagName === 'TEXTAREA') return;
    if (Math.min(r.width, r.height) < 47.5) malos.push(e.textContent.trim().slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
  dlg.querySelectorAll('button, textarea, input').forEach(e => { if (!e.closest('[hidden]') && !((e.getAttribute('aria-label') || e.textContent || (e.labels && e.labels.length) || '') + '').trim()) sinNombre.push(e.outerHTML.slice(0, 60)); });
  const ids = {}; document.querySelectorAll('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1);
  return { desborde: dlg.scrollWidth - dlg.clientWidth, pequenos: malos.slice(0, 4), sinNombre: sinNombre.slice(0, 3), repetidos: Object.entries(ids).filter(([k, v]) => v > 1).map(([k]) => k) }; }"""

# Abre la ventana de las herramientas en la pestaña indicada.
async def abrir_herramientas(pag, pestana=None):
    await pag.evaluate("(p) => abrirHerramientas(p)", pestana); await pag.wait_for_selector('#ventana-herramientas[open]')
# Devuelve el texto de la zona de resultado de la herramienta abierta.
async def texto_resultado(pag):
    return await pag.evaluate("() => [...document.querySelectorAll('#panel-herramienta .resultado-herramienta')].map(z => z.innerText).join('\\n')")

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. ENTRADA Y PESTAÑAS')
        contexto, pag, errores_pagina = await abrir(nav, estado(), permisos=['clipboard-read', 'clipboard-write'])
        prueba('el mapa tiene la tarjeta «Herramientas de Byte»', await pag.locator('.tarjeta-hoy-byte [data-accion="abrir-herramientas"]').count() == 1)
        await pag.click('[data-accion="abrir-herramientas"]'); await pag.wait_for_selector('#ventana-herramientas[open]')
        prueba('la tarjeta abre la ventana, con 6 pestañas y «Datos personales» elegida', await pag.locator('#pestanas-herramientas button').count() == 6 and await pag.get_attribute('#pestanas-herramientas button >> nth=0', 'aria-pressed') == 'true')
        for i, nombre in enumerate(['Datos personales', 'Mejorar prompt', 'Bulos', 'Repaso']):
            await pag.locator('#pestanas-herramientas button').nth(i).click()
            prueba(f'la pestaña «{nombre}» se marca al pulsarla', await pag.get_attribute(f'#pestanas-herramientas button >> nth={i}', 'aria-pressed') == 'true' and await pag.locator('#pestanas-herramientas [aria-pressed="true"]').count() == 1)
        await pag.keyboard.press('Escape'); prueba('Esc cierra la ventana', not await pag.is_visible('#ventana-herramientas'))
        await abrir_chat(pag); await pag.locator('.sugerencia-chat', has_text='Mis herramientas').click(); await pag.wait_for_selector('#ventana-herramientas[open]', timeout=3000)
        prueba('el botón «Mis herramientas» del chat también la abre', True)
        await pag.keyboard.press('Escape')

        print('\n2. DATOS PERSONALES (pantalla)')
        await abrir_herramientas(pag, 'datos')
        await pag.click('#panel-herramienta button:has-text("Revisar")')
        prueba('revisar sin escribir pide escribir algo', 'primero un texto' in await texto_resultado(pag))
        await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
        t = await texto_resultado(pag)
        n = await pag.locator('#panel-herramienta mark.marca-dato').count()
        prueba('el ejemplo marca 7 datos y los cuenta', n == 7 and 'He encontrado 7 datos personales' in t, (n, t[:60]))
        prueba('cada dato lleva su etiqueta de gravedad con texto (no solo color)', all(x in t for x in ['muy grave', 'importante', 'cuidado']), t[:200])
        prueba('hay una nota de que no detecta todo', 'no detecta todo' in t)
        await pag.click('#panel-herramienta button:has-text("Copiar versión segura")')
        await pag.wait_for_function("document.querySelector('#panel-herramienta .caja-copia button').textContent === 'Copiado'", timeout=3000)
        copiado = await pag.evaluate("navigator.clipboard.readText()"); visible = await pag.input_value('#panel-herramienta .caja-copia textarea')
        prueba('«Copiar versión segura» copia al portapapeles el texto sin datos', copiado == visible and '[CORREO]' in copiado and 'lucia.perez' not in copiado, copiado[:80])
        await pag.fill('#campo-datos', '<img src=x onerror="window.__roto=1"> mi correo es ana@correo.com <script>window.__roto=2</script>')
        await pag.click('#panel-herramienta button:has-text("Revisar")'); await pag.wait_for_timeout(200)
        prueba('un texto con HTML no se ejecuta ni se convierte en elementos', await pag.evaluate("window.__roto === undefined && !document.querySelector('#panel-herramienta .resultado-herramienta img, #panel-herramienta .resultado-herramienta script')"))
        await pag.fill('#campo-datos', 'Hola, ¿qué tal? Hoy toca estudiar mates.'); await pag.click('#panel-herramienta button:has-text("Revisar")')
        prueba('un texto sin datos dice que no ha visto ninguno, pero avisa de que no es un escudo', 'No he visto datos personales' in await texto_resultado(pag) and 'no un escudo' in await texto_resultado(pag))
        await pag.click('#panel-herramienta button:has-text("Borrar")')
        prueba('«Borrar» vacía el texto y el resultado', await pag.input_value('#campo-datos') == '' and (await texto_resultado(pag)).strip() == '')

        print('\n3. MEJORAR PROMPT (pantalla)')
        await pag.locator('#pestanas-herramientas button').nth(1).click()
        await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")'); t = await texto_resultado(pag)
        prueba('el ejemplo saca 1 de 5, lista lo que falta y da un prompt mejorado', 'Tu prompt: 1 de 5' in t and 'Falta: Le da un papel' in t and 'Cumple: Dice qué quieres' in t and 'Actúa como [' in await pag.input_value('#panel-herramienta .caja-copia textarea'), t[:120])
        await pag.fill('#campo-instruccion', 'Actúa como un profesor paciente. Explícame la fotosíntesis para un chico de 12 años en 5 frases y con un ejemplo, sin palabras difíciles.')
        await pag.click('#panel-herramienta button:has-text("Analizar mi prompt")'); t = await texto_resultado(pag)
        prueba('un buen prompt saca 5 de 5 y se felicita', 'Tu prompt: 5 de 5' in t and '¡Buen prompt!' in t and await pag.locator('#panel-herramienta .caja-copia').count() == 0, t[:100])
        await pag.fill('#campo-instruccion', 'hazme los deberes'); await pag.click('#panel-herramienta button:has-text("Analizar mi prompt")')
        prueba('si pide los deberes, el aviso sale en la pantalla', 'Ojo con esto' in await texto_resultado(pag) and 'deberes' in await texto_resultado(pag))

        print('\n4. BULOS (pantalla)')
        await pag.locator('#pestanas-herramientas button').nth(2).click()
        await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")'); t = await texto_resultado(pag)
        prueba('el ejemplo muestra las señales de alarma con su explicación', 'señales de alarma' in t and 'Mete prisa' in t, t[:100])
        await pag.click('#panel-herramienta button:has-text("Ver el semáforo")')
        prueba('sin contestar, pide contestar todas las preguntas', 'Contesta todas las preguntas' in await texto_resultado(pag) and '(te faltan 6)' in await texto_resultado(pag))
        for i, v in enumerate(['si', 'si', 'no', 'no', 'si', 'si']): await pag.check(f'input[name="bulo-{i}"][value="{v}"]')
        await pag.click('#panel-herramienta button:has-text("Ver el semáforo")')
        prueba('con respuestas tranquilas pero un texto lleno de señales sale ámbar o rojo, no verde', await pag.locator('.semaforo-verde').count() == 0 and await pag.locator('.semaforo-bulo').count() == 1)
        await pag.click('#panel-herramienta button:has-text("Borrar")')
        await pag.click('#panel-herramienta button:has-text("Ver el semáforo")')
        prueba('al borrar el texto, el semáforo solo depende de las respuestas (verde)', await pag.locator('.semaforo-verde').count() == 1 and '🟢' in await texto_resultado(pag) and 'no demuestra que sea verdad' in await texto_resultado(pag))
        for i, v in enumerate(['no', 'no', 'si', 'si', 'no', 'no']): await pag.check(f'input[name="bulo-{i}"][value="{v}"]')
        await pag.click('#panel-herramienta button:has-text("Ver el semáforo")')
        prueba('con respuestas de alarma sale rojo, con icono y con texto', await pag.locator('.semaforo-rojo').count() == 1 and '🔴' in await texto_resultado(pag) and 'Mucha precaución' in await texto_resultado(pag))
        prueba('el semáforo recuerda que no dice si algo es verdad (lectura lateral)', 'lectura lateral' in await texto_resultado(pag))
        prueba('sin errores de JavaScript hasta aquí', not errores_pagina, errores_pagina)
        await contexto.close()

        print('\n5. REPASO (pantalla)')
        contexto, pag, errores_pagina = await abrir(nav); await abrir_herramientas(pag, 'repaso')
        prueba('sin perfil, el repaso pide elegir uno', 'Elige un perfil' in await pag.inner_text('#panel-herramienta'))
        await contexto.close()
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_herramientas(pag, 'repaso')
        prueba(f'con perfil, se ve la barra de dominio (0 de {CIFRAS['terminos']}) y «Empezar una ronda»', await pag.get_attribute('#panel-herramienta [role="progressbar"]', 'aria-valuenow') == '0' and f'Dominas 0 de {CIFRAS['terminos']}' in await pag.inner_text('#panel-herramienta'))
        await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
        for i in range(5):
            datos_pregunta = await pag.evaluate("() => { const q = rondaDeRepaso.preguntas[rondaDeRepaso.indice]; return { correcto: nombreCortoDeTermino(q.entrada), opciones: [...document.querySelectorAll('#panel-herramienta .opcion-repaso')].map(b => b.textContent), progreso: document.querySelector('.progreso-repaso').textContent }; }")
            prueba(f'pregunta {i + 1}: «{datos_pregunta["progreso"]}», 3 opciones y la correcta está', len(datos_pregunta['opciones']) == 3 and datos_pregunta['correcto'] in datos_pregunta['opciones'] and datos_pregunta['progreso'] == f'Pregunta {i + 1} de 5', datos_pregunta)
            if i == 0:
                mala = [o for o in datos_pregunta['opciones'] if o != datos_pregunta['correcto']][0]
                await pag.locator('#panel-herramienta .opcion-repaso', has_text=mala).first.click()
                prueba('al fallar: se marca la correcta (✓) y la elegida (✗) con texto, y se explica', await pag.locator('.opcion-correcta').count() == 1 and await pag.locator('.opcion-incorrecta').count() == 1 and '✓' in await pag.inner_text('.opcion-correcta') and '✗' in await pag.inner_text('.opcion-incorrecta') and 'No era esa' in await texto_resultado(pag))
                enfocado_primera = await pag.evaluate("document.activeElement.textContent")
                await pag.locator('#panel-herramienta .opcion-repaso').nth(0).click(force=True)
                prueba('una vez respondida, no se puede cambiar la respuesta', await pag.evaluate("rondaDeRepaso.aciertos") == 0)
            else:
                await pag.locator('#panel-herramienta .opcion-repaso', has_text=datos_pregunta['correcto']).first.click()
                prueba(f'pregunta {i + 1}: acertar da «¡Correcto!»', '¡Correcto!' in await texto_resultado(pag))
            enfocado = enfocado_primera if i == 0 else await pag.evaluate("document.activeElement.textContent")
            prueba(f'pregunta {i + 1}: el foco pasa al botón de seguir', enfocado in ('Siguiente', 'Ver el resultado'), enfocado)
            await pag.click('#panel-herramienta button:has-text("' + ('Ver el resultado' if i == 4 else 'Siguiente') + '")')
        t = await pag.inner_text('#panel-herramienta')
        prueba('al terminar: «Has acertado 4 de 5» y se ofrece otra ronda', 'Has acertado 4 de 5' in t and 'Otra ronda' in t, t[:80])
        guardado = await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].repaso")
        prueba('el repaso se guarda en el perfil: 5 términos, 1 con fallo y 4 con acierto', len(guardado) == 5 and sum(1 for v in guardado.values() if v['f'] == 1) == 1 and sum(1 for v in guardado.values() if v['a'] == 1) == 4, guardado)
        await pag.reload(); await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await abrir_herramientas(pag, 'repaso')
        prueba('al recargar, el repaso sigue guardado', await pag.evaluate("Object.keys(estadoJuego.repaso).length") == 5)
        await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
        entrada = await pag.evaluate("nombreCortoDeTermino(rondaDeRepaso.preguntas[0].entrada)")
        await pag.locator('#panel-herramienta .opcion-repaso', has_text=entrada).first.click()
        await pag.click('#panel-herramienta button:has-text("Practícalo en la misión")'); await pag.wait_for_timeout(300)
        prueba('«Practícalo en la misión N» cierra la ventana y lleva a la misión (o al mapa si está bloqueada)', not await pag.is_visible('#ventana-herramientas') and (await pag.is_visible('[id^="vista-mision-"]:not([hidden])') or await pag.is_visible('#vista-mapa')))
        prueba('sin errores de JavaScript', not errores_pagina, errores_pagina)
        await contexto.close()

        print('\n6. TAMAÑOS DE PANTALLA, BOTONES Y NOMBRES')
        for ancho, alto in [(320, 568), (390, 844), (1280, 800)]:
            contexto, pag, errores_pagina = await abrir(nav, estado(), ancho, alto)
            problemas = []
            for pestana in ['datos', 'prompts', 'bulos', 'repaso']:
                await abrir_herramientas(pag, pestana)
                if pestana == 'datos': await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
                if pestana == 'prompts': await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
                if pestana == 'bulos': await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")'); await pag.click('#panel-herramienta button:has-text("Ver el semáforo")')
                if pestana == 'repaso': await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
                d = await pag.evaluate(JS_MEDIDAS)
                if d['desborde'] > 0 or d['pequenos'] or d['sinNombre'] or d['repetidos']: problemas.append((pestana, d))
                await pag.keyboard.press('Escape')
            prueba(f'{ancho}×{alto}: las 6 pestañas sin desborde, con botones de 48 px, con nombre y sin ids repetidos', not problemas, problemas)
            await contexto.close()
        await nav.close()
asyncio.run(principal()); resumen()
