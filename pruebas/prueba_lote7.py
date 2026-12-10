"""Lote 7 (propuesta de modificación de la auditoría): guía docente, aviso de dispositivo compartido, límites de Byte, matiz legal de los 14 años en M8,
aviso previo de la guía de herramientas (M10), M38 con «token» y trazabilidad de los informes QA."""
import asyncio
from comun import *

async def principal():
    guia = (RAIZ / 'docs' / 'guia-docente.md').read_text(encoding='utf-8'); fuente = (RAIZ / 'index.html').read_text(encoding='utf-8')
    qa_py = (RAIZ / 'pruebas' / 'qa_chrome_debug.py').read_text(encoding='utf-8'); qa_html = (RAIZ / 'qa-completo.html').read_text(encoding='utf-8')
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(), 390, 844)

        print('\nGUÍA DOCENTE')
        prueba('la guía distingue recorrido básico (etapas 1 a 4) y ampliación, y ya no dice «etapas 1 a 5»', 'Recorrido básico' in guia and 'etapas 1 a 4' in guia and 'etapas 1 a 5' not in guia)
        prueba('la guía dice que la herramienta no comprende las respuestas y que el docente confirma la nota', 'no comprende las respuestas' in guia and 'confirma tú la valoración' in guia)
        prueba('la guía dice que las estrellas no acreditan comprensión', 'no acreditan por sí solas' in guia)

        print('\nPRIVACIDAD EN EL DISPOSITIVO')
        await pag.evaluate("() => irAPerfiles()"); await pag.wait_for_timeout(200)
        aviso = await pag.locator('#aviso-dispositivo').inner_text()
        prueba('la pantalla de perfiles avisa de que el progreso se guarda en el dispositivo y de que otra persona podría ver el perfil', await pag.locator('#aviso-dispositivo').is_visible() and 'otra persona' in aviso and 'apodo' in aviso, aviso[:60])
        prueba('las herramientas avisan de lo que contiene el archivo de copia antes de guardarlo', 'contiene tu apodo y tu progreso' in await pag.locator('#aviso-copia').text_content())

        print('\nLÍMITES DE BYTE')
        await pag.evaluate("() => irAlMapa()"); await pag.wait_for_timeout(200)
        await abrir_chat(pag)
        saludo = await pag.locator('#chat-mensajes').inner_text()
        prueba('el saludo de Byte dice que es un programa de reglas, que no lo entiende todo y que hable con un adulto de confianza', 'programa de reglas' in saludo and 'no lo entiendo todo' in saludo and 'adulto de confianza' in saludo, saludo[:80])
        await pag.keyboard.press('Escape')

        print('\nMISIONES')
        m8 = await pag.evaluate("listaMisiones[7].explicacion"); visible8 = m8[:m8.index('<details')]
        prueba('M8: la nota visible dice «en España», que la ley fija los 14 años como edad general para consentir, que antes suele requerirse a quienes ejerzan la patria potestad o tutela y que cada app fija sus normas de edad, sin «la ley te deja»', 'en España' in visible8 and 'fija los 14 años como edad general' in visible8 and 'patria potestad o tutela' in visible8 and 'cada app fija sus propias normas de edad' in visible8 and 'te deja dar' not in visible8)
        prueba('M8: «Quiero saber más» cita el artículo 7 de la LOPDGDD y el RGPD, explica que hay otras bases legales y que la edad de cada plataforma la fija el servicio (muchas piden más edad o autorización familiar hasta los 18)', all(x in m8 for x in ('artículo 7 de la LOPDGDD', 'RGPD', 'otras bases legales', 'cada plataforma establece sus propias condiciones de edad', 'hasta los 18')))
        m10 = await pag.evaluate("listaMisiones[9].explicacion")
        prueba('M10: antes de la guía avisa de que no todas las herramientas tienen las mismas normas y de que salir ahí no autoriza a crear una cuenta', 'Antes de usar una herramienta de IA' in m10 and 'no significa que puedas crear una cuenta' in m10)
        titulo38 = await pag.evaluate("listaMisiones[37].titulo")
        prueba('M38: el título dice «predice el siguiente token» y ya no «adivinar la siguiente palabra»', 'predice el siguiente token' in titulo38 and 'adivinar la siguiente palabra' not in fuente, titulo38)
        prueba('M38: el laboratorio habla del siguiente token', 'siguiente token el modelo' in fuente)

        print('\nTRAZABILIDAD DE LOS INFORMES QA')
        prueba('el informe de Python indica tipo de ejecución, commit y sistema', all(k in qa_py for k in ('Tipo de ejecución', 'Commit:', 'Sistema:')))
        prueba('el informe del dispositivo indica el tipo de ejecución y que no vale para otra versión', 'Tipo de ejecución' in qa_html and 'ya no vale para la nueva versión' in qa_html)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
