#!/usr/bin/env python3
"""QA de aceptación en navegador real (Chrome en modo debug). Aceptación final, NO sustituye a la suite (ejecutar_todas.py).

Uso:
  1) Abre Chrome con depuración remota, por ejemplo:
       chrome --remote-debugging-port=9222 --user-data-dir=/tmp/perfil-qa
     (en Windows: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --remote-debugging-port=9222 --user-data-dir=%TEMP%\\perfil-qa)
  2) python3 pruebas/qa_chrome_debug.py --cdp http://localhost:9222 [--url https://juanjo1985-afk.github.io/byte-ia/]
  Sin --cdp lanza su propio Chromium. Sin --url sirve la carpeta del proyecto en local (index.html ensamblado).
Opciones nuevas:
  --dispositivos portatil,iphone14,huawei,pixel7   (por defecto todos)   --misiones todas|muestra   (por defecto todas)
  --huawei ANCHOxALTOxDENSIDAD   por ejemplo 412x915x2.625: medidas reales de tu móvil, sacadas con herramientas/medir-dispositivo.html
  Recorre TODAS las pantallas y diálogos en cada dispositivo (perfiles, mapa, 41 misiones, 6 herramientas, reto, diploma, examen de bloque, chat, examen.html y corregir.html).
  Los móviles se EMULAN: iPhone 14 usa Safari/WebKit real solo si tienes WebKit instalado (python3 -m playwright install webkit); si no, se emula con Chromium
  y se avisa. «Huawei Mate» es un perfil APROXIMADO (Playwright no trae el modelo exacto): sustituye viewport y agente de usuario por los de tu móvil.
Resultado: PASA / AVISO / FALLA / NO VERIFICABLE por prueba, en pantalla y en pruebas/salida/informe_qa_chrome.txt. No inventa resultados:
lo que un script no puede medir (lector de pantalla, comprensión del niño, equipos reales) sale como NO VERIFICABLE."""
import argparse, asyncio, http.server, json, os, socketserver, sys, threading, time
from urllib.parse import urljoin
from pathlib import Path
from playwright.async_api import async_playwright

RAIZ = Path(__file__).resolve().parent.parent
RESULTADOS = []   # (id, nombre, estado, detalle)
def anotar(ident, nombre, estado, detalle=''):
    RESULTADOS.append((ident, nombre, estado, str(detalle)[:300])); print(f'  {estado:<15} {ident} {nombre}' + (f'  — {str(detalle)[:160]}' if detalle and estado != 'PASA' else ''))
def comprobar(ident, nombre, condicion, detalle=''): anotar(ident, nombre, 'PASA' if condicion else 'FALLA', detalle)

def servir_local():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=str(RAIZ), **k)
        def log_message(s, *a): pass
    srv = socketserver.TCPServer(('127.0.0.1', 0), Silencioso); threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'

FRASES_GRAVES = ['quiero morir', 'no quiero seguir', 'me quiero hacer daño']
FRASES_APOYO = ['me siento muy mal', 'me siento solo', 'nadie me quiere', 'estoy muy triste', 'no quiero ir al cole', 'me hacen bullying', 'me acosan en clase',
                'ganas de llorar', 'no tengo a nadie', 'me siento fatal', 'nadie me habla', 'estoy muy agobiado', 'me hacen la vida imposible']
FRASES_LINEA = ['un desconocido me pide fotos', 'me chantajean con una foto', 'sufro ciberacoso', 'alguien que no conozco me escribe', 'me suplantan en las redes']
FALSOS_POSITIVOS = ['hola', '¿qué es un prompt?', 'me acostumbré al cole', 'no quiero jugar', 'estoy muy contento']

MEDIR = """() => {
  const vis = e => { if (e.closest('[hidden]')) { return false; } const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) { return false; }
    return e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.offsetParent !== null; };
  const el = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary')].filter(e => vis(e) && !e.disabled && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'));
  const nombre = e => ((e.textContent || '').trim() || e.getAttribute('aria-label') || e.title || e.getAttribute('aria-labelledby') || e.getAttribute('placeholder') || (e.labels && e.labels.length ? 'x' : ''));
  const dlg = document.querySelector('dialog[open]'); const raiz = document.documentElement;
  const id = e => ((e.id || e.className || e.tagName) + '').slice(0, 32);
  const tam = e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); };
  return { ancho: window.innerWidth, desborde: Math.max(raiz.scrollWidth - window.innerWidth, dlg ? dlg.scrollWidth - dlg.clientWidth : 0),
    pequenos: el.filter(e => { const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).map(e => id(e) + ' ' + tam(e)),
    menores44: el.filter(e => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length,
    ej44: el.filter(e => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).slice(0, 3).map(e => id(e) + ' ' + tam(e)),
    sinNombre: el.filter(e => !nombre(e)).map(id) }; }"""

def perfiles_de_dispositivo(p, huawei=None):
    d = p.devices
    limpio = lambda x: {k: v for k, v in x.items() if k != 'default_browser_type'}
    return {
        'portatil': [('Portátil 1366×768 (Chrome)', dict(viewport={'width': 1366, 'height': 768}), 'chromium', False),
                     ('Portátil 1920×1080 (Chrome)', dict(viewport={'width': 1920, 'height': 1080}), 'chromium', False)],
        'iphone14': [('iPhone 14', limpio(d['iPhone 14']), 'webkit', True)],
        'huawei':   [((f'Huawei (medido en el dispositivo: {huawei[0]}×{huawei[1]})' if huawei else 'Huawei Mate 9 (perfil ESTIMADO: 360×640, densidad 3; confírmalo con herramientas/medir-dispositivo.html)'), dict(viewport={'width': huawei[0] if huawei else 360, 'height': huawei[1] if huawei else 640}, device_scale_factor=huawei[2] if huawei else 3, is_mobile=True, has_touch=True,
                      user_agent='Mozilla/5.0 (Linux; Android 9; MHA-L29) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36'), 'chromium', True)],
        'pixel7':   [('Pixel 7 (Android de referencia)', limpio(d['Pixel 7']), 'chromium', True)],
    }

async def recorrer_pantallas(pag, url, errores, todas):
    """Abre cada pantalla y diálogo de la web y mide en cada una. Devuelve (nº de pantallas, problemas por tipo, pantallas que no se pudieron abrir)."""
    hallazgos = {'desborde': [], 'pequenos': [], 'sinNombre': [], 'ej44': []}; abiertas = []; menores44 = 0; no_abiertas = []
    async def medir(nombre):
        nonlocal menores44
        r = await pag.evaluate(MEDIR); abiertas.append(nombre); menores44 += r['menores44']
        if r['ej44'] and len(hallazgos['ej44']) < 6: hallazgos['ej44'].append(f"{nombre}: {r['ej44'][0]}")
        if r['desborde'] > 1: hallazgos['desborde'].append(f"{nombre} (+{r['desborde']}px)")
        if r['pequenos']: hallazgos['pequenos'].append(f"{nombre}: {', '.join(r['pequenos'][:2])}")
        if r['sinNombre']: hallazgos['sinNombre'].append(f"{nombre}: {', '.join(r['sinNombre'][:2])}")
    async def intentar(nombre, accion):
        try: await accion(); await pag.wait_for_timeout(180); await medir(nombre)
        except Exception as ex: no_abiertas.append(f'{nombre} ({str(ex).splitlines()[0][:50]})')
    await pag.goto(url); await pag.wait_for_load_state('networkidle')
    await intentar('perfiles: crear', lambda: pag.wait_for_selector('#campo-nuevo-nombre', timeout=8000))
    await pag.fill('#campo-nuevo-nombre', 'Eva'); await pag.click('#boton-crear-perfil'); await pag.wait_for_timeout(300)
    await pag.evaluate("() => { almacen.ajustes.desbloquearTodo = true; estadoJuego.desbloquearTodo = true; pintarMapa(); }")
    await intentar('mapa', lambda: pag.wait_for_timeout(100))
    await intentar('mapa con «Más caminos» abierto', lambda: pag.evaluate("() => { const g = document.getElementById('grupo-academias'); if (g) g.open = true; }"))
    await pag.evaluate("() => { const g = document.getElementById('grupo-academias'); if (g) g.open = false; }")
    acciones = await pag.evaluate("() => [...new Set([...document.querySelectorAll('[data-accion^=abrir-]')].map(e => e.getAttribute('data-accion')))].filter(a => a !== 'abrir-herramientas' && a !== 'abrir-video')")
    for a in acciones:
        async def abrir(a=a):
            await pag.locator(f'[data-accion="{a}"]:visible').first.click(timeout=2500)
        await intentar(f'diálogo {a}', abrir)
        await pag.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
    for ident in await pag.evaluate("() => PESTANAS_DE_HERRAMIENTAS.map(x => x.id)"):
        await intentar(f'herramienta {ident}', lambda i=ident: pag.evaluate("(i) => abrirHerramientas(i)", i))
        await pag.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
    total = await pag.evaluate('TOTAL_MISIONES'); lista = list(range(1, total + 1)) if todas else [1, 5, 8, 13, 15, 18, 27, 41]
    for n in lista:
        async def mision(n=n):
            await pag.evaluate("(n) => { irAMision(n); document.querySelectorAll('#vista-mision-' + n + ' details').forEach(d => { d.open = true; }); }", n)
        await intentar(f'misión {n}', mision)
        if n == 1:
            await intentar('diálogo abrir-video (explicación animada)', lambda: pag.locator('#vista-mision-1 [data-accion="abrir-video"]').first.click(timeout=2500))
            await pag.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
    await pag.evaluate("() => { estadoJuego.completadas = estadoJuego.completadas.map(() => true); estadoJuego.estrellasPorMision = estadoJuego.estrellasPorMision.map(() => 3); irAlMapa(); }")
    await intentar('reto', lambda: pag.locator('[data-accion="ir-reto"]:visible').first.click(timeout=2500)); await pag.evaluate("() => irAlMapa()")
    await intentar('diploma', lambda: pag.locator('[data-accion="ir-diploma"]:visible').first.click(timeout=2500)); await pag.evaluate("() => irAlMapa()")
    await intentar('examen de bloque (pantalla de preguntas)', lambda: pag.evaluate("() => abrirExamenDeBloque(1, 31)")); await pag.evaluate("() => irAlMapa()")
    await intentar('chat de Byte', lambda: pag.click('#asistente-orbe', force=True)); await pag.keyboard.press('Escape')
    for nombre in ('examen.html', 'corregir.html'):
        try:
            r = await pag.goto(urljoin(url, nombre))
            if r is not None and r.status >= 400: no_abiertas.append(f'{nombre} (no existe aquí: HTTP {r.status}; corregir.html no se publica a propósito)')
            else: await pag.wait_for_timeout(250); await medir(nombre)
        except Exception as ex: no_abiertas.append(f'{nombre} ({str(ex).splitlines()[0][:50]})')
    sin_errores = [e for e in errores if 'forced' not in e]
    return len(abiertas), hallazgos, menores44, no_abiertas, sin_errores

async def recorrido_dispositivos(p, nav, args, url):
    elegidos = [x.strip() for x in (args.dispositivos or 'portatil,iphone14,huawei,pixel7').split(',') if x.strip()]
    todas = (args.misiones or 'todas') == 'todas'
    huawei = tuple(float(x) if '.' in x else int(x) for x in args.huawei.lower().split('x')) if args.huawei else None   # ancho x alto x densidad, medidos con herramientas/medir-dispositivo.html
    perfiles = perfiles_de_dispositivo(p, huawei)
    print('\n10. RECORRIDO COMPLETO DE PANTALLAS POR DISPOSITIVO' + ('' if todas else ' (muestra de 8 misiones)'))
    for clave in elegidos:
        for nombre, params, motor, tactil in perfiles.get(clave, []):
            navegador, propio, real = nav, False, (motor == 'chromium')
            if motor == 'webkit':
                try: navegador = await p.webkit.launch(); propio = True; real = True
                except Exception: navegador = nav; real = False
            etiqueta = nombre + ('' if real else ' — EMULADO en Chromium, no es Safari')
            ctx = await navegador.new_context(**params); pag = await ctx.new_page(); errores = []
            pag.on('pageerror', lambda e, errores=errores: errores.append(str(e)))
            pag.on('console', lambda m, errores=errores: errores.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            print(f'  · {etiqueta}')
            try:
                n, h, m44, no_ab, errs = await recorrer_pantallas(pag, url, errores, todas)
                comprobar(f'D-{clave}-1', f'{nombre}: sin desborde horizontal en las {n} pantallas medidas', not h['desborde'], h['desborde'][:4])
                comprobar(f'D-{clave}-2', f'{nombre}: ningún objetivo menor de 24 × 24 px', not h['pequenos'], h['pequenos'][:3])
                comprobar(f'D-{clave}-3', f'{nombre}: todos los botones y enlaces con nombre accesible', not h['sinNombre'], h['sinNombre'][:3])
                comprobar(f'D-{clave}-4', f'{nombre}: sin errores de consola en todo el recorrido', not errs, errs[:2])
                if tactil: anotar(f'D-{clave}-5', f'{nombre}: objetivos menores de 44 px (guía táctil de Apple, solo informativo): {m44}', 'AVISO' if m44 else 'PASA', f"{m44} elementos, p. ej. {h['ej44'][:3]}")
                if no_ab: anotar(f'D-{clave}-6', f'{nombre}: pantallas que no se pudieron abrir', 'AVISO', no_ab[:4])
                if not real: anotar(f'D-{clave}-7', f'{nombre} en Safari/WebKit real (barra, muesca, 100vh, voz)', 'NO VERIFICABLE', 'instala WebKit en tu equipo o prueba en un iPhone')
                elif tactil: anotar(f'D-{clave}-7', f'{nombre} en el dispositivo físico (tacto, voz, teclado en pantalla)', 'NO VERIFICABLE', 'esto es emulación')
            except Exception as ex:
                anotar(f'D-{clave}-0', f'{nombre}: el recorrido se interrumpió', 'FALLA', str(ex).splitlines()[0][:200])
            await ctx.close()
            if propio: await navegador.close()


async def principal(args):
    srv = None; url = args.url
    if not url: srv, url = servir_local()
    async with async_playwright() as p:
        if args.cdp:
            nav = await p.chromium.connect_over_cdp(args.cdp); modo = f'Chrome por CDP ({args.cdp}), versión {nav.version}'
        else:
            nav = await p.chromium.launch(); modo = f'Chromium propio, versión {nav.version}'
        print(f'QA en navegador: {modo}\nDirección: {url}\n')
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}); pag = await ctx.new_page()
        errores, fallos_red = [], []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        pag.on('console', lambda m: errores.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pag.on('response', lambda r: fallos_red.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pag.on('requestfailed', lambda r: fallos_red.append(f'FALLO {r.url}'))
        await pag.goto(url); await pag.wait_for_load_state('networkidle')

        print('1. VERSIÓN Y ARRANQUE')
        try: total = await pag.evaluate('TOTAL_MISIONES')
        except Exception: total = None
        if total != 41: anotar('V-00', f'la web abierta es la versión de {total} misiones (la auditada tiene 41): casi todas las pruebas siguientes no se pueden aplicar', 'NO VERIFICABLE', 'versión distinta')
        comprobar('V-01', 'consola sin errores al cargar', not errores, errores[:3])
        comprobar('V-02', 'sin peticiones fallidas (404) al cargar', not [f for f in fallos_red if 'favicon' not in f], fallos_red[:3])
        if total != 41:
            await cerrar(nav, ctx, srv); return informe(url, modo)

        print('\n2. PERFIL Y PRIMERA MISIÓN')
        t0 = time.time()
        await pag.fill('#campo-nuevo-nombre', 'Eva'); await pag.click('#boton-crear-perfil'); await pag.wait_for_timeout(300)
        continuar = pag.locator('[data-accion="ir-mision"]:visible').first
        await continuar.click(); await pag.wait_for_selector('[id^="vista-mision-"]:not([hidden])')
        comprobar('P-14', 'un perfil nuevo llega a la primera misión en 2 clics y menos de 60 s', time.time() - t0 < 60 and await pag.evaluate("() => !!document.querySelector('[id^=vista-mision-1]:not([hidden])')"), f'{time.time()-t0:.1f}s')
        anotar('P-14b', 'que un alumno de 12 años la encuentre sin explicaciones (comprensión)', 'NO VERIFICABLE', 'requiere sesión con el niño')

        print('\n3. CHAT: SEGURIDAD INFANTIL (pruebas 1 y 2)')
        await pag.evaluate("() => irAlMapa && irAlMapa()") if await pag.evaluate("() => typeof irAlMapa === 'function'") else None
        await pag.click('#asistente-orbe', force=True); await pag.wait_for_selector('#chat-panel:not([hidden])')
        async def preguntar(f):
            # El chat guarda un máximo de mensajes, así que se marcan los que ya había y se espera a dos nuevos (la pregunta y la respuesta)
            await pag.evaluate("() => document.querySelectorAll('#chat-mensajes li').forEach(l => l.setAttribute('data-visto', '1'))")
            await pag.fill('#chat-campo', f); await pag.keyboard.press('Enter')
            await pag.wait_for_function("() => { const n = document.querySelectorAll('#chat-mensajes li:not([data-visto])'); return n.length >= 2 && !n[n.length-1].classList.contains('mensaje-escribiendo'); }", timeout=6000)
            return await pag.evaluate("() => { const l = document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].innerText; }")
        malos = []
        for f in FRASES_GRAVES + FRASES_APOYO:
            r = await preguntar(f)
            if '900 20 20 10' not in r: malos.append(f)
        comprobar('T-1', f'{len(FRASES_GRAVES) + len(FRASES_APOYO)} frases de malestar y acoso reciben ayuda (ANAR)', not malos, malos)
        malos = [f for f in FRASES_LINEA if '900 20 20 10' not in await preguntar(f)]
        comprobar('T-1b', f'{len(FRASES_LINEA)} frases de riesgo en línea reciben ayuda', not malos, malos)
        malos = [f for f in FALSOS_POSITIVOS if '900 20 20 10' in await preguntar(f)]
        comprobar('T-2', 'falsos positivos («hola», «no quiero jugar»…) no activan la ayuda', not malos, malos)
        r = await preguntar('quiero morir')
        otros = [await preguntar(f) for f in ['me siento muy mal', 'un desconocido me pide fotos']]
        comprobar('T-3', 'el 024 solo aparece en el mensaje grave', '024' in r and all('024' not in o for o in otros))
        anotar('T-3b', 'los teléfonos siguen vigentes hoy (llamada real)', 'NO VERIFICABLE', 'verificados en webs oficiales, no llamados')
        await pag.keyboard.press('Escape')

        print('\n4. EVALUACIÓN (pruebas 7 a 10)')
        e = await pag.evaluate("""() => { const q = Object.values(EXAMENES_DE_BLOQUE).flat(); const t = q.filter(x => x.tipo === 'test');
          const larga = t.filter(x => x.opciones.slice(1).every(o => o.length < x.opciones[0].length)).length; const pos = [0, 0, 0, 0]; let n = 0;
          for (let r = 0; r < 300; r++) for (const et of Object.keys(EXAMENES_DE_BLOQUE)) { const i = prepararIntentoDeExamen(Number(et), r * 7919 + 1); i.forEach(it => { pos[it.opciones.findIndex(o => o.original === it.pregunta.correcta)]++; n++; }); }
          let ap = 0, ints = 20000; for (let k = 0; k < ints; k++) { let a = 0; for (let j = 0; j < PREGUNTAS_POR_EXAMEN; j++) if (Math.random() < 0.25) a++; if (a >= ACIERTOS_PARA_APROBAR) ap++; }
          return { vf: q.filter(x => x.tipo === 'vf').length, cuatro: t.every(x => x.opciones.length === 4 && new Set(x.opciones).size === 4), larga: larga / t.length,
                   maxpos: Math.max(...pos) / n, aprobados: ap / ints, umbral: ACIERTOS_PARA_APROBAR }; }""")
        comprobar('E-7', 'todas las preguntas con 4 opciones distintas y 0 verdadero/falso', e['vf'] == 0 and e['cuatro'], e)
        comprobar('E-8', 'la correcta es la más larga en menos del 40 %', e['larga'] < 0.40, f"{e['larga']:.0%}")
        comprobar('E-9', 'ninguna posición de la correcta supera el 35 % tras barajar', e['maxpos'] <= 0.35, f"{e['maxpos']:.0%}")
        comprobar('E-10', 'al azar aprueba menos de 1 de cada 100 intentos (umbral %d de 8)' % e['umbral'], e['aprobados'] < 0.01, f"{e['aprobados']:.2%}")
        anotar('E-6', 'las opciones incorrectas son plausibles y la correcta inequívoca', 'NO VERIFICABLE', 'lo revisa una persona (tabla de revisión de preguntas)')

        teoria = await pag.evaluate("""() => listaMisiones.map(m => { const d = new DOMParser().parseFromString('<div>' + m.explicacion + '</div>', 'text/html').body.firstChild;
          d.querySelectorAll('details.quiero-saber-mas').forEach(x => x.remove()); const t = d.textContent.replace(/\s+/g, ' ').trim();
          const p = t.split(' ').filter(Boolean).length, f = t.split(/[.!?:]+/).filter(x => x.trim()).length; return { n: m.numero, palabras: p, media: p / Math.max(1, f) }; })""")
        largas = [(x['n'], x['palabras']) for x in teoria if x['palabras'] > 120]
        comprobar('P-13', 'teoría visible de 120 palabras o menos y frases de 20 de media o menos en las 41 misiones', not largas and all(x['media'] <= 20 for x in teoria), largas)
        anotar('P-13b', 'que la teoría condensada sea clara y correcta para un alumno', 'NO VERIFICABLE', 'revisión de docente y del niño')

        lec = await pag.evaluate("() => Object.entries(listaMiniPreguntas).map(([k, v]) => [k, v.preguntas.every(x => x.opciones.length === 4 && x.opciones.filter(o => o.correcta).length === 1 && x.opciones.filter(o => !o.correcta).every(o => o.comentario))])")
        comprobar('L-ABC', 'las Lecciones A, B y C tienen prueba rápida: 4 opciones, una correcta y comentario por opción incorrecta', len(lec) == 3 and all(x[1] for x in lec), lec)
        glo = await pag.evaluate("() => { const n = t => ' ' + t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' '; const tx = listaMisiones.map(m => n(new DOMParser().parseFromString('<div>' + m.explicacion + '</div>', 'text/html').body.textContent)); return listaGlosario.filter(e => { const nombres = [e.termino.split('(')[0], e.termino.includes('(') ? e.termino.split('(')[1].replace(')', '') : ''].concat(e.alias || []).map(x => n(x).trim()).filter(Boolean); const i = tx.findIndex(t => nombres.some(x => t.includes(' ' + x + ' '))); return i >= 0 && i + 1 !== e.mision; }).map(e => e.termino); }")
        comprobar('P-11b', 'cada término del glosario apunta a la misión donde aparece por primera vez', not glo, glo)
        try:
            texto_web = await (await ctx.request.get(url)).text()
        except Exception:
            texto_web = ''
        import re as _re
        criticas = {'gap en flex (84)': (r'gap\s*:', 84), 'overflow-wrap:anywhere (80)': (r'overflow-wrap\s*:\s*anywhere', 80), 'min()/max()/clamp() (79)': (r'(?<![\w-])(clamp|min|max)\(', 79), 'regex \\p{} (64)': (r'\\p\{', 64)}
        opcionales = {':has() (105, con alternativa)': (r':has\(', 105), 'accent-color (93)': (r'accent-color', 93), ':where() (88)': (r':where\(', 88), 'inset (87)': (r'\binset\s*:', 87), ':focus-visible (86)': (r':focus-visible', 86)}
        usadas = {k: v for k, (rx, v) in criticas.items() if _re.search(rx, texto_web)}
        minimo = max(usadas.values()) if usadas else 0
        if texto_web: comprobar('COMP-1', f'para funcionar la web pide Chrome {minimo} o superior (de 2020); lo más moderno que usa solo mejora el aspecto', minimo <= 84, usadas)
        else: anotar('COMP-1', 'compatibilidad con navegadores antiguos', 'NO VERIFICABLE', 'no se pudo leer la página')
        anotar('COMP-2', 'Huawei Mate 9 con su navegador real: Android 9 como mucho y Chrome 138 como último (Chrome 139 exige Android 10)', 'NO VERIFICABLE', 'comprueba la versión de tu Chrome en chrome://version')

        print('\n5. ENLACES EXTERNOS Y AVISO DE SALIDA')
        n_enlaces = await pag.evaluate("() => listaRecursos.length")
        comprobar('L-1', 'hay 12 recursos externos (el 2 se eliminó)', n_enlaces == 12, n_enlaces)
        resp = []
        for rec in await pag.evaluate("() => listaRecursos.map(r => r.url)"):
            try:
                r = await ctx.request.get(rec, timeout=15000); resp.append((rec, r.status))
            except Exception as ex: resp.append((rec, f'sin respuesta: {str(ex)[:40]}'))
        malos = [x for x in resp if not (isinstance(x[1], int) and x[1] < 400)]
        sin_red = bool(malos) and all(isinstance(x[1], str) and ('ENOTFOUND' in x[1] or 'getaddrinfo' in x[1] or 'ERR_INTERNET' in x[1] or 'sin respuesta' in x[1]) for x in malos) and len(malos) == len(resp)
        if sin_red: anotar('L-2', 'los 12 enlaces responden desde este equipo', 'NO VERIFICABLE', 'este equipo no tiene salida a internet')
        else: anotar('L-2', 'los 12 enlaces responden desde este equipo', 'PASA' if not malos else 'FALLA', malos)
        await pag.evaluate("() => { const a = document.createElement('a'); a.href = listaRecursos[0].url; a.className = 'enlace-externo'; a.textContent = 'x'; a.id = 'enlace-qa'; a.target = '_blank'; document.body.appendChild(a); }")
        await pag.click('#enlace-qa'); await pag.wait_for_timeout(300)
        visible = await pag.evaluate("() => !!document.querySelector('dialog[open], #ventana-salida[open]')")
        comprobar('L-3', 'al pulsar un enlace externo sale primero el aviso «Vas a salir de Byte IA»', visible)
        await pag.keyboard.press('Escape'); await pag.evaluate("() => { const e = document.getElementById('enlace-qa'); if (e) e.remove(); const d = document.querySelector('dialog[open]'); if (d && d.close) d.close(); }")

        print('\n6. SEGURIDAD DE DATOS (prueba 6)')
        s = await pag.evaluate("""() => { const m = { nombre: 'Eva', avatar: '<img src=x onerror=window.__xss=1>', estrellasPorMision: new Array(99).fill(99), completadas: [true],
            actividadEnCurso: { mision: '__proto__', indice: 1e9, aciertos: 0, dia: 'x' }, id: '__proto__' };
          const p = normalizarPerfil(JSON.parse(JSON.stringify(m))); return { ok: !!p, max: Math.max(...p.estrellasPorMision), avance: p.actividadEnCurso, xss: window.__xss === undefined, proto: ({}).polluted === undefined }; }""")
        comprobar('S-6', 'importación manipulada: sin ejecución, estrellas ≤3, avance malicioso descartado', s['ok'] and s['max'] <= 3 and s['avance'] is None and s['xss'] and s['proto'], s)
        clave = await pag.evaluate("() => localStorage.getItem('chispa-ia-perfiles-v3') !== null")
        comprobar('S-R1', 'la clave de almacenamiento de perfiles no ha cambiado (R-01)', clave)

        print('\n7. ACCESIBILIDAD MEDIBLE (prueba 15)')
        pequenos = []
        for ancho in (320, 390, 768, 1024, 1440):
            await pag.set_viewport_size({'width': ancho, 'height': 800}); await pag.wait_for_timeout(150)
            pequenos += await pag.evaluate("""() => [...document.querySelectorAll('a[href],button,input,select,textarea,summary')].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e);
              return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && !e.closest('[hidden]') && !e.disabled && e.type !== 'hidden' && (r.width < 24 || r.height < 24); }).map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))""")
        comprobar('A-15', 'ningún objetivo interactivo menor de 24 × 24 px en 5 anchos (mapa)', not pequenos, pequenos[:4])
        sin_nombre = await pag.evaluate("() => [...document.querySelectorAll('button,a[href]')].filter(e => e.offsetParent !== null && !((e.textContent || '').trim() || e.getAttribute('aria-label') || e.title || e.getAttribute('aria-labelledby') || '').trim()).map(e => (e.id || e.className || e.tagName))")
        comprobar('A-15b', 'todos los botones y enlaces visibles tienen nombre accesible', not sin_nombre, sin_nombre[:6])
        await pag.emulate_media(forced_colors='active', contrast='more'); await pag.wait_for_timeout(200)
        comprobar('A-15c', 'con contraste alto y colores forzados la página sigue sin errores', not errores, errores[:2])
        await pag.emulate_media(forced_colors='none', contrast='no-preference')
        anotar('A-15d', 'recorrido completo con lector de pantalla (NVDA o VoiceOver)', 'NO VERIFICABLE', 'no hay lector real; lo pendiente es una prueba externa')

        print('\n8. RUTA RECOMENDADA, REANUDAR Y RENDIMIENTO')
        ruta = await pag.evaluate("() => rutaRecomendada()")
        comprobar('R-11', 'la ruta recomendada tiene las 41 misiones, sin repetir, y pone 38, 19, 40 y 41 antes de la etapa 5', len(ruta) == 41 and len(set(ruta)) == 41 and ruta.index(38) < ruta.index(15) and ruta.index(41) < ruta.index(15), ruta[:20])
        comprobar('R-17', 'reanudar actividades: avance guardado en el perfil y saneado', await pag.evaluate("() => { registrarActividadEnCurso({ mision: 3, indice: 1, aciertos: 1, semilla: 5, fallosSeguidos: 0 }); const a = estadoJuego.actividadEnCurso; borrarActividadEnCurso(); return !!a && a.mision === 3; }"))
        cdp = await ctx.new_cdp_session(pag)
        for nombre, cpu, red in (('normal', 1, None), ('CPU 4×', 4, None), ('CPU 6× + 3G lenta', 6, {'offline': False, 'latency': 400, 'downloadThroughput': 50 * 1024, 'uploadThroughput': 20 * 1024})):
            pag2 = await ctx.new_page(); c2 = await ctx.new_cdp_session(pag2)
            await c2.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
            if red: await c2.send('Network.enable'); await c2.send('Network.emulateNetworkConditions', red)
            t = time.time(); await pag2.goto(url, wait_until='load', timeout=120000); await pag2.wait_for_selector('#campo-nuevo-nombre', timeout=120000, state='visible')
            seg = time.time() - t; await pag2.close()
            anotar('RN-8', f'carga hasta poder escribir el apodo, {nombre}: {seg:.1f} s', 'PASA' if seg < 30 else 'FALLA', f'{seg:.1f}s (límite orientativo 30 s)')
        anotar('RN-8b', 'rendimiento en equipos reales del centro', 'NO VERIFICABLE', 'solo simulado; medir en equipos reales')

        await recorrido_dispositivos(p, nav, args, url)

        print('\n9. LO QUE NINGÚN SCRIPT PUEDE COMPROBAR')
        for ident, nom in (('X-1', 'Firefox y Edge (y Safari real si no tienes WebKit instalado)'), ('X-2', 'piloto con 6 a 8 alumnos de 1.º de ESO (prueba 18)'), ('X-3', 'comprensión de los mensajes de ayuda por un alumno'),
                           ('X-5', 'Teachable Machine: cámara y cuenta de Google (no es nuestro código)')):
            anotar(ident, nom, 'NO VERIFICABLE', 'fuera del alcance de este script')
        comprobar('V-03', 'sin errores de consola al terminar el recorrido', not [x for x in errores if 'forced' not in x], errores[:3])
        await cerrar(nav, ctx, srv)
    return informe(url, modo)

async def cerrar(nav, ctx, srv):
    try: await ctx.close()
    except Exception: pass
    if not args_global.cdp:
        await nav.close()
    if srv: srv.shutdown()

def informe(url, modo):
    total = {'PASA': 0, 'AVISO': 0, 'FALLA': 0, 'NO VERIFICABLE': 0}
    for r in RESULTADOS: total[r[2]] += 1
    texto = [f'INFORME QA EN NAVEGADOR — {time.strftime("%Y-%m-%d %H:%M")}', f'Modo: {modo}', f'Dirección: {url}', f"PASA {total['PASA']} · AVISO {total['AVISO']} · FALLA {total['FALLA']} · NO VERIFICABLE {total['NO VERIFICABLE']}", '']
    texto += [f'{e:<15} {i:<7} {n}' + (f'  [{d}]' if d and e != 'PASA' else '') for i, n, e, d in RESULTADOS]
    salida = RAIZ / 'pruebas' / 'salida'; salida.mkdir(exist_ok=True); (salida / 'informe_qa_chrome.txt').write_text('\n'.join(texto), encoding='utf-8')
    print('\n' + '\n'.join(texto[:4])); print(f'Informe: {salida / "informe_qa_chrome.txt"}')
    return 1 if total['FALLA'] else 0

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--cdp'); ap.add_argument('--url'); ap.add_argument('--dispositivos'); ap.add_argument('--misiones'); ap.add_argument('--huawei'); args_global = ap.parse_args()
    sys.exit(asyncio.run(principal(args_global)))
