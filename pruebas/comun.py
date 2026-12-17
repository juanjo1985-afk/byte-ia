# -*- coding: utf-8 -*-
"""Utilidades mínimas para pruebas estáticas (sin Playwright)."""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
_fallos = []
_avisos = []
_pasadas = 0

def prueba(nombre, condicion, detalle=None):
    """Definición «prueba» de comun: cumple su papel en la suite y se describe en el código que la usa."""
    global _pasadas
    if condicion:
        _pasadas += 1
        print('  PASA  ' + nombre)
    else:
        _fallos.append(nombre)
        print('  FALLA ' + nombre + ((': ' + repr(detalle)[:200]) if detalle is not None else ''))

def aviso(nombre, detalle=None):
    """Definición «aviso» de comun: cumple su papel en la suite y se describe en el código que la usa."""
    _avisos.append(nombre)
    print('  AVISO ' + nombre + ((': ' + str(detalle)[:200]) if detalle is not None else ''))

def resumen(titulo='RESUMEN'):
    """Definición «resumen» de comun: cumple su papel en la suite y se describe en el código que la usa."""
    print()
    print('=== ' + titulo + ' ===')
    print('PASA: %d  FALLA: %d  AVISO: %d' % (_pasadas, len(_fallos), len(_avisos)))
    if _fallos:
        print('Fallos:')
        for f in _fallos:
            print(' - ' + f)
    return len(_fallos) == 0


def opciones_lanzamiento():
    """Argumentos para chromium.launch(): si BYTE_IA_CHROMIUM apunta a un Chromium del sistema, se usa ese
    (útil donde Playwright no puede descargar el suyo); si no, el Chromium de Playwright."""
    import os
    ruta = os.environ.get('BYTE_IA_CHROMIUM', '')
    return {'executable_path': ruta} if ruta else {}


async def esperar_listo(pag, selector=None):
    """Espera por condición (QA-09): documento cargado y, si se pide, selector visible.

    Sustituye a wait_for_timeout tras goto/reload: no duerme un tiempo fijo
    ni sigue antes de que la página esté lista."""
    await pag.wait_for_function("() => document.readyState === 'complete'")
    if selector:
        await pag.wait_for_selector(selector, state='visible')
