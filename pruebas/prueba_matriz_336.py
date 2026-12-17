# Las esperas fijas que quedan son por animaciones y temporizadores reales de la interfaz (globo, transiciones entre vistas) y se revisarán en la fase final con la matriz completa; las de carga ya esperan por condición (QA-09).
# -*- coding: utf-8 -*-
"""Matriz multidispositivo de 336 combinaciones (Prompt Maestro V4, sección 10).

Ejes exactos del Prompt Maestro: 42 misiones × 2 idiomas (es, ca) × 4 perfiles = 336.
Perfiles (sección 10): portátil (1366×768 y 1920×1080 alternos, Chromium en la matriz;
Firefox y WebKit de portátil se prueban en los flujos extra), Huawei Mate 9 aproximado
(360×640 CSS px, Chromium, táctil), iPhone 14 (perfil Playwright, WebKit) y Samsung
Galaxy Tab 10" aproximada (800×1280 CSS px, Chromium, táctil). En los perfiles
móvil/tableta se alterna orientación vertical/horizontal misión a misión, como pide
«probar vertical y horizontal donde corresponda» sin cambiar el número de combinaciones.

En cada combinación se verifica: carga y navegación a la misión, título en el idioma,
teoría presente, actividad presente, error con feedback cuando hay respuesta incorrecta
pulsable, aciertos hasta completar, progreso (completada + estrellas), recarga con
persistencia (progreso e idioma), captura, consola sin errores de página, red sin
peticiones externas ni fallos inesperados y sin desborde horizontal.

Flujos extra (fuera de las 336, también del Prompt): por perfil e idioma, chat,
diploma, editor de avatar, cambio de idioma, examen (examen.html), JSON corrupto
(aviso visible, no pantalla en blanco) y almacenamiento corrupto; más humo de
portátil en Firefox y WebKit. La emulación NO equivale a dispositivo físico: las
pruebas físicas y de lector de pantalla siguen pendientes por separado.

Salida: pruebas/salida/matriz-336/ con resultados.json, resultados.csv, indice.html
y capturas/*.jpg. Uso:
  python3 pruebas/prueba_matriz_336.py [--sin-capturas] [--perfiles portatil,iphone14]
      [--idiomas es,ca] [--misiones 1,2,3] [--sin-flujos]
Requiere: pip install -r requisitos.txt && playwright install --with-deps chromium firefox webkit
"""
import asyncio, csv, html, json, re, sys, time
from pathlib import Path
from comun import opciones_lanzamiento
from comun import RAIZ
from comun_navegador import (arrancar_servidor, cargar_misiones, estado_completo,
                             respuestas_desde_json, JS_PASO, CLAVE, SALIDA)
from playwright.async_api import async_playwright

ARGS = sys.argv[1:]
def _lista(nombre, defecto):
    """Definición « lista» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    return ARGS[ARGS.index(nombre) + 1].split(',') if nombre in ARGS else defecto
CAPTURAS = '--sin-capturas' not in ARGS
FLUJOS = '--sin-flujos' not in ARGS
PERFILES_SEL = _lista('--perfiles', None)
IDIOMAS_SEL = _lista('--idiomas', ['es', 'ca'])
MISIONES_SEL = {int(x) for x in _lista('--misiones', [])} or None
DESTINO = SALIDA / 'matriz-336'

# Perfil: motor, tamaños (vertical, horizontal) o alternos, táctil, densidad, UA aproximado.
PERFILES = {
    'portatil': dict(motor='chromium', tamanos=[(1366, 768), (1920, 1080)], tactil=False, densidad=1, ua=None),
    'huawei-mate9': dict(motor='chromium', tamanos=[(360, 640), (640, 360)], tactil=True, densidad=3,
                         ua='Mozilla/5.0 (Linux; Android 9; MHA-L29) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Mobile Safari/537.36'),
    'iphone14': dict(motor='webkit', tamanos=[(390, 844), (844, 390)], tactil=True, densidad=3,
                     ua='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'),
    'galaxy-tab10': dict(motor='chromium', tamanos=[(800, 1280), (1280, 800)], tactil=True, densidad=2,
                         ua='Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36'),
}
# 404 locales conocidos y documentados, con patrón concreto por URL (sin
# allowlist de carpetas: QA-02): solo las imágenes opcionales del docente
# imagenes/*.png (si no las sube, la web recibe 404 y pinta la ilustración
# SVG de respaldo; se verifica ese respaldo). Todo lo demás que falle,
# incluido cualquier ruta de contenido/, modulos/ o tipografias/, hace
# fallar la matriz.
RED_CONOCIDA = (re.compile(r'/imagenes/[\w.-]+\.png$'),)
RESPUESTAS = respuestas_desde_json()
TRADUCCIONES_CA = json.loads((RAIZ / 'contenido' / 'ca' / 'traducciones.json').read_text(encoding='utf-8'))

JS_TEXTO = """(v) => { const w = document.createTreeWalker(document.querySelector(v), NodeFilter.SHOW_TEXT); const o = []; let n;
  while ((n = w.nextNode())) { if (n.parentElement && !/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)) o.push(n.textContent); } return o.join(' '); }"""
PALABRA = re.compile(r'[\wáéíóúñüàèéíïòóúüç]+', re.I)
norm = lambda s: re.sub(r'\s+', ' ', s or '').strip()
palabras = lambda s: set(w.lower() for w in PALABRA.findall(s or ''))


class Registro:
    """Errores de página, consola y red de un contexto, atribuibles por marca temporal."""
    def __init__(self, pag):
        """Definición «  init  » de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        self.errores, self.consola, self.red_mala, self.red_conocida = [], [], [], []
        pag.on('pageerror', lambda e: self.errores.append(str(e)[:200]))
        pag.on('console', self._consola)
        pag.on('response', self._respuesta)
        pag.on('requestfailed', self._fallo)
    def _consola(self, m):
        # console.error cuenta (QA-01), salvo el 404 ya clasificado como red
        # conocida concreta (imagen opcional del docente): ese ya se vigila
        # en red_conocida y la ilustración de respaldo se verifica aparte.
        """Definición « consola» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        if m.type != 'error':
            return
        ubicacion = (m.location or {}).get('url', '')
        if any(k.search(ubicacion) for k in RED_CONOCIDA):
            return
        self.consola.append(m.text[:200])
    def _respuesta(self, r):
        """Definición « respuesta» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        if r.status >= 400:
            (self.red_conocida if any(k.search(r.url) for k in RED_CONOCIDA) else self.red_mala).append('%d %s' % (r.status, r.url))
        if not r.url.startswith(('http://127.0.0.1', 'data:', 'blob:')):
            self.red_mala.append('externa ' + r.url)
    def _fallo(self, r):
        """Definición « fallo» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        if not any(k.search(r.url) for k in RED_CONOCIDA):
            self.red_mala.append('fallo ' + r.url)
    def marca(self):
        """Definición «marca» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        return (len(self.errores), len(self.consola), len(self.red_mala))
    def desde(self, m):
        # Errores de página y console.error cuentan igual (QA-01).
        """Definición «desde» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        return self.errores[m[0]:] + ['consola: ' + c for c in self.consola[m[1]:]], self.red_mala[m[2]:]


async def entrar(pag, total):
    """Definición «entrar» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    await pag.wait_for_selector('.tarjeta-perfil button', timeout=15000)
    await pag.click('.tarjeta-perfil button')
    await pag.wait_for_timeout(250)
    await pag.evaluate('() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAlMapa(); }')
    await pag.wait_for_timeout(150)


async def abrir_contexto(nav, perfil, idioma, url, total):
    """Definición «abrir contexto» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    p = PERFILES[perfil]
    opciones = dict(viewport={'width': p['tamanos'][0][0], 'height': p['tamanos'][0][1]},
                    device_scale_factor=p['densidad'], is_mobile=p['tactil'], has_touch=p['tactil'],
                    locale='ca-ES' if idioma == 'ca' else 'es-ES')
    if p['ua']:
        opciones['user_agent'] = p['ua']
    ctx = await nav.new_context(**opciones)
    pag = await ctx.new_page()
    reg = Registro(pag)
    await pag.goto(url + '?idioma=' + idioma)
    await pag.evaluate('(a) => localStorage.setItem(a[0], JSON.stringify(a[1]))', [CLAVE, estado_completo(total)])
    await pag.reload()
    await entrar(pag, total)
    return ctx, pag, reg


async def jugar(pag, n):
    """Definición «jugar» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    pasos = 0
    for _ in range(90):
        if await pag.evaluate('(n) => Boolean(estadoJuego.completadas && estadoJuego.completadas[n - 1])', n):
            break
        r = await pag.evaluate(JS_PASO, [n, RESPUESTAS])
        if r is None:
            break
        pasos += 1
        await pag.wait_for_timeout(55)
    return pasos


async def combinacion(pag, reg, perfil, idioma, mision, total):
    """Definición «combinacion» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    n = mision['numero']
    p = PERFILES[perfil]
    ancho, alto = p['tamanos'][(n - 1) % 2]
    await pag.set_viewport_size({'width': ancho, 'height': alto})
    marca = reg.marca()
    c = {}
    await pag.evaluate('(n) => irAMision(n)', n)
    await pag.wait_for_timeout(220)
    vista = '#vista-mision-%d' % n
    c['carga_navegacion'] = await pag.evaluate(
        '(v) => { const e = document.querySelector(v); return Boolean(e && e.getClientRects().length && !e.hidden); }', vista)
    titulo = norm(await pag.inner_text('#titulo-mision-%d' % n))
    c['titulo_idioma'] = titulo.startswith(('Missió %d:' % n) if idioma == 'ca' else ('Misión %d:' % n))
    cuerpo = norm(await pag.evaluate(JS_TEXTO, vista))
    if idioma == 'es':
        falta = palabras(mision['teoria']['textoPlano']) - palabras(cuerpo)
        c['teoria'] = not falta
    else:
        # Teoría en catalán contra el diccionario (QA-03): el título de la
        # misión debe ser el traducido y el cuerpo no debe llevar el título
        # castellano; sustituir la teoría ca por la castellana hace fallar esto.
        titulo_ca = TRADUCCIONES_CA.get(mision['titulo'], '')
        c['teoria'] = (len(cuerpo) > 400 and ('Misión %d:' % n) not in cuerpo
                       and titulo == 'Missió %d: %s' % (n, titulo_ca))
    if mision.get('imagen'):
        # La teoría va plegada en pantallas pequeñas y la imagen es lazy: abrir el
        # desplegable y llevarla a la vista para que cargue o caiga al respaldo.
        await pag.evaluate(
            '(v) => { document.querySelectorAll(v + " details").forEach(d => { d.open = true; });'
            ' const i = document.querySelector(v + " img"); if (i) i.scrollIntoView(); }', vista)
        try:
            await pag.wait_for_function(
                '(v) => [...document.querySelectorAll(v + " img")].some(i => i.src.startsWith("data:image/svg") || (i.complete && i.naturalWidth > 0))',
                arg=vista, timeout=20000)
        except Exception:
            pass
        c['ilustracion_respaldo'] = await pag.evaluate(
            '(v) => [...document.querySelectorAll(v + " img")].some(i => i.src.startsWith("data:image/svg") || (i.complete && i.naturalWidth > 0))', vista)
    c['actividad'] = await pag.evaluate(
        '(v) => document.querySelectorAll(v + " button").length > 0', vista)
    # Error primero, si hay respuesta incorrecta pulsable: debe salir feedback.
    error = await pag.evaluate(r"""([v, R]) => { const norm = s => (s || '').replace(/\s+/g, ' ').trim();
        const e = [...document.querySelectorAll(v + ' button')]
        .find(x => x.getClientRects().length && !x.disabled && R.incorrectas.some(t => norm(x.textContent).includes(norm(t))));
        if (!e) return 'na'; e.click(); return 'pulsado'; }""", [vista, RESPUESTAS])
    if error == 'pulsado':
        await pag.wait_for_timeout(300)
        c['error_feedback'] = await pag.evaluate(
            """(v) => [...document.querySelectorAll(v + ' .retroalimentacion, ' + v + ' [aria-live]')]
                .some(e => e.textContent.trim().length > 3)""", vista)
    else:
        c['error_feedback'] = None  # no aplica a este tipo de actividad
    pasos = await jugar(pag, n)
    estado = await pag.evaluate(
        '(n) => ({hecha: Boolean(estadoJuego.completadas[n - 1]), estrellas: estadoJuego.estrellasPorMision[n - 1]})', n)
    c['completa_aciertos'] = estado['hecha']
    c['progreso'] = estado['hecha'] and isinstance(estado['estrellas'], (int, float))
    c['sin_desborde'] = await pag.evaluate(
        '() => document.documentElement.scrollWidth <= window.innerWidth + 1')
    if CAPTURAS:
        ruta = DESTINO / 'capturas' / ('%s-%s-m%02d.jpg' % (perfil, idioma, n))
        # VIS-01: captura desde arriba y estabilizada, para que la evidencia
        # visual muestre la misión y no una zona en blanco desplazada.
        # Con 8 series en paralelo el repintado tras subir arriba puede
        # tardar: esperar dos fotogramas y, si la captura sale casi en
        # blanco (JPEG muy ligero), reintentar hasta 3 veces antes de
        # darla por fallida. La captura final debe superar el umbral.
        for intento in range(3):
            await pag.evaluate('() => window.scrollTo(0, 0)')
            await pag.evaluate(
                '() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
            await pag.wait_for_timeout(200 + 400 * intento)
            await pag.screenshot(path=str(ruta), type='jpeg', quality=40, scale='css')
            if ruta.exists() and ruta.stat().st_size > 8000:
                break
        c['captura'] = ruta.exists() and ruta.stat().st_size > 8000
    # Recarga: progreso e idioma persisten.
    await pag.reload()
    await entrar(pag, total)
    tras = await pag.evaluate(
        '(n) => ({hecha: Boolean(estadoJuego.completadas[n - 1]), lang: document.documentElement.lang})', n)
    c['recarga_persistencia'] = tras['hecha'] and tras['lang'] == idioma
    errores, red = reg.desde(marca)
    c['consola_sin_errores'] = not errores
    c['red_sin_externos'] = not red
    ok = all(v for v in c.values() if v is not None)
    return dict(perfil=perfil, idioma=idioma, mision=n, titulo=mision['titulo'],
                viewport='%dx%d' % (ancho, alto), pasos=pasos, comprobaciones=c,
                errores=errores, red=red, ok=ok)


async def flujo_extra(nav, perfil, idioma, url, total):
    """Chat, diploma, avatar, cambio de idioma, examen, JSON corrupto y almacén corrupto."""
    r = {}
    ctx, pag, reg = await abrir_contexto(nav, perfil, idioma, url, total)
    try:
        await pag.evaluate('() => abrirChat()')
        await pag.wait_for_timeout(250)
        await pag.fill('#chat-campo', 'Hola Byte' if idioma == 'es' else 'Hola Byte, què és la IA?')
        await pag.click('#chat-enviar')
        await pag.wait_for_timeout(900)
        r['chat'] = await pag.evaluate(
            "() => document.querySelector('#chat-mensajes').innerText.length > 80")
        await pag.evaluate('() => cerrarChat()')
        await pag.evaluate("() => mostrarVista('vista-diploma')")
        await pag.wait_for_timeout(250)
        r['diploma'] = await pag.evaluate(
            "() => { const e = document.querySelector('#vista-diploma'); return Boolean(e && e.innerText.length > 50); }")
        await pag.evaluate('() => abrirEditorAvatar()')
        await pag.wait_for_timeout(300)
        r['avatar'] = await pag.evaluate(
            "() => { const e = document.querySelector('#editor-avatar-dialogo'); return Boolean(e && e.innerText.length > 20); }")
        await pag.keyboard.press('Escape')
        # Cambio de idioma con el selector visible y vuelta.
        otro = 'ca' if idioma == 'es' else 'es'
        await pag.evaluate("() => irAlMapa()")
        await pag.wait_for_timeout(200)
        boton = await pag.query_selector('button[aria-pressed]:has-text("%s")' % otro.upper())
        if boton:
            await boton.click()
            await pag.wait_for_timeout(700)
            r['cambio_idioma'] = await pag.evaluate('() => document.documentElement.lang') == otro
            await pag.goto(url + '?idioma=' + idioma)
            await entrar(pag, total)
        else:
            r['cambio_idioma'] = False
        # Almacén corrupto: la app debe recuperarse y mostrar perfiles.
        await pag.evaluate('(k) => localStorage.setItem(k, "{roto")', CLAVE)
        await pag.reload()
        await pag.wait_for_timeout(600)
        r['almacen_corrupto'] = await pag.evaluate(
            "() => document.body.innerText.length > 50 && Boolean(document.querySelector('.tarjeta-perfil, #lista-perfiles'))")
    except Exception as e:
        r['excepcion'] = str(e)[:200]
    await ctx.close()
    # Examen en página propia.
    p = PERFILES[perfil]
    ctx = await nav.new_context(viewport={'width': p['tamanos'][0][0], 'height': p['tamanos'][0][1]},
                                is_mobile=p['tactil'], has_touch=p['tactil'],
                                **({'user_agent': p['ua']} if p['ua'] else {}))
    pag = await ctx.new_page()
    try:
        await pag.goto(url.replace('index.html', 'examen.html') + '?idioma=' + idioma)
        await pag.wait_for_timeout(600)
        await pag.get_by_role('button', name=re.compile(r'Empezar examen|Començar')).first.click(timeout=10000)
        await pag.wait_for_timeout(600)
        r['examen'] = await pag.evaluate("() => document.body.innerText.length > 200")
    except Exception as e:
        r['examen'] = False
        r['examen_error'] = str(e)[:200]
    await ctx.close()
    # JSON corrupto: aviso visible, no pantalla en blanco silenciosa.
    ctx = await nav.new_context(viewport={'width': p['tamanos'][0][0], 'height': p['tamanos'][0][1]})
    pag = await ctx.new_page()
    async def ruta_corrupta(route):
        """Definición «ruta corrupta» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
        resp = await route.fetch()
        cuerpo = await resp.text()
        cuerpo = re.sub(r'(<script type="application/json"[^>]*>)\{', r'\1{ROTO', cuerpo, count=1)
        await route.fulfill(response=resp, body=cuerpo)
    await pag.route('**/index.html*', ruta_corrupta)
    try:
        await pag.goto(url + '?idioma=' + idioma)
        await pag.wait_for_timeout(900)
        r['json_corrupto_aviso'] = await pag.evaluate(
            "() => { const e = document.querySelector('#error-contenido'); return Boolean(e && e.textContent.trim().length > 20); }")
    except Exception as e:
        r['json_corrupto_aviso'] = False
        r['json_corrupto_error'] = str(e)[:200]
    await ctx.close()
    r['ok'] = all(v for k, v in r.items() if isinstance(v, bool))
    return dict(perfil=perfil, idioma=idioma, **r)


async def humo_motor(pw, motor, url, total):
    """Portátil en Firefox/WebKit: misión 1 en es y ca + chat (ejes de motor del Prompt)."""
    salida = {}
    try:
        nav = await getattr(pw, motor).launch()
    except Exception as e:
        return dict(motor=motor, ok=False, error='no arranca: ' + str(e)[:200])
    for idioma in ('es', 'ca'):
        ctx = await nav.new_context(viewport={'width': 1920, 'height': 1080})
        pag = await ctx.new_page()
        errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)[:150]))
        # Como en Registro (QA-01/QA-02): el 404 de la imagen opcional del
        # docente no es error de consola; el resto sí cuenta.
        def _consola_humo(m):
            """Definición « consola humo» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
            if m.type != 'error':
                return
            ubicacion = (m.location or {}).get('url', '')
            if any(k.search(ubicacion) for k in RED_CONOCIDA):
                return
            errores.append('consola: ' + m.text[:150])
        pag.on('console', _consola_humo)
        try:
            await pag.goto(url + '?idioma=' + idioma)
            await pag.evaluate('(a) => localStorage.setItem(a[0], JSON.stringify(a[1]))', [CLAVE, estado_completo(total)])
            await pag.reload()
            await entrar(pag, total)
            await pag.evaluate('() => irAMision(1)')
            await pag.wait_for_timeout(300)
            titulo = norm(await pag.inner_text('#titulo-mision-1'))
            salida[idioma] = titulo.startswith(('Missió 1:' if idioma == 'ca' else 'Misión 1:')) and not errores
        except Exception as e:
            salida[idioma] = False
            salida[idioma + '_error'] = str(e)[:200]
        await ctx.close()
    await nav.close()
    salida['ok'] = all(salida.get(i) for i in ('es', 'ca'))
    return dict(motor=motor, **salida)


async def principal():
    """Definición «principal» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
    inicio = time.time()
    misiones = cargar_misiones()
    total = len(misiones)
    if MISIONES_SEL:
        misiones = [m for m in misiones if m['numero'] in MISIONES_SEL]
    perfiles = [p for p in PERFILES if not PERFILES_SEL or p in PERFILES_SEL]
    esperadas = len(misiones) * len(IDIOMAS_SEL) * len(perfiles)
    print('Matriz: %d misiones × %d idiomas × %d perfiles = %d combinaciones'
          % (len(misiones), len(IDIOMAS_SEL), len(perfiles), esperadas))
    if CAPTURAS:
        (DESTINO / 'capturas').mkdir(parents=True, exist_ok=True)
    else:
        DESTINO.mkdir(parents=True, exist_ok=True)
    url = arrancar_servidor()
    resultados, flujos, motores = [], [], []
    async with async_playwright() as pw:
        navegadores = {}
        for motor in sorted({PERFILES[p]['motor'] for p in perfiles}):
            opciones = opciones_lanzamiento() if motor == 'chromium' else {}
            navegadores[motor] = await getattr(pw, motor).launch(**opciones)
            print('Motor %s %s' % (motor, navegadores[motor].version))

        async def serie(perfil, idioma):
            """Definición «serie» de prueba matriz 336: cumple su papel en la suite y se describe en el código que la usa."""
            nav = navegadores[PERFILES[perfil]['motor']]
            ctx, pag, reg = await abrir_contexto(nav, perfil, idioma, url, total)
            filas = []
            for m in misiones:
                try:
                    fila = await combinacion(pag, reg, perfil, idioma, m, total)
                except Exception as e:
                    fila = dict(perfil=perfil, idioma=idioma, mision=m['numero'], titulo=m['titulo'],
                                viewport='', pasos=0, comprobaciones={}, errores=[str(e)[:300]], red=[], ok=False)
                    # Reabrir el contexto para que un fallo no arrastre al resto de la serie.
                    try:
                        await ctx.close()
                    except Exception:
                        pass
                    ctx, pag, reg = await abrir_contexto(nav, perfil, idioma, url, total)
                filas.append(fila)
                print('%s %s M%02d %s' % (perfil, idioma, fila['mision'], 'OK' if fila['ok'] else 'FALLA'))
            await ctx.close()
            return filas

        for filas in await asyncio.gather(*(serie(p, i) for p in perfiles for i in IDIOMAS_SEL)):
            resultados.extend(filas)
        if FLUJOS:
            for perfil in perfiles:
                for idioma in IDIOMAS_SEL:
                    f = await flujo_extra(navegadores[PERFILES[perfil]['motor']], perfil, idioma, url, total)
                    flujos.append(f)
                    print('Flujo %s %s %s' % (perfil, idioma, 'OK' if f['ok'] else 'FALLA ' + json.dumps(f, ensure_ascii=False)[:300]))
            for motor in ('firefox', 'webkit'):
                h = await humo_motor(pw, motor, url, total)
                motores.append(h)
                print('Humo portátil %s %s' % (motor, 'OK' if h['ok'] else 'FALLA ' + json.dumps(h, ensure_ascii=False)[:300]))
        for nav in navegadores.values():
            await nav.close()
    resultados.sort(key=lambda f: (f['perfil'], f['idioma'], f['mision']))
    pasadas = sum(1 for f in resultados if f['ok'])
    informe = dict(combinaciones=len(resultados), pasadas=pasadas, falladas=len(resultados) - pasadas,
                   segundos=round(time.time() - inicio, 1), resultados=resultados,
                   flujos=flujos, motores=motores)
    (DESTINO / 'resultados.json').write_text(json.dumps(informe, ensure_ascii=False, indent=1), encoding='utf-8')
    with open(DESTINO / 'resultados.csv', 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh)
        w.writerow(['perfil', 'idioma', 'mision', 'viewport', 'ok', 'comprobaciones_fallidas', 'errores'])
        for f in resultados:
            malas = [k for k, v in f['comprobaciones'].items() if v is False]
            w.writerow([f['perfil'], f['idioma'], f['mision'], f['viewport'], f['ok'],
                        ';'.join(malas), ' | '.join(f['errores'] + f['red'])])
    filas_html = ''.join(
        '<tr class="%s"><td>%s</td><td>%s</td><td>M%02d</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (
            'ok' if f['ok'] else 'mal', f['perfil'], f['idioma'], f['mision'], f['viewport'],
            'OK' if f['ok'] else 'FALLA',
            html.escape(', '.join(k for k, v in f['comprobaciones'].items() if v is False) or '—'))
        for f in resultados)
    (DESTINO / 'indice.html').write_text(
        '<!doctype html><meta charset="utf-8"><title>Matriz 336</title>'
        '<style>body{font:14px system-ui;margin:1rem}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:.25rem .5rem}'
        '.mal{background:#fdd}</style><h1>Matriz %d combinaciones: %d OK, %d FALLA</h1>'
        '<p>Emulación Playwright; no equivale a dispositivo físico.</p>'
        '<table><tr><th>Perfil</th><th>Idioma</th><th>Misión</th><th>Viewport</th><th>Resultado</th><th>Fallos</th></tr>%s</table>'
        % (len(resultados), pasadas, len(resultados) - pasadas, filas_html), encoding='utf-8')
    print('\n=== MATRIZ ===')
    print('Combinaciones: %d  OK: %d  FALLA: %d  (%.0f s)' % (len(resultados), pasadas, len(resultados) - pasadas, time.time() - inicio))
    for f in resultados:
        if not f['ok']:
            print(' - %s %s M%02d: %s %s' % (f['perfil'], f['idioma'], f['mision'],
                  [k for k, v in f['comprobaciones'].items() if v is False], (f['errores'] + f['red'])[:2]))
    flujos_ok = all(f['ok'] for f in flujos) and all(m['ok'] for m in motores)
    print('Flujos extra: %s · Motores portátil: %s' % (
        '%d/%d' % (sum(1 for f in flujos if f['ok']), len(flujos)),
        '%d/%d' % (sum(1 for m in motores if m['ok']), len(motores))))
    print('Informe en', DESTINO)
    return pasadas == len(resultados) and flujos_ok


if __name__ == '__main__':
    sys.exit(0 if asyncio.run(principal()) else 1)
