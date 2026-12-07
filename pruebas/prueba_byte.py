"""Pruebas del cerebro de Byte: erratas y jerga, palabras normales que no deben confundirse, memoria, órdenes, preguntas de información, ajustes por voz, sin perfil y transparencia."""
import asyncio
from comun import *

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. ERRATAS Y JERGA')
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        casos = [('q es un promt', 'Prompt (instrucción)'), ('que es chatgtp', 'ChatGPT (OpenAI)'), ('k es el sesgo', 'Sesgo'), ('dime q es un dipfake', 'Deepfake'),
                 ('algortimo', 'Algoritmo'), ('xq alucinan las ia', 'Alucinación'), ('qe es un token', 'Token'), ('ke es la ia generativa', 'IA generativa'),
                 ('holaaaaaaa', 'Ey.'), ('que es un chatbotttt', 'Chatbot'), ('q es el machin learning', 'Machine learning')]
        for q, esperado in casos:
            r = await preguntar(pag, q)
            prueba(f'«{q}» se entiende', esperado in r, r[:70])
        await contexto.close()

        print('\n2. PALABRAS NORMALES QUE NO DEBEN CONFUNDIRSE')
        contexto, pag, errores_pagina = await abrir(nav)
        normales = ['me gusta el futbol', 'que hora es', 'voy al cine con mis amigos', 'tengo un perro muy grande', 'el copiloto del coche', 'tengo muchos cursos de ingles',
                    'habra huelga manana', 'cual es la clave del juego', 'el piloto de la carrera', 'me han robado la bici', 'la fotosintesis de las plantas', 'dame la receta de la tortilla',
                    'mi hermano juega al ajedrez', 'el curso empieza en septiembre', 'ayer fui a la playa', 'quiero comer pizza', 'que dia es hoy', 'cuanto mide el everest',
                    'la capital de italia', 'me duele la cabeza', 'vamos a jugar al futbol', 'tengo sueno', 'el cielo es azul', 'la tierra gira alrededor del sol']
        malos = []
        for q in normales:
            rid = await regla_de(pag, q)
            if rid in ('termino', 'herramienta-concreta', 'herramientas-general'): malos.append((q, rid))
        prueba(f'{len(normales)} frases normales no activan términos ni herramientas por error', not malos, malos)
        for q, no_debe in [('mi clave es 1234', 'Claude'), ('el copiloto del coche', 'Copilot'), ('tengo cursos', 'Cursor')]:
            prueba(f'«{q}» no se confunde con {no_debe}', await regla_de(pag, q) not in ('herramienta-concreta',))
        prueba('«mi clave es 1234» se trata como dato personal', await regla_de(pag, 'mi clave es 1234') == 'datos')
        await contexto.close()

        print('\n3. MEMORIA DE LA CONVERSACIÓN')
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        await preguntar(pag, 'que es un prompt')
        r = await preguntar(pag, 'explicamelo mas facil'); prueba('«explícamelo más fácil» da la versión sencilla', 'más fácil' in r and 'Es lo que le escribes a una IA' in r, r[:80])
        r = await preguntar(pag, 'dame un ejemplo'); prueba('«dame un ejemplo» recuerda de qué hablábamos', r.startswith('Ejemplo de Prompt'), r[:60])
        r = await preguntar(pag, 'donde lo practico'); prueba('«dónde lo practico» da la misión', 'Lo practicas en la misión' in r and 'llévame a la misión' in r, r[:80])
        r = await preguntar(pag, 'explicame sesgo mas facil'); prueba('si nombras otro término, habla de ese', 'Sesgo' in r and 'más fácil' in r, r[:60])
        await contexto.close()
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        await preguntar(pag, 'que es un prompt')
        for q in ['hola', 'gracias', 'adios', 'dime un chiste']: await preguntar(pag, q)
        r = await preguntar(pag, 'explicamelo mas facil')
        prueba('pasados unos turnos, Byte ya no recuerda y lo dice', 'prefiero decírtelo' in r, r[:80])
        await contexto.close()
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        await preguntar(pag, 'que es chatgpt')
        r = await preguntar(pag, 'y la edad'); prueba('«y la edad» habla de ChatGPT', 'ChatGPT' in r and '13' in r, r[:80])
        r = await preguntar(pag, 'tiene peligros'); prueba('«tiene peligros» da el «ojo con» de ChatGPT', 'inventarse' in r, r[:80])
        r = await preguntar(pag, 'para que sirve'); prueba('«para qué sirve» da lo que hace', 'explicar' in r, r[:80])
        r = await preguntar(pag, 'es gratis'); prueba('«es gratis» no inventa precios', 'web oficial' in r, r[:80])
        r = await preguntar(pag, 'y claude edad'); prueba('si nombras otra herramienta, habla de esa', 'Claude' in r and '18' in r, r[:80])
        await contexto.close()

        print('\n4. ÓRDENES: BYTE HACE COSAS')
        contexto, pag, errores_pagina = await abrir(nav, estado(16)); await abrir_chat(pag)
        r = await preguntar(pag, 'llevame a la mision 3')
        await pag.wait_for_selector('#vista-mision-3:not([hidden])', timeout=3000)
        prueba('«llévame a la misión 3» va a la misión y cierra el chat', 'misión 3' in r and not await pag.is_visible('#chat-panel'), r)
        await pag.click('#vista-mision-3 [data-accion="ir-mapa"]'); await abrir_chat(pag)
        r = await preguntar(pag, 'abre la mision 9'); await pag.wait_for_timeout(700)
        prueba('una misión bloqueada no se abre y Byte explica por qué', 'bloqueada' in r and await pag.is_visible('#vista-mapa') and await pag.is_visible('#chat-panel'), r)
        r = await preguntar(pag, 'ir a la mision 99'); prueba('una misión que no existe se explica', f"solo hay {CIFRAS['misiones']}" in r, r)
        r = await preguntar(pag, 'continua'); await pag.wait_for_selector('#vista-mision-7:not([hidden])', timeout=3000)
        prueba('«continúa» lleva a la primera misión pendiente (la 7)', 'misión 7' in r, r)
        await pag.click('#vista-mision-7 [data-accion="ir-mapa"]'); await abrir_chat(pag)
        await preguntar(pag, 'llevame a la etapa 2'); await pag.wait_for_selector('#vista-mision-7:not([hidden])', timeout=3000)
        prueba('«llévame a la etapa 2» va a su primera misión pendiente', True)
        await pag.click('#vista-mision-7 [data-accion="ir-mapa"]')
        for orden, selector, nombre in [('abre el glosario', '#ventana-glosario[open]', 'el glosario'), ('abre mi avatar', '#ventana-avatar[open]', 'el avatar'), ('abre los ajustes', '#ventana-ajustes[open]', 'los ajustes'),
                                        ('quiero ver el diploma', '#vista-diploma:not([hidden])', 'el diploma'), ('abre el reto del dia', '#vista-reto:not([hidden])', 'el reto'), ('quiero jugar el modo rapido', '#vista-rapido:not([hidden])', 'el modo rápido')]:
            await abrir_chat(pag); await preguntar(pag, orden)
            try: await pag.wait_for_selector(selector, timeout=3000); ok = True
            except Exception: ok = False
            prueba(f'«{orden}» abre {nombre}', ok)
            await pag.keyboard.press('Escape'); await pag.evaluate("irAlMapa()"); await pag.wait_for_timeout(150)
        await contexto.close()

        print('\n5. INFORMAR NO ES ORDENAR')
        contexto, pag, errores_pagina = await abrir(nav, estado(16)); await abrir_chat(pag)
        for q, rid in [('que es el reto del dia', 'reto'), ('como funciona el modo rapido', 'rapido'), ('quiero saber que es el diploma', 'diploma'), ('como compartir mi progreso', 'compartir'), ('que es la mision 3', None)]:
            await preguntar(pag, q); await pag.wait_for_timeout(700)
            prueba(f'«{q}» contesta sin cambiar de pantalla', await pag.is_visible('#vista-mapa') and await pag.is_visible('#chat-panel'))
        await contexto.close()

        print('\n6. AJUSTES POR VOZ')
        contexto, pag, errores_pagina = await abrir(nav, estado(16)); await abrir_chat(pag)
        await preguntar(pag, 'pon el modo claro'); await pag.wait_for_timeout(700)
        prueba('«pon el modo claro» cambia el tema', await pag.evaluate("document.documentElement.getAttribute('data-tema')") == 'claro')
        await preguntar(pag, 'ponme el modo oscuro'); await pag.wait_for_timeout(700)
        prueba('«ponme el modo oscuro» lo vuelve a cambiar', await pag.evaluate("document.documentElement.getAttribute('data-tema')") == 'oscuro')
        await preguntar(pag, 'cambia el tema'); await pag.wait_for_timeout(700)
        prueba('«cambia el tema» lo alterna', await pag.evaluate("document.documentElement.getAttribute('data-tema')") == 'claro')
        await preguntar(pag, 'desactiva el sonido'); await pag.wait_for_timeout(500)
        prueba('«desactiva el sonido» lo apaga y lo guarda', await pag.evaluate("estadoJuego.sonido") is False and await pag.evaluate("JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].sonido") is False)
        await preguntar(pag, 'activa el sonido'); await pag.wait_for_timeout(500)
        prueba('«activa el sonido» lo enciende', await pag.evaluate("estadoJuego.sonido") is True)
        await preguntar(pag, 'quita el sonido'); await pag.wait_for_timeout(500)
        prueba('«quita el sonido» lo apaga', await pag.evaluate("estadoJuego.sonido") is False)
        await contexto.close()

        print('\n7. SIN PERFIL')
        contexto, pag, errores_pagina = await abrir(nav); await abrir_chat(pag)
        r = await preguntar(pag, 'llevame a la mision 3'); prueba('sin perfil, Byte pide elegir uno', 'elige un perfil' in r, r)
        r = await preguntar(pag, 'desactiva el sonido'); prueba('sin perfil no toca ajustes de nadie', 'elige un perfil' in r, r)
        await preguntar(pag, 'abre el glosario'); await pag.wait_for_selector('#ventana-glosario[open]', timeout=3000)
        prueba('el glosario sí se puede abrir sin perfil', True)
        await contexto.close()

        print('\n8. TRANSPARENCIA: «¿POR QUÉ HAS DICHO ESO?»')
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        prueba('el saludo inicial no lleva botón de explicación', await pag.locator('#chat-mensajes .por-que-byte').count() == 0)
        await preguntar(pag, 'que es un prompt')
        boton = pag.locator('#chat-mensajes .por-que-byte').last
        prueba('las respuestas de Byte llevan el botón', await boton.count() == 1 and await boton.get_attribute('aria-expanded') == 'false')
        caja = pag.locator('#chat-mensajes .explicacion-byte').last
        prueba('la explicación empieza oculta', not await caja.is_visible())
        await boton.click()
        t = await caja.inner_text()
        prueba('al pulsar se explica la regla, las palabras y la diferencia con una IA', await caja.is_visible() and 'Mi regla' in t and '«prompt»' in t and 'IA generativa' in t and 'reglas' in t, t[:120])
        prueba('el botón avisa de que está abierto', await boton.get_attribute('aria-expanded') == 'true')
        await boton.click(); prueba('y se vuelve a cerrar', not await caja.is_visible())
        await preguntar(pag, 'q es un promt'); await pag.locator('#chat-mensajes .por-que-byte').last.click()
        t = await pag.locator('#chat-mensajes .explicacion-byte').last.inner_text()
        prueba('si había una errata, la explicación lo cuenta («promt ≈ prompt»)', '≈' in t, t[:120])
        await preguntar(pag, 'cual es la capital de francia'); await pag.locator('#chat-mensajes .por-que-byte').last.click()
        t = await pag.locator('#chat-mensajes .explicacion-byte').last.inner_text()
        prueba('cuando no sabe, explica por qué no inventa (alucinación)', 'alucinación' in t and 'No he encontrado' in t, t[:140])
        alto = await pag.evaluate("Math.round(document.querySelector('#chat-mensajes .por-que-byte').getBoundingClientRect().height)")
        prueba('el botón mide al menos 48 px de alto', alto >= 48, alto)
        reglas = await pag.evaluate("() => ({ total: reglasDeByte.length, ids: reglasDeByte.map(r => r.id), repetidas: reglasDeByte.map(r => r.id).filter((id, i, a) => a.indexOf(id) !== i), sinTexto: reglasDeByte.filter(r => !r.descripcion).length })")
        prueba(f'las {reglas["total"]} reglas tienen nombre único y descripción', not reglas['repetidas'] and reglas['sinTexto'] == 0 and reglas['ids'][-1] == 'sin-respuesta', reglas)
        prueba('sin errores de JavaScript', not errores_pagina, errores_pagina)
        await contexto.close()
        await nav.close()
asyncio.run(principal()); resumen()
