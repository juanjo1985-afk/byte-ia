# La espera corta entre pasos del jugador automático es por las animaciones de la actividad; las de navegación esperan por condición (QA-09).
# -*- coding: utf-8 -*-
"""Prueba en navegador dirigida por los JSON: para CADA misión de modulos/ai-criterio/datos/misiones/ comprueba lo que la web muestra y la juega.

Por misión (todo se lee del JSON, nada está escrito a mano aquí):
  título, resumen en el mapa, título e introducción de la actividad, teoría (ninguna palabra del JSON falta en pantalla), imagen y su texto alternativo,
  tipo de actividad (hay botones de respuesta, o zonas de error en la caza), partida con las respuestas correctas hasta completar la misión, sin errores de página.
Capturas: pruebas/salida/capturas/ (móvil y portátil, antes y después de jugar) + indice.html.

Uso:  python3 pruebas/prueba_json_navegador.py [--sin-capturas] [--misiones 1,5,24]
"""
import asyncio, html, json, re, sys
from comun import opciones_lanzamiento
from comun_navegador import *
from comun_navegador import JS_PASO, respuestas_desde_json
RESPUESTAS = respuestas_desde_json()
from playwright.async_api import async_playwright

CAPTURAS = '--sin-capturas' not in sys.argv
SOLO = None
if '--misiones' in sys.argv:
    SOLO = {int(x) for x in sys.argv[sys.argv.index('--misiones') + 1].split(',')}
PALABRA = re.compile(r'[\wáéíóúñü]+', re.I)
norm = lambda s: re.sub(r'\s+', ' ', s or '').strip()
palabras = lambda s: set(w.lower() for w in PALABRA.findall(s or ''))

JS_TEXTO = """(v) => { const w = document.createTreeWalker(document.querySelector(v), NodeFilter.SHOW_TEXT); const o = []; let n;
  while ((n = w.nextNode())) { if (n.parentElement && !/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)) o.push(n.textContent); } return o.join(' '); }"""


async def jugar(pag, n):
    """Definición «jugar» de prueba json navegador: cumple su papel en la suite y se describe en el código que la usa."""
    pasos = 0
    for _ in range(80):
        r = await pag.evaluate(JS_PASO, [n, RESPUESTAS])
        if r is None: break
        pasos += 1; await pag.wait_for_timeout(120)
        if await pag.evaluate('(n) => Boolean(estadoJuego.completadas && estadoJuego.completadas[n - 1])', n): break
    return pasos


async def principal():
    """Definición «principal» de prueba json navegador: cumple su papel en la suite y se describe en el código que la usa."""
    misiones = cargar_misiones(); total = len(misiones); url = arrancar_servidor(); filas = []
    prueba('indice.json enumera tantas misiones como archivos mision-XX.json', total == len(list(DATOS.glob('mision-*.json'))) and total > 0, (total, len(list(DATOS.glob('mision-*.json')))))
    if CAPTURAS: (SALIDA / 'capturas').mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        ctx, pag, errores = await abrir(nav, url, total)
        mapa = await pag.evaluate("() => Object.fromEntries([...document.querySelectorAll('[data-numero-mision]')].map(t => [t.getAttribute('data-numero-mision'), (t.querySelector('.resumen-mision')||{}).textContent]))")
        ctx2, pag2, err2 = await abrir(nav, url, total, 1366, 768)
        for m in misiones:
            n = m['numero']
            if SOLO and n not in SOLO: continue
            print(f'\nMISIÓN {n:02d} · {m["tipoActividad"]} · {m["titulo"]}')
            antes = len(errores)
            await pag.evaluate('(n) => irAMision(n)', n); await pag.wait_for_timeout(250)
            vista = '#vista-mision-%d' % n
            titulo = norm(await pag.inner_text('#titulo-mision-%d' % n))
            prueba(f'M{n:02d} el título de la página es el del JSON', titulo == f'Misión {n}: {m["titulo"]}', titulo)
            prueba(f'M{n:02d} el mapa muestra el resumen del JSON', norm(mapa.get(str(n))) == norm(m['resumen']), (mapa.get(str(n)) or '')[:80])
            cuerpo = norm(await pag.evaluate(JS_TEXTO, vista))
            prueba(f'M{n:02d} muestra el título de la actividad', norm(m['tituloActividad']) in cuerpo, m['tituloActividad'])
            if m.get('introduccionActividad'): prueba(f'M{n:02d} muestra la introducción de la actividad', norm(m['introduccionActividad']) in cuerpo)
            en_pantalla = palabras(cuerpo); falta = sorted(palabras(m['teoria']['textoPlano']) - en_pantalla)
            prueba(f'M{n:02d} la teoría del JSON está entera en pantalla', not falta, falta[:6])
            if m.get('imagen'):
                alts = await pag.evaluate('(v) => [...document.querySelectorAll(v + " img")].map(i => i.alt)', vista)
                prueba(f'M{n:02d} la imagen lleva el texto alternativo del JSON', m['imagen'].get('textoAlternativo') in alts, alts)
            # Sin marcas en el DOM (QA-04/SEG-03): correctas e incorrectas se
            # cuentan por el texto de los botones según el JSON de contenido.
            marcas = await pag.evaluate(r"""([v, R]) => { const norm = s => (s || '').replace(/\s+/g, ' ').trim();
              const botones = [...document.querySelectorAll(v + ' button')];
              const cuenta = lista => botones.filter(b => lista.some(t => norm(b.textContent).includes(norm(t)))).length;
              const nombre = document.querySelector(v + ' .nombre-tarjeta');
              return { si: cuenta(R.correctas), no: cuenta(R.incorrectas),
                       tarjeta: nombre ? (R.tarjetas[norm(nombre.textContent)] || '') : '',
                       error: [...document.querySelectorAll(v + ' .zona-caza')].filter(z => R.conError.includes(z.getAttribute('aria-label'))).length,
                       marcasDom: document.querySelectorAll(v + ' [data-correcta], ' + v + ' [data-error]').length }; }""", [vista, RESPUESTAS])
            tipo = m['tipoActividad']
            prueba(f'M{n:02d} sin marcas de respuesta en el DOM', marcas['marcasDom'] == 0, marcas)
            if tipo == 'elecciones': prueba(f'M{n:02d} la actividad ({tipo}) tiene respuestas correctas e incorrectas', marcas['si'] >= 1 and marcas['no'] >= 1, marcas)
            elif tipo == 'tarjetas': prueba(f'M{n:02d} la tarjeta visible tiene categoría en el JSON', bool(marcas['tarjeta']), marcas)
            elif tipo == 'caza': prueba(f'M{n:02d} la caza tiene zonas de error', marcas['error'] >= 1, marcas)
            if CAPTURAS:
                await pag.screenshot(path=str(SALIDA / 'capturas' / f'm{n:02d}-movil-antes.png'), full_page=True)
                await pag2.evaluate('(n) => irAMision(n)', n); await pag2.wait_for_timeout(250); await pag2.screenshot(path=str(SALIDA / 'capturas' / f'm{n:02d}-portatil-antes.png'), full_page=True)
            pasos = await jugar(pag, n)
            hecha = await pag.evaluate('(n) => Boolean(estadoJuego.completadas && estadoJuego.completadas[n - 1])', n)
            if tipo in ('elecciones', 'tarjetas', 'caza', 'laboratorio', 'taller', 'custom-mision-9'):
                prueba(f'M{n:02d} jugando con las respuestas correctas la misión se completa ({pasos} pasos)', hecha, pasos)
            elif not hecha: aviso(f'M{n:02d} ({tipo}) no se completa con el jugador automático: revisar a mano')
            if CAPTURAS: await pag.screenshot(path=str(SALIDA / 'capturas' / f'm{n:02d}-movil-despues.png'), full_page=True)
            prueba(f'M{n:02d} sin errores de página', len(errores) == antes, errores[antes:antes + 2])
            filas.append((n, m['titulo'], tipo, hecha))
        await nav.close()
    if CAPTURAS:
        celdas = ''.join(f'<section><h2>Misión {n:02d} · {html.escape(t)} <small>({tipo}, {"completa" if h else "NO completa"})</small></h2>' + ''.join(f'<a href="capturas/m{n:02d}-{v}.png"><img loading="lazy" src="capturas/m{n:02d}-{v}.png" alt="Misión {n}, {v}"></a>' for v in ('movil-antes', 'portatil-antes', 'movil-despues')) + '</section>' for n, t, tipo, h in filas)
        (SALIDA / 'indice.html').write_text('<!doctype html><meta charset="utf-8"><title>Capturas QA</title><style>body{font:14px system-ui;margin:1rem}section{border-bottom:1px solid #ccc;padding:.5rem 0}img{height:260px;margin:.3rem;border:1px solid #999}</style><h1>Capturas de la prueba en navegador</h1>' + celdas, encoding='utf-8')
        print('\nCapturas en', SALIDA)
    return resumen()

import sys; sys.exit(0 if asyncio.run(principal()) else 1)
