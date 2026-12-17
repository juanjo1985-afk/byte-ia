"""Política de seguridad (CSP) de index.html y examen.html.
1) Estática: ambas páginas la declaran con todas las reglas (si falta, la prueba FALLA con un mensaje; no lanza excepción).
2) En navegador (si Playwright está disponible): examen.html abierto desde el disco funciona sin infracciones, el escudo de privacidad
   rechaza correo, teléfono y nombre completo, y el navegador bloquea de verdad una conexión y una imagen de otro sitio."""
import asyncio
from comun import *

EXIGIDAS = ("default-src 'none'", "script-src 'self' 'unsafe-inline'", "style-src 'unsafe-inline'",
            "connect-src 'self'", "object-src 'none'", "frame-src 'none'", "worker-src 'none'",
            "base-uri 'self'", "form-action 'none'", "img-src 'self' data: blob:", "font-src 'self'")
SEGUIMIENTO = "window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.effectiveDirective + ' ' + e.blockedURI));"

def politica(texto):
    """Definición «politica» de prueba csp: cumple su papel en la suite y se describe en el código que la usa."""
    marca = 'http-equiv="Content-Security-Policy"'
    return texto[texto.index(marca):][:600] if marca in texto else ''

def estatica():
    """Definición «estatica» de prueba csp: cumple su papel en la suite y se describe en el código que la usa."""
    for nombre in ('index.html', 'examen.html'):
        meta = politica((RAIZ / nombre).read_text(encoding='utf-8'))
        prueba(nombre + ' declara la política con todas las reglas de privacidad', bool(meta) and all(x in meta for x in EXIGIDAS), meta[:160] or 'sin política')
    for plantilla in ('plantilla.html', 'plantilla_examen.html'):
        prueba('fuente/' + plantilla + ' (origen del ensamblado) declara la política', bool(politica((RAIZ / 'fuente' / plantilla).read_text(encoding='utf-8'))))

async def navegador():
    """Definición «navegador» de prueba csp: cumple su papel en la suite y se describe en el código que la usa."""
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        aviso('Playwright no está instalado: se omite la parte de navegador'); return
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}); await ctx.add_init_script(SEGUIMIENTO)
        pag = await ctx.new_page(); errores = []; pag.on('pageerror', lambda e: errores.append(str(e))); pag.on('console', lambda m: errores.append('consola: ' + m.text) if m.type == 'error' else None)
        await pag.goto((RAIZ / 'examen.html').as_uri()); await esperar_listo(pag, '#campo-nombre')
        print('\nEXAMEN: ESCUDO DE PRIVACIDAD')
        casos = (('ana@correo.es', '', False), ('612 345 678', '', False), ('6 1 2 3 4 5 6 7 8', '', False), ('Ana Pérez García', '', False), ('Ana', 'tel 600123456', False), ('Ana', '1.º ESO B', True))
        for nombre, curso, debe_pasar in casos:
            await pag.fill('#campo-nombre', nombre); await pag.fill('#campo-curso', curso); await pag.click('#formulario-inicio button[type=submit]'); await pag.wait_for_function("() => !document.getElementById('pantalla-examen').hidden || !document.getElementById('error-inicio').hidden")
            empezo = await pag.evaluate("() => !document.getElementById('pantalla-examen').hidden")
            mensaje = await pag.evaluate("() => { const e = document.getElementById('error-inicio'); return e.hidden ? '' : e.textContent; }")
            prueba(f'nombre «{nombre}» / curso «{curso}»: ' + ('se acepta' if debe_pasar else 'se rechaza con un aviso'), (empezo and not mensaje) if debe_pasar else (not empezo and mensaje != ''), (empezo, mensaje))
            if empezo: break
        print('\nEXAMEN: LA POLÍTICA NO ROMPE NADA')
        infracciones = await pag.evaluate("() => window.__csp")
        prueba('al empezar el examen no salta ninguna infracción CSP', not infracciones, infracciones)
        print('\nEL NAVEGADOR BLOQUEA DE VERDAD LO DE FUERA')
        r = await pag.evaluate(r"""async () => { window.__csp = []; let conexion = 'respondió';
          try { await fetch('https://example.com/'); } catch (e) { conexion = 'bloqueada'; }
          const img = new Image(); img.src = 'https://example.com/x.png'; await new Promise(f => setTimeout(f, 400));
          return { conexion, infracciones: window.__csp }; }""")
        prueba('conexión a otro sitio bloqueada (connect-src)', r['conexion'] == 'bloqueada' and any(x.startswith('connect-src') for x in r['infracciones']), r)
        prueba('imagen de otro sitio bloqueada (img-src)', any(x.startswith('img-src') for x in r['infracciones']), r)
        r2 = await pag.evaluate(r"""async () => { window.__csp = [];
          const s = document.createElement('script'); s.src = 'https://example.com/x.js'; document.head.appendChild(s);
          const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://example.com/x.css'; document.head.appendChild(l);
          const f = document.createElement('iframe'); f.src = 'https://example.com/'; document.body.appendChild(f);
          await new Promise(res => setTimeout(res, 500)); return window.__csp; }""")
        prueba('script de otro sitio bloqueado (script-src)', any(x.startswith('script-src') for x in r2), r2)
        prueba('estilo de otro sitio bloqueado (style-src)', any(x.startswith('style-src') for x in r2), r2)
        prueba('marco de otro sitio bloqueado (frame-src)', any(x.startswith('frame-src') for x in r2), r2)
        prueba('examen.html sin errores de página (salvo la consola de los bloqueos provocados)', all(e.startswith('consola:') for e in errores), errores)
        await ctx.close()
        ctx2 = await nav.new_context(viewport={'width': 390, 'height': 844}); await ctx2.add_init_script(SEGUIMIENTO); pag2 = await ctx2.new_page(); err2 = []; pag2.on('pageerror', lambda e: err2.append(str(e))); pag2.on('console', lambda m: err2.append('consola: ' + m.text) if m.type == 'error' else None)
        await pag2.goto((RAIZ / 'index.html').as_uri()); await esperar_listo(pag2, '#vista-perfiles:not([hidden])')
        prueba('index.html abierta desde el disco: sin infracciones CSP ni errores', not await pag2.evaluate("() => window.__csp") and not err2, err2[:2])
        await ctx2.close(); await nav.close()

estatica()
asyncio.run(navegador())
import sys; sys.exit(0 if resumen() else 1)
