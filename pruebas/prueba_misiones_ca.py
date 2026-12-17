# Esperas cortas por animaciones entre vistas; la recarga de idioma espera por condición en prueba_idioma (QA-09).
# -*- coding: utf-8 -*-
"""Juega las 42 misiones en catalán (?idioma=ca): título «Missió N», actividad completable y sin errores de página.

Uso: python3 pruebas/prueba_misiones_ca.py
"""
import asyncio, sys
from comun import opciones_lanzamiento, prueba, resumen
from comun import RAIZ
from comun_navegador import (arrancar_servidor, cargar_misiones, estado_completo,
                             registrar_errores, respuestas_desde_json, JS_PASO, CLAVE)
import json as _json
RESPUESTAS = respuestas_desde_json()
TRADUCCIONES_CA = _json.loads((RAIZ / 'contenido' / 'ca' / 'traducciones.json').read_text(encoding='utf-8'))
from playwright.async_api import async_playwright



async def principal():
    """Definición «principal» de prueba misiones ca: cumple su papel en la suite y se describe en el código que la usa."""
    misiones = cargar_misiones(); total = len(misiones)
    url = arrancar_servidor() + '?idioma=ca'
    async with async_playwright() as p:
        nav = await p.chromium.launch(**opciones_lanzamiento())
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844})
        pag = await ctx.new_page()
        errores = []
        registrar_errores(pag, errores)
        await pag.goto(url)
        await pag.evaluate('(a) => localStorage.setItem(a[0], JSON.stringify(a[1]))', [CLAVE, estado_completo(total)])
        await pag.reload(); await pag.wait_for_timeout(400)
        prueba('idioma ca activo', await pag.evaluate("() => document.documentElement.lang") == 'ca')
        await pag.click('.tarjeta-perfil button')
        await pag.wait_for_timeout(300)
        await pag.evaluate('() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAlMapa(); }')
        await pag.wait_for_timeout(200)
        for n in range(1, total + 1):
            antes = len(errores)
            await pag.evaluate('(n) => irAMision(n)', n)
            await pag.wait_for_timeout(200)
            titulo = (await pag.inner_text('#titulo-mision-%d' % n)).strip()
            titulo_ca = TRADUCCIONES_CA.get(misiones[n - 1]['titulo'], '')
            prueba(f'M{n:02d} título en catalán según el diccionario', titulo == f'Missió {n}: {titulo_ca}', titulo[:80])
            pasos = 0
            for _ in range(80):
                r = await pag.evaluate(JS_PASO, [n, RESPUESTAS])
                if r is None:
                    break
                pasos += 1
                await pag.wait_for_timeout(100)
                if await pag.evaluate('(n) => Boolean(estadoJuego.completadas && estadoJuego.completadas[n - 1])', n):
                    break
            hecha = await pag.evaluate('(n) => Boolean(estadoJuego.completadas && estadoJuego.completadas[n - 1])', n)
            prueba(f'M{n:02d} se completa en catalán ({pasos} pasos)', hecha, pasos)
            prueba(f'M{n:02d} sin errores de página en catalán', len(errores) == antes, errores[antes:antes + 2])
        await nav.close()
    return resumen()


if __name__ == '__main__':
    sys.exit(0 if asyncio.run(principal()) else 1)
