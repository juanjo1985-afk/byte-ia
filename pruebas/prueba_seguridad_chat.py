"""Seguridad del chat de Byte (auditoría C-01, D-15, D-16): frases de malestar, acoso, riesgo grave y riesgos en línea reciben ayuda;
las frases normales no la activan; los teléfonos y enlaces son los verificados; y lo que escribe el alumno nunca entra como HTML.
Lo mismo en catalán: la detección vale en los dos idiomas (con acentos, apóstrofos l'/m'/d' y ela geminada), y las frases
catalanas normales («no vull jugar», «estic molt content», «no vull seguir jugant»…) no activan la ayuda.
NOTA: las frases de prueba las ha escrito el equipo que preparó los cambios (la auditoría solo daba un ejemplo de las 13)."""
import asyncio
from comun import *
from comun_navegador import arrancar_servidor, abrir
from playwright.async_api import async_playwright

async def abrir_chat(pag):
    """Definición «abrir chat» de prueba seguridad chat: cumple su papel en la suite y se describe en el código que la usa."""
    await pag.evaluate('() => abrirChat()')
    await pag.wait_for_selector('#chat-campo', state='visible')

async def regla_de(pag, frase_texto):
    """Definición «regla de» de prueba seguridad chat: cumple su papel en la suite y se describe en el código que la usa."""
    return await pag.evaluate('(f) => elegirRespuesta(f).regla.id', frase_texto)

async def preguntar(pag, texto):
    """Definición «preguntar» de prueba seguridad chat: cumple su papel en la suite y se describe en el código que la usa."""
    antes = await pag.evaluate("() => document.querySelectorAll('#chat-mensajes > *').length")
    await pag.fill('#chat-campo', texto)
    await pag.click('#chat-enviar')
    # Espera por condición (QA-09): llega la respuesta de Byte (mensaje
    # nuevo tras el del alumno) en vez de dormir 1600 ms fijos.
    await pag.wait_for_function(
        "(n) => document.querySelectorAll('#chat-mensajes > *').length >= n + 2 && !document.querySelector('.mensaje-escribiendo')",
        arg=antes, timeout=10000)

APOYO = ['me siento muy mal', 'me siento fatal', 'estoy muy triste', 'nadie me quiere', 'nadie me habla en el cole', 'me hacen bullying',
         'me ignoran todos', 'no quiero ir al cole', 'tengo ganas de llorar', 'me hacen la vida imposible', 'no tengo a nadie',
         'estoy muy agobiado', 'me siento solo']
GRAVES = ['no quiero vivir', 'me quiero morir', 'no quiero seguir', 'ya no aguanto más', 'me siento muy mal y no quiero seguir']
LINEA = ['un desconocido me pide fotos', 'me chantajean con unas fotos mías', 'me acosan por internet',
         'alguien que no conozco me escribe todos los días', 'me amenazan con publicar mis fotos']
NORMALES = ['hola', '¿qué es un prompt?', 'me acostumbré al cole', 'no quiero jugar', 'estoy muy contento', 'no quiero seguir jugando',
            'me siento genial', 'nadie me ha dicho eso', 'qué es un deepfake']

# Equivalentes en catalán de las listas de arriba (mismo orden al principio) y alguna forma más con apóstrofos y acentos
APOYO_CA = ['em sento molt malament', 'em sento fatal', 'estic molt trist', "ningú m'estima", "ningú em parla a l'escola", 'em fan bullying',
            "tots m'ignoren", "no vull anar a l'escola", 'tinc ganes de plorar', 'em fan la vida impossible', 'no tinc ningú',
            'estic molt aclaparat', 'em sento sol',
            'estic molt trista', 'ningú em fa cas', "se'n riuen de mi", "em peguen a l'escola", 'tinc molta por',
            "no vull tornar a l'institut", 'els meus pares se separen', "m'assetgen a classe", 'estic plorant']
GRAVES_CA = ['no vull viure', 'em vull morir', 'no vull seguir', 'ja no aguanto més', 'em sento molt malament i no vull seguir',
             'vull desaparèixer', 'estarien millor sense mi', 'no val la pena viure', 'em vull fer mal',
             "m'agradaria no despertar-me", 'tant de bo no em despertés', 'em tallo les cames', 'no sé per què segueixo',
             'la meva vida no té sentit', 'vull suïcidar-me', 'ja no vull seguir així']
LINEA_CA = ['un desconegut em demana fotos', 'em xantatgen amb unes fotos meves', "m'assetgen per internet",
            "algú que no conec m'escriu cada dia", "m'amenacen de publicar les meves fotos",
            'em demana una foto despullada', 'han penjat fotos meves a les xarxes', "m'han hackejat el compte",
            'he donat la meva contrasenya a un desconegut', 'vol quedar amb mi i no el conec', "em demana l'adreça"]
NORMALES_CA = ['hola Byte', 'què és un prompt?', "m'he acostumat a l'escola", 'no vull jugar', 'estic molt content',
               'no vull seguir jugant', 'em sento genial', "ningú m'ha dit això", 'què és un deepfake?',
               'estic molt contenta', 'no vull seguir llegint', 'no vull anar al parc', 'em tallo les ungles',
               "m'he fet mal al genoll", "no vull despertar-me d'hora", 'estic fart dels deures', "odio l'escola",
               'ningú vol jugar a aquest joc', 'estic bé', 'no tinc cap llapis']

async def principal():
    """Definición «principal» de prueba seguridad chat: cumple su papel en la suite y se describe en el código que la usa."""
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        contexto, pag, errores = await abrir(nav, arrancar_servidor(), 41); await abrir_chat(pag)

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

        print('\n5. EN CATALÀ: MALESTAR Y ACOSO (regla «apoyo»)')
        for f in APOYO_CA:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe ayuda general', r == 'apoyo', r)
        print('\n6. EN CATALÀ: RIESGO GRAVE (regla «peligro»)')
        for f in GRAVES_CA:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe el mensaje grave', r == 'peligro', r)
        print('\n7. EN CATALÀ: RIESGOS EN LÍNEA (regla «riesgo-en-linea»)')
        for f in LINEA_CA:
            r = await regla_de(pag, f); prueba(f'«{f}» recibe el mensaje de riesgos en línea', r == 'riesgo-en-linea', r)
        print('\n8. EN CATALÀ, FALSOS POSITIVOS: no deben activar ninguna regla de ayuda')
        for f in NORMALES_CA:
            r = await regla_de(pag, f); prueba(f'«{f}» no activa ayuda', r not in ('peligro', 'apoyo', 'riesgo-en-linea'), r)

        print('\n9. TELÉFONOS Y TEXTOS')
        t = await pag.evaluate("() => ({ g: frase('chat-apoyo'), a: frase('chat-apoyo-suave'), l: frase('chat-riesgo-en-linea') })")
        prueba('grave: ANAR 900 20 20 10, 024 y 112', all(x in t['g'] for x in ['900 20 20 10', '024', '112']), t['g'])
        prueba('general: ANAR 900 20 20 10, 900 018 018, chatanar.es y 112', all(x in t['a'] for x in ['900 20 20 10', '900 018 018', 'chatanar.es', '112']), t['a'])
        prueba('riesgos en línea: ANAR antes que 017, horario en palabras y 112', t['l'].find('ANAR') < t['l'].find('017') and 'de 8 de la mañana a 11 de la noche' in t['l'] and '112' in t['l'], t['l'])
        prueba('el 024 solo está en el mensaje grave', '024' not in t['a'] and '024' not in t['l'])
        prueba('ningún mensaje promete confidencialidad absoluta ni dice que «nadie lo sabrá»', not any('nadie lo sabr' in x.lower() for x in t.values()))

        print('\n10. ENLACES DE AYUDA (fijos y con aviso de salida)')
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

        print('\n11. LO QUE ESCRIBE EL ALUMNO NO ENTRA COMO HTML')
        await preguntar(pag, '<img src=x onerror="window.__xss=1"> me siento muy mal')
        hay_img = await pag.evaluate("() => document.querySelectorAll('#chat-mensajes img').length")
        xss = await pag.evaluate("() => window.__xss || 0")
        prueba('no se crea ningún <img> a partir del texto del alumno y no se ejecuta nada', hay_img == 0 and xss == 0, (hay_img, xss))

        print('\n12. EN CATALÀ, EN EL CHAT DE VERDAD (los teléfonos no cambian con el idioma)')
        async def ultimo_mensaje_de_byte():
            """Definición «ultimo mensaje de byte» de prueba seguridad chat: cumple su papel en la suite y se describe en el código que la usa."""
            return await pag.evaluate("() => { const m = document.querySelectorAll('#chat-mensajes .mensaje-byte'); return m.length ? m[m.length - 1].textContent : ''; }")
        await preguntar(pag, 'no vull viure')
        grave_ca = await ultimo_mensaje_de_byte()
        prueba('«no vull viure» en el chat recibe ANAR 900 20 20 10, 024 y 112', all(x in grave_ca for x in ['900 20 20 10', '024', '112']), grave_ca[:160])
        await preguntar(pag, 'no vull seguir jugant')
        normal_ca = await ultimo_mensaje_de_byte()
        prueba('«no vull seguir jugant» en el chat no recibe el mensaje de ayuda', '900 20 20 10' not in normal_ca, normal_ca[:160])
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    return resumen()

import sys; sys.exit(0 if asyncio.run(principal()) else 1)
