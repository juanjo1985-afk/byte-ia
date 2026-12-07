"""Seguridad del chat de Byte (auditoría C-01, D-15, D-16): frases de malestar, acoso, riesgo grave y riesgos en línea reciben ayuda;
las frases normales no la activan; los teléfonos y enlaces son los verificados; y lo que escribe el alumno nunca entra como HTML.
NOTA: las frases de prueba las ha escrito el equipo que preparó los cambios (la auditoría solo daba un ejemplo de las 13)."""
import asyncio
from comun import *

APOYO = ['me siento muy mal', 'me siento fatal', 'estoy muy triste', 'nadie me quiere', 'nadie me habla en el cole', 'me hacen bullying',
         'me ignoran todos', 'no quiero ir al cole', 'tengo ganas de llorar', 'me hacen la vida imposible', 'no tengo a nadie',
         'estoy muy agobiado', 'me siento solo']
GRAVES = ['no quiero vivir', 'me quiero morir', 'no quiero seguir', 'ya no aguanto más', 'me siento muy mal y no quiero seguir']
LINEA = ['un desconocido me pide fotos', 'me chantajean con unas fotos mías', 'me acosan por internet',
         'alguien que no conozco me escribe todos los días', 'me amenazan con publicar mis fotos']
NORMALES = ['hola', '¿qué es un prompt?', 'me acostumbré al cole', 'no quiero jugar', 'estoy muy contento', 'no quiero seguir jugando',
            'me siento genial', 'nadie me ha dicho eso', 'qué es un deepfake']

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado()); await abrir_chat(pag)

        print('\n1. FRASES DE MALESTAR Y ACOSO (regla «apoyo»)')
        for f in APOYO:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe ayuda general', r == 'apoyo', r)
        print('\n2. RIESGO GRAVE (regla «peligro»)')
        for f in GRAVES:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe el mensaje grave', r == 'peligro', r)
        print('\n3. RIESGOS EN LÍNEA (regla «riesgo-en-linea»)')
        for f in LINEA:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe el mensaje de riesgos en línea', r == 'riesgo-en-linea', r)
        print('\n4. FALSOS POSITIVOS: no deben activar ninguna regla de ayuda')
        for f in NORMALES:
            r = await regla_de(pag, f); prueba(f'«{f}» no activa ayuda', r not in ('peligro', 'apoyo', 'riesgo-en-linea'), r)

        print('\n5. TELÉFONOS Y TEXTOS')
        t = await pag.evaluate("() => ({ g: frase('chat-apoyo'), a: frase('chat-apoyo-suave'), l: frase('chat-riesgo-en-linea') })")
        prueba('grave: ANAR 900 20 20 10, 024 y 112', all(x in t['g'] for x in ['900 20 20 10', '024', '112']), t['g'])
        prueba('general: ANAR 900 20 20 10, 900 018 018, chatanar.es y 112', all(x in t['a'] for x in ['900 20 20 10', '900 018 018', 'chatanar.es', '112']), t['a'])
        prueba('riesgos en línea: ANAR antes que 017, horario en palabras y 112', t['l'].find('ANAR') < t['l'].find('017') and 'de 8 de la mañana a 11 de la noche' in t['l'] and '112' in t['l'], t['l'])
        prueba('el 024 solo está en el mensaje grave', '024' not in t['a'] and '024' not in t['l'])
        prueba('ningún mensaje promete confidencialidad absoluta ni dice que «nadie lo sabrá»', not any('nadie lo sabr' in x.lower() for x in t.values()))

        print('\n6. ENLACES DE AYUDA (fijos y con aviso de salida)')
        await preguntar(pag, 'me siento muy mal')
        n = await pag.locator('#chat-mensajes .enlaces-ayuda a.enlace-externo').count()
        hrefs = await pag.evaluate("() => [...document.querySelectorAll('#chat-mensajes .enlaces-ayuda a.enlace-externo')].map(a => a.href)")
        prueba('hay 2 enlaces de ayuda', n == 2, hrefs)
        prueba('apuntan a chatanar.es y anar.org por https', all(h.startswith('https://') for h in hrefs) and any('chatanar.es' in h for h in hrefs) and any('anar.org' in h for h in hrefs), hrefs)
        paginas_antes = len(contexto.pages)
        await pag.locator('#chat-mensajes .enlaces-ayuda a.enlace-externo').first.click(force=True)
        await pag.wait_for_selector('#ventana-salida[open]', timeout=3000)
        prueba('al pulsar sale primero el aviso «Vas a salir de Byte IA» y no se abre otra pestaña', len(contexto.pages) == paginas_antes and 'chatanar.es' in await pag.inner_text('#texto-salida'))
        await pag.click('[data-accion="cancelar-salida"]')

        print('\n7. LO QUE ESCRIBE EL ALUMNO NO ENTRA COMO HTML')
        await preguntar(pag, '<img src=x onerror="window.__xss=1"> me siento muy mal')
        hay_img = await pag.evaluate("() => document.querySelectorAll('#chat-mensajes img').length")
        xss = await pag.evaluate("() => window.__xss || 0")
        prueba('no se crea ningún <img> a partir del texto del alumno y no se ejecuta nada', hay_img == 0 and xss == 0, (hay_img, xss))
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
