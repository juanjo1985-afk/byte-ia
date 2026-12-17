# -*- coding: utf-8 -*-
"""Ayudas compartidas por los tests unitarios."""
import sys
from pathlib import Path

from conftest import CARPETA_HERRAMIENTAS


def ejecutar_como_principal(nombre_modulo, raiz_temporal, argumentos, monkeypatch):
    """Ejecuta herramientas/<nombre_modulo>.py como programa (__main__) dentro
    de una raíz de proyecto sintética en raiz_temporal.

    Se compila la fuente ORIGINAL con su ruta real como nombre de archivo
    (para que coverage la atribuya al archivo verdadero), pero con
    __file__ apuntando a raiz_temporal/herramientas/, de modo que las constantes
    RAIZ y derivadas del módulo caen en la carpeta temporal y nunca se
    escribe en el repo real. Devuelve el diccionario de globales resultante;
    si el programa llama a sys.exit, la excepción SystemExit se propaga.
    """
    ruta_original = CARPETA_HERRAMIENTAS / (nombre_modulo + '.py')
    fuente = ruta_original.read_text(encoding='utf-8')
    carpeta_temporal = Path(raiz_temporal) / 'herramientas'
    carpeta_temporal.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(sys, 'argv', argumentos)
    globales = {
        '__name__': '__main__',
        '__file__': str(carpeta_temporal / (nombre_modulo + '.py')),
        '__builtins__': __builtins__,
    }
    exec(compile(fuente, str(ruta_original), 'exec'), globales)
    return globales


def escribir(ruta, texto):
    """Escribe texto creando las carpetas padre; devuelve la ruta."""
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(texto, encoding='utf-8')
    return ruta
