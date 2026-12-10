"""Política de seguridad del navegador (CSP parcial de privacidad): la web declara que no se conecte con otros sitios ni cargue imágenes, fuentes o medios de fuera.
Se comprueba que está declarada, que no salta ninguna infracción al usar la web, y que el navegador bloquea de verdad una conexión y una imagen de otro sitio."""
import asyncio
from comun import *

SEGUIMIENTO = "window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.effectiveDirective + ' ' + e.blockedURI));"   # se anota desde el primer instante de la carga

async def principal():
    web = (RAIZ / 'index.html').read_text(encoding='utf-8'); examen = (RAIZ / 'examen.html').read_text(encoding='utf-8')
    exigidas = ("connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'", "img-src 'self' data: blob:", "font-src 'self'")
    for nombre, texto in (('index.html', web), ('examen.html', examen)):
        meta = texto[texto.index('http-equiv="Content-Security-Policy"'):][:400]
        prueba(f'{nombre} declara la política con todas las reglas de privacidad', all(x in meta for x in exigidas), meta[:160])
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto = await nav.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark'); await contexto.add_init_script(SEGUIMIENTO)
        pag = await contexto.new_page(); errores = []; pag.on('pageerror', lambda e: errores.append(str(e)))
        consola = []; pag.on('console', lambda m: consola.append(m.text) if 'Content Security Policy' in m.text else None)
        await pag.goto(URL); await pag.evaluate("(d) => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d))", estado()); await pag.reload()
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(300)

        print('\nLA WEB FUNCIONA CON LA POLÍTICA PUESTA (SIN INFRACCIONES)')
        await pag.evaluate("() => irAPerfiles()"); await pag.wait_for_timeout(150)
        for accion in ('abrir-privacidad', 'abrir-familias'):
            await pag.click(f'.pie-pagina [data-accion="{accion}"]'); await pag.wait_for_timeout(150); await pag.keyboard.press('Escape')
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(300)   # irAPerfiles() cierra la sesión del perfil: se vuelve a entrar
        await pag.evaluate("() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAlMapa(); }"); await pag.wait_for_timeout(200)
        for n in (1, 5, 10, 24, 40):
            await pag.evaluate(f"() => irAMision({n})"); await pag.wait_for_timeout(200)
        await pag.evaluate("() => abrirAjustes()"); await pag.wait_for_timeout(150); await pag.keyboard.press('Escape')
        await pag.evaluate("() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); irAMision(1); }"); await pag.wait_for_timeout(300)
        await pag.evaluate("() => { const d = document.querySelector('#vista-mision-1 details.teoria'); if (d) { d.open = true; } }"); await pag.wait_for_timeout(200)
        await pag.click('#vista-mision-1 [data-accion="abrir-video"]'); await pag.wait_for_timeout(300); await pag.keyboard.press('Escape')
        await abrir_chat(pag); url_antes = pag.url; mensajes_antes = await pag.locator('#chat-mensajes > *').count()
        await pag.fill('#chat-campo', 'hola'); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(700)
        chat_sin_navegar = pag.url == url_antes and await pag.locator('#chat-mensajes > *').count() > mensajes_antes
        await pag.keyboard.press('Escape')
        await pag.evaluate("() => { irAlMapa(); abrirCompartir && abrirCompartir(); }"); await pag.wait_for_timeout(500)
        descarga = None
        try:
            async with pag.expect_download(timeout=4000) as info: await pag.click('#boton-descargar-tarjeta')
            descarga = await info.value
        except Exception: descarga = None
        await pag.keyboard.press('Escape')
        await pag.evaluate("() => irAlRapido()"); await pag.wait_for_timeout(200)
        infracciones = await pag.evaluate("() => window.__csp")
        prueba('al recorrer perfiles, diálogos, misiones, chat, vídeo, Ajustes, la tarjeta para compartir y el modo rápido no salta ninguna infracción', not infracciones and not consola, (infracciones, consola[:2]))
        prueba('enviar un mensaje del chat con Intro no cambia de página y Byte contesta (el formulario no navega)', chat_sin_navegar)
        prueba('la tarjeta para compartir se descarga con normalidad', descarga is not None)

        print('\nEL NAVEGADOR BLOQUEA DE VERDAD LO DE FUERA')
        r = await pag.evaluate("""async () => { window.__csp = []; let resultado = 'respondió';
          try { await fetch('https://example.com/'); } catch (e) { resultado = 'bloqueada'; }
          const img = new Image(); img.src = 'https://example.com/x.png'; await new Promise(f => setTimeout(f, 400));
          return { conexion: resultado, infracciones: window.__csp }; }""")
        prueba('una conexión a otro sitio queda bloqueada y el navegador avisa de una infracción de connect-src', r['conexion'] == 'bloqueada' and any(x.startswith('connect-src') for x in r['infracciones']), r)
        prueba('una imagen de otro sitio queda bloqueada (img-src)', any(x.startswith('img-src') for x in r['infracciones']), r)
        prueba('sin errores de página', not errores, errores)
        await contexto.close()

        print('\nABIERTA DESDE EL DISCO (SIN SERVIDOR)')
        ctx2 = await nav.new_context(viewport={'width': 390, 'height': 844}); await ctx2.add_init_script(SEGUIMIENTO); pag2 = await ctx2.new_page()
        await pag2.goto((RAIZ / 'index.html').as_uri()); await pag2.wait_for_timeout(800)
        local = await pag2.evaluate("() => window.__csp")
        prueba('abierta con doble clic desde el disco, la política no bloquea las tipografías ni nada propio', not local, local[:3])
        await ctx2.close(); await nav.close()
    resumen()

asyncio.run(principal())
