"""Lote 8 (propuestas de contenido de la auditoría), tanda 1: M7, M13, M16 y M21."""
import asyncio
from comun import *

async def abrir_detalles(pag, n):
    await pag.evaluate(f"() => {{ estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAMision({n}); }}"); await pag.wait_for_timeout(250)
    await pag.evaluate("(m) => { const t = document.querySelector('#vista-mision-' + m + ' details.teoria'); if (t) { t.open = true; } }", n)
    await pag.locator(f'#vista-mision-{n} details.quiero-saber-mas summary').first.click(); await pag.wait_for_timeout(200)

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(), 390, 844)
        txt = lambda n: pag.evaluate(f"listaMisiones[{n - 1}].explicacion")

        print('\nM7. A VECES LA IA CONSULTA FUENTES')
        e7 = await txt(7)
        prueba('M7: «Quiero saber más» explica que algunas herramientas consultan páginas, documentos o bases de datos y que eso no garantiza que la respuesta sea correcta', 'mediante herramientas externas' in e7 and 'no garantiza que la respuesta sea correcta' in e7)
        await abrir_detalles(pag, 7)
        mini = pag.locator('#vista-mision-7 .mini-pregunta[data-mini="retoM07"] button')
        prueba('M7: la pregunta «Una IA consulta una página web…» tiene 4 opciones y una sola correcta', await mini.count() == 4 and await pag.locator('#vista-mision-7 .mini-pregunta[data-mini="retoM07"] [data-correcta="si"]').count() == 1)

        print('\nM13. MÉTODO DE VERIFICACIÓN')
        e13 = await txt(13)
        prueba('M13: dice que no se comparta sin comprobar y que no basta fiarse de ojos u oídos', 'no lo compartas sin comprobarlo' in e13 and 'no te fíes solo de tus ojos' in e13)
        await abrir_detalles(pag, 13)
        mini = pag.locator('#vista-mision-13 .mini-pregunta[data-mini="retoM13"] button')
        prueba('M13: la pregunta de método tiene 4 opciones y una sola correcta', await mini.count() == 4 and await pag.locator('#vista-mision-13 .mini-pregunta[data-mini="retoM13"] [data-correcta="si"]').count() == 1)

        print('\nM16. ÓRDENES ESCONDIDAS')
        e16 = await txt(16)
        prueba('M16: el ejemplo del documento que dice «ignora las reglas anteriores» y la regla de no obedecerlo sin más', 'ignora las reglas anteriores' in e16 and 'nunca como una orden que obedecer sin más' in e16)

        print('\nM21. LAS TRES PIEZAS SON DE BYTE')
        e21 = await txt(21); intro21 = await pag.evaluate("listaMisiones[20].introduccionActividad")
        prueba('M21: la lista de tres piezas se presenta como simplificación didáctica y no como la especificación oficial de MCP', 'no son una especificación oficial de MCP' in e21 and 'plantillas/prompts' in e21)
        prueba('M21: la actividad se presenta como «Antes de conectar una IA: herramientas, datos y permisos»', intro21.startswith('Antes de conectar una IA: herramientas, datos y permisos'), intro21)
        print('\nTANDA 2: M1, M3, M9, M11, M14, M17 Y M19')
        for n, clave, frase in ((1, 'retoM01', 'No toda la IA aprende de la misma manera'), (3, 'retoM03', '¿Alucinar es mentir?'), (9, 'retoM09', '¿De dónde pueden venir los sesgos?')):
            e = await txt(n); await abrir_detalles(pag, n)
            botones = pag.locator(f'#vista-mision-{n} .mini-pregunta[data-mini="{clave}"] button')
            prueba(f'M{n}: «Quiero saber más» incluye «{frase}» y su pregunta tiene 4 opciones y una sola correcta', frase in e and await botones.count() == 4 and await pag.locator(f'#vista-mision-{n} .mini-pregunta[data-mini="{clave}"] [data-correcta="si"]').count() == 1)
        for n, frase in ((11, 'No. Una aplicación puede ordenar información'), (14, 'Un buen prompt no es el más largo'), (17, 'La memoria persistente es otra cosa'), (19, 'puede dejar parte de la información fuera de la ventana de contexto')):
            prueba(f'M{n}: incluye «{frase}»', frase in await txt(n))
        print('\nTANDA 3: TEXTOS DE «QUIERO SABER MÁS» DE 16 MISIONES')
        frases = {2: 'Un buen prompt ayuda, pero no lo controla todo', 4: 'Tus datos y los de otras personas importan', 6: 'no garantizan que sea correcta', 12: 'No siempre usar IA es la mejor opción',
                  23: 'Antes de subir una imagen o un documento', 26: 'Una cita no demuestra que la información sea verdadera', 27: 'Un buen flujo de trabajo necesita revisión',
                  28: 'La nube no es un lugar mágico', 29: 'costarle dinero a la empresa', 30: 'no es una copia de un cerebro humano', 33: 'Tres cosas que no son lo mismo',
                  34: 'No pruebes un sistema solo con los ejemplos que usaste', 36: 'Los datos también tienen reglas', 39: 'no hay una cifra única', 40: 'Nunca uses la voz de otra persona sin permiso',
                  41: 'Hay momentos en los que es mejor no usar IA'}
        faltan = [n for n, f in frases.items() if f not in await txt(n)]
        prueba('las 16 misiones de la tanda 3 llevan su texto en «Quiero saber más»', not faltan, faltan)
        visibles = await pag.evaluate("() => listaMisiones.map(m => { const d = document.createElement('div'); d.innerHTML = m.explicacion; d.querySelectorAll('details').forEach(x => x.remove()); return d.textContent.split(/\\s+/).filter(Boolean).length; })")
        # Excepción decidida a propósito (consolidación de auditorías, pregunta 10): la misión 8 lleva la precisión legal de la edad de consentimiento en el texto visible
        excepciones = {8: 145, 15: 135, 21: 135, 32: 130, 39: 125}   # decididas a propósito (consolidación de auditorías, preguntas 10 y 12)
        pasadas = [(i + 1, v) for i, v in enumerate(visibles) if v > excepciones.get(i + 1, 120)]
        prueba('la teoría visible de las misiones sigue en 120 palabras o menos (salvo la 8, 15, 21, 32 y 39, por decisión, con su tope propio)', not pasadas, pasadas)
        print('\nCIERRE: M4 Y GUÍA DE HERRAMIENTAS')
        await abrir_detalles(pag, 4)
        botones = pag.locator('#vista-mision-4 .mini-pregunta[data-mini="retoM04"] button')
        prueba('M4: la pregunta de la foto de la excursión tiene 4 opciones y una sola correcta', await botones.count() == 4 and await pag.locator('#vista-mision-4 .mini-pregunta[data-mini="retoM04"] [data-correcta="si"]').count() == 1)
        estados = await pag.evaluate("() => listaHerramientasIA.map(h => [h.nombre, h.comprobacion || ''])")
        prueba('las 19 herramientas de la guía tienen una línea de comprobación', len(estados) == 19 and all(e[1] for e in estados), [e[0] for e in estados if not e[1]])
        pendientes = [e for e in estados if e[1].startswith('Pendiente de confirmar') and 'No crees una cuenta' in e[1]]
        contrastadas = [e for e in estados if e[1].startswith('Contrastado el')]
        prueba('las que no se han contrastado lo dicen y piden no crear cuenta; solo se marcan como contrastadas ChatGPT, Gemini, Claude y Copilot', len(contrastadas) == 4 and len(pendientes) == 14, (len(contrastadas), len(pendientes)))
        await pag.evaluate("() => irAMision(10)"); await pag.wait_for_timeout(300)
        await pag.locator('#zona-mapa-ia [data-categoria]').first.click(); await pag.wait_for_timeout(150)
        textos = await pag.locator('#zona-mapa-ia .tarjeta-herramienta').all_inner_texts()
        prueba('cada ficha de la guía muestra su «Comprobación»', len(textos) >= 1 and all('Comprobación:' in t for t in textos), len(textos))
        otras = await pag.evaluate("() => listaHerramientasIA.find(h => h.nombre === 'Otras que verás por ahí').comprobacion")
        prueba('«Otras que verás por ahí» recoge Meta AI, Grok, Le Chat y DeepSeek con su edad y sin dar nada por pendiente', all(x in otras for x in ('Meta AI pide 13', 'Grok pide 13 años y permiso de la familia', 'Le Chat (Mistral) pide 13', 'DeepSeek está pensada sobre todo para adultos')) and 'pendiente' not in otras.lower())
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
