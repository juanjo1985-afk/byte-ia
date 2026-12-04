# -*- coding: utf-8 -*-
"""Pruebas del probador de voces (herramientas/probador-de-voces.html).

Se sustituye speechSynthesis por voces falsas que imitan lo que se ha visto en Windows, Edge, Chrome y Apple (con retraso en la carga y con dos entradas rotas
como las del fallo de Edge 150). Se comprueba: la lista (solo español, rotas descartadas, naturales primero), la marca de «elección automática de la web»,
escuchar con el ajuste elegido, favoritas que se recuerdan, el resumen copiable, la accesibilidad y que todo cabe desde 320 px de ancho.
"""
import atexit
import socket
import subprocess
import sys
import time
import urllib.request

from comun import *

# Servidor propio para la carpeta «herramientas» (el portapapeles necesita una página servida por HTTP)
with socket.socket() as _conector:
    _conector.bind(('127.0.0.1', 0))
    PUERTO = _conector.getsockname()[1]
servidor = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '--bind', '127.0.0.1', '--directory', str(RAIZ / 'herramientas')],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(servidor.terminate)
URL_PROBADOR = f'http://127.0.0.1:{PUERTO}/probador-de-voces.html'
for _ in range(50):  # espera hasta 10 segundos a que el servidor responda
    try:
        urllib.request.urlopen(URL_PROBADOR)
        break
    except Exception:
        time.sleep(0.2)

# Voces falsas: guardan lo que se les pide leer y se pueden «acabar» a mano con __acabar()
VOZ_FALSA = """
(() => {
  window.__voz = { habladas: [], cancel: 0 };
  class L { constructor(t) { this.text = t; this.lang = ''; this.rate = 1; this.pitch = 1; this.voice = null; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: L, configurable: true, writable: true });
  const V = (name, lang, local) => ({ name, lang, localService: local });
  const todas = [V('Microsoft Helena - Spanish (Spain)', 'es-ES', true), V('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES', false), V('Google español', 'es-ES', false),
    V('Mónica', 'es-ES', true), V('Mónica (mejorada)', 'es-ES', true), V('Paulina', 'es_MX', true), V('Samantha', 'en-US', true),
    V('Microsoft undefined Online (Natural) - undefined', 'es-ES', false), V('', '', true)];
  let lista = [], manejador = null;
  const falsa = { speaking: false, _actual: null, getVoices() { return lista; }, addEventListener(t, f) { if (t === 'voiceschanged') manejador = f; },
    speak(l) { __voz.habladas.push({ texto: l.text, voz: l.voice && l.voice.name, ritmo: l.rate, tono: l.pitch }); this._actual = l; },
    cancel() { __voz.cancel++; this._actual = null; }, pause() {}, resume() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: falsa, configurable: true });
  window.__acabar = () => { const l = falsa._actual; if (!l) return false; falsa._actual = null; l.onend && l.onend({}); return true; };
  setTimeout(() => { lista = todas; manejador && manejador(); }, 300);   // las voces llegan un momento después
})();
"""
SIN_VOZ = "(() => { delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; })();"
# Abre el probador con esas voces falsas, ese tamaño y ese tema; devuelve (contexto, página, errores de la página)
async def nueva(nav, guion, ancho=1000, alto=900, esquema='light'):
    ctx = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme=esquema, permissions=['clipboard-read', 'clipboard-write'])
    await ctx.add_init_script(guion); pag = await ctx.new_page(); errores = []; pag.on('pageerror', lambda e: errores.append(str(e))); await pag.goto(URL_PROBADOR); return ctx, pag, errores
# Ejecuta todas las comprobaciones del probador de voces.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch(); ctx, pag, errores = await nueva(nav, VOZ_FALSA)
        await pag.wait_for_selector('.voz', timeout=3000)
        print('\n1. LISTA DE VOCES')
        nombres = await pag.evaluate("[...document.querySelectorAll('.voz .nombre')].map(n => n.textContent)")
        prueba('las voces que llegan con retraso aparecen solas', len(nombres) >= 1)
        prueba('muestra las 6 voces válidas en español (sin la inglesa) y descarta las 2 rotas', len(nombres) == 6 and 'Samantha' not in nombres and not any('undefined' in n or n == '' for n in nombres), nombres)
        prueba('avisa de que ha descartado 2 voces con datos incompletos', 'descartado 2' in await pag.inner_text('#estado-voces'), await pag.inner_text('#estado-voces'))
        prueba('las voces que parecen naturales («Natural», «mejorada») van primero', set(nombres[:2]) == {'Microsoft Elvira Online (Natural) - Spanish (Spain)', 'Mónica (mejorada)'}, nombres)
        marcadas = await pag.evaluate("[...document.querySelectorAll('.voz.actual .nombre')].map(n => n.textContent)")
        prueba('marca como «elección automática de la web» exactamente la voz de más puntos («Google español»: de Google y de España)', marcadas == ['Google español'], marcadas)
        prueba('indica si cada voz es del dispositivo o por internet', await pag.evaluate("[...document.querySelectorAll('.voz')].every(v => /En este dispositivo|Por internet/.test(v.textContent))"))
        await pag.click('#solo-espanol')
        prueba('quitando el filtro aparece también la voz inglesa', await pag.locator('.voz').count() == 7 and await pag.get_attribute('#solo-espanol', 'aria-pressed') == 'false')
        await pag.click('#solo-espanol')
        print('\n2. ESCUCHAR')
        await pag.locator('.voz', has_text='Elvira').get_by_role('button', name='Escuchar').click(); await pag.wait_for_timeout(100)
        v = await pag.evaluate("__voz.habladas[__voz.habladas.length - 1]")
        prueba('al pulsar «Escuchar» lee el texto de la teoría con esa voz, a velocidad 1 y tono 1', v and v['voz'].startswith('Microsoft Elvira') and v['texto'].startswith('Misión 2') and v['ritmo'] == 1 and v['tono'] == 1, v)
        prueba('el botón de esa voz pasa a «Parar»', 'Parar' in await pag.locator('.voz', has_text='Elvira').get_by_role('button').first.inner_text())
        veces = 0
        while await pag.evaluate("__acabar()") and veces < 50: veces += 1
        textos = await pag.evaluate("__voz.habladas.map(h => h.texto)")
        prueba('lee todo en trozos de 180 caracteres o menos y al final el botón vuelve a «Escuchar»', max(len(t) for t in textos) <= 180 and len(textos) >= 2 and 'Escuchar' in await pag.locator('.voz', has_text='Elvira').get_by_role('button').first.inner_text(), (len(textos), max(len(t) for t in textos)))
        await pag.click('#presets button:has-text("Cercana")')
        prueba('el ajuste «Cercana» pone velocidad 0,95 y tono 1,1 y lo muestra', await pag.input_value('#velocidad') == '0.95' and await pag.input_value('#tono') == '1.1' and await pag.inner_text('#valor-velocidad') == '0,95' and await pag.inner_text('#valor-tono') == '1,1')
        await pag.locator('.voz', has_text='Paulina').get_by_role('button', name='Escuchar').click(); await pag.wait_for_timeout(100)
        v = await pag.evaluate("__voz.habladas[__voz.habladas.length - 1]")
        prueba('al escuchar de nuevo usa esos valores y cambia a la nueva voz', v['voz'] == 'Paulina' and v['ritmo'] == 0.95 and v['tono'] == 1.1, v)
        antes = await pag.evaluate("__voz.cancel"); await pag.click('#parar'); await pag.wait_for_timeout(50)
        prueba('«Parar» cancela la voz', await pag.evaluate("__voz.cancel") == antes + 1)
        await pag.select_option('#texto-elegido', 'propio'); n = await pag.evaluate("__voz.habladas.length")
        await pag.locator('.voz').first.get_by_role('button', name='Escuchar').click(); await pag.wait_for_timeout(60)
        prueba('con «mi propio texto» vacío no lee nada y lo dice', await pag.evaluate("__voz.habladas.length") == n and 'Escribe primero' in await pag.inner_text('#estado-voces'))
        await pag.fill('#texto-propio', 'Hola, soy Byte.'); await pag.locator('.voz').first.get_by_role('button', name='Escuchar').click(); await pag.wait_for_timeout(60)
        prueba('con texto propio lo lee tal cual', (await pag.evaluate("__voz.habladas[__voz.habladas.length - 1].texto")) == 'Hola, soy Byte.')
        print('\n3. FAVORITAS Y RESUMEN')
        await pag.locator('.voz', has_text='Elvira').get_by_role('button', name='Me gusta').click()
        prueba('marcar una favorita la deja pulsada y la lista en «Mis favoritas»', await pag.locator('.voz', has_text='Elvira').get_by_role('button', name='Favorita').get_attribute('aria-pressed') == 'true' and 'Elvira' in await pag.inner_text('#lista-favoritas'))
        texto_resumen = await pag.inner_text('#resumen')
        prueba('el resumen incluye dispositivo, cuántas voces hay, la elección automática de la web, las favoritas y el ajuste', all(x in texto_resumen for x in ['Dispositivo:', 'Voces en español: 6 (2 por internet)', 'Elección automática de la web: Google español', 'Microsoft Elvira Online', 'velocidad 0,95 · tono 1,1']), texto_resumen)
        await pag.click('#copiar'); await pag.wait_for_timeout(200)
        prueba('«Copiar el resumen» lo copia al portapapeles', await pag.evaluate("navigator.clipboard.readText()") == texto_resumen and 'Copiado' in await pag.inner_text('#estado-copia'))
        await pag.reload(); await pag.wait_for_selector('.voz')
        prueba('las favoritas se recuerdan al recargar', 'Elvira' in await pag.inner_text('#lista-favoritas'))
        print('\n4. ACCESIBILIDAD Y PANTALLAS')
        prueba('todos los botones tienen nombre accesible', await pag.evaluate("[...document.querySelectorAll('button')].every(b => (b.getAttribute('aria-label') || b.textContent).trim().length > 0)"))
        prueba('no hay errores en la página', not errores, errores); await ctx.close()
        for ancho, alto, esquema in [(320, 568, 'light'), (320, 568, 'dark'), (390, 844, 'dark'), (1280, 800, 'light')]:
            ctx, pag, _ = await nueva(nav, VOZ_FALSA, ancho, alto, esquema); await pag.wait_for_selector('.voz')
            m = await pag.evaluate("() => { const e = document.documentElement; const fuera = [...document.querySelectorAll('.voz, .voz button, .tarjeta')].filter(c => { const r = c.getBoundingClientRect(); return r.right > innerWidth + 0.5 || r.left < -0.5; }).length; const pequenos = [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 43.5 && b.offsetParent).length; return { desborde: e.scrollWidth - e.clientWidth, fuera, pequenos }; }")
            prueba(f'{ancho}×{alto} {esquema}: no se desborda, todo cabe y los botones miden 44 px', m['desborde'] <= 0 and m['fuera'] == 0 and m['pequenos'] == 0, m); await ctx.close()
        print('\n5. NAVEGADOR SIN VOZ')
        ctx, pag, errores = await nueva(nav, SIN_VOZ)
        prueba('sin voz lo explica y no enseña los controles', await pag.is_visible('#zona-sin-voz') and not await pag.is_visible('#zona-principal') and not errores, errores); await ctx.close()
        await nav.close()
    resumen()


asyncio.run(principal())
