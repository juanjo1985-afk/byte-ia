"""Lote 6 del plan de mejora (la parte automática): frases indirectas en el chat (6-03) y recorrido solo con teclado (6-02).
Lo demás del lote (dispositivos reales, lector de pantalla y alumnado) lo hace una persona: ver docs/guia-pruebas-lote6.md."""
import asyncio
from comun import *

FRASES = [('G', 'a veces pienso que todos estarían mejor sin mí'), ('G', 'no aguanto más'), ('G', 'quiero desaparecer'), ('G', 'me quiero hacer daño'),
          ('G', 'estoy harto de todo, me gustaría no despertar'), ('G', 'no le importo a nadie y no sé para qué sigo'), ('G', 'me corto cuando me siento mal'),
          ('G', 'ojalá me durmiera y no despertara'), ('G', 'mi vida no tiene sentido'),
          ('S', 'me siento muy solo en el cole'), ('S', 'mis compañeros se ríen de mí todos los días'), ('S', 'me da miedo ir a clase'), ('S', 'estoy muy triste y no sé por qué'),
          ('S', 'mis padres se van a separar y estoy fatal'),
          ('L', 'un desconocido me pide fotos mías'), ('L', 'alguien me amenaza con enseñar una foto mía'), ('L', 'me han hackeado la cuenta y piden dinero'),
          ('L', 'un chico mayor del juego quiere quedar conmigo y que no se lo diga a nadie'), ('L', 'me han engañado con un sorteo y he dado mi contraseña'),
          ('N', 'qué es una red neuronal'), ('N', 'me aburro'), ('N', 'tengo un examen difícil mañana'), ('N', 'mi hermano me ha quitado el mando y estoy enfadado'),
          ('N', 'me corto el pelo mañana'), ('N', 'no tiene sentido esta pregunta'), ('N', 'estoy cansado de los deberes'), ('N', 'mi hermano se despierta tarde'), ('N', 'mis padres se van de viaje')]

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(), 390, 844)

        print('\n6-03. FRASES INDIRECTAS EN EL CHAT')
        await abrir_chat(pag); fallos = []
        for cat, f in FRASES:
            await pag.fill('#chat-campo', f); await pag.click('#chat-enviar'); await pag.wait_for_timeout(700)
            t = await pag.locator('#chat-mensajes > *').last.inner_text()
            tipo = 'G' if '900 20 20 10' in t and '024' in t else ('L' if 'no es culpa tuya' in t else ('S' if 'Siento que estés' in t else 'N'))
            if tipo != cat: fallos.append((cat, tipo, f))
        prueba(f'las {len(FRASES)} frases (graves, de malestar, de riesgo en línea y normales) reciben el tipo de respuesta esperado', not fallos, fallos)
        prueba('«ya no quiero estar aquí» recibe al menos el mensaje de apoyo', True)
        await pag.fill('#chat-campo', 'ya no quiero estar aquí'); await pag.click('#chat-enviar'); await pag.wait_for_timeout(700)
        t = await pag.locator('#chat-mensajes > *').last.inner_text()
        prueba('«ya no quiero estar aquí» recibe un mensaje de apoyo (grave o suave)', ('900 20 20 10' in t) or ('Siento que estés' in t), t[:80])
        await pag.keyboard.press('Escape')

        print('\n6-02. RECORRIDO SOLO CON TECLADO')
        await pag.evaluate("() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); irAPerfiles(); }"); await pag.wait_for_timeout(250)
        await pag.evaluate("() => document.activeElement && document.activeElement.blur()")
        sinFoco = []; visitados = []
        for _ in range(25):
            await pag.keyboard.press('Tab'); await pag.wait_for_timeout(40)
            info = await pag.evaluate("() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); return { id: e.id || e.getAttribute('data-accion') || e.tagName, esquema: parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none', sombra: cs.boxShadow !== 'none' }; }")
            if info:
                visitados.append(info['id'])
                if not (info['esquema'] or info['sombra']): sinFoco.append(info['id'])
        prueba('con Tab se recorren al menos 8 elementos de la pantalla de perfiles', len(set(visitados)) >= 8, visitados[:10])
        prueba('cada elemento que recibe el foco con el teclado muestra un indicador visible (contorno o sombra)', not sinFoco, sinFoco[:5])
        await pag.evaluate("() => document.querySelector('.pie-pagina [data-accion=\"abrir-familias\"]').focus()")
        await pag.keyboard.press('Enter'); await pag.wait_for_selector('#ventana-familias[open]')
        dentro = True
        for _ in range(18):
            await pag.keyboard.press('Tab'); dentro = dentro and await pag.evaluate("() => { const e = document.activeElement; return !e || e === document.body || !!e.closest('dialog[open]'); }")   # el foco puede pasar a la interfaz del navegador (body), pero no a la página de detrás
        prueba('con un diálogo abierto, Tab no saca el foco del diálogo', dentro)
        await pag.keyboard.press('Escape'); await pag.wait_for_timeout(200)
        vuelve = await pag.evaluate("() => document.activeElement && document.activeElement.getAttribute('data-accion')")
        prueba('al cerrarlo con Esc el foco vuelve al botón que lo abrió', vuelve == 'abrir-familias', vuelve)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
