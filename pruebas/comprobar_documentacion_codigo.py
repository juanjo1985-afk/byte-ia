# -*- coding: utf-8 -*-
"""Comprueba que el código Python propio está documentado (TEC-09).

Uso (desde cualquier carpeta):

    python3 pruebas/comprobar_documentacion_codigo.py
    python3 pruebas/comprobar_documentacion_codigo.py otra/carpeta [...]

Falla con código de salida 1 si algún módulo, clase, función o método de
las carpetas indicadas (por defecto ``herramientas/`` y ``pruebas/``,
incluido este propio comprobador) no tiene docstring, y lista cada caso
con su archivo y línea. En los tests, una función ``test_*`` con nombre
descriptivo (tres o más palabras) cuenta como documentada por su nombre;
las ayudas de test sí necesitan docstring. Solo usa la biblioteca
estándar, para poder ejecutarse en la integración continua sin instalar
nada. El JavaScript lo revisa comprobar-documentacion.mjs.
"""
import ast
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def revisar_python(ruta):
    """Problemas de documentación de un archivo Python y cuántas definiciones tiene.

    Devuelve (problemas, total): ``problemas`` es la lista de textos
    «archivo:línea: ...» por cada módulo, clase, función o método sin
    docstring, y ``total`` el número de definiciones revisadas (sin
    contar el propio módulo).
    """
    arbol = ast.parse(ruta.read_text(encoding='utf-8'), filename=str(ruta))
    problemas = []
    if not ast.get_docstring(arbol):
        problemas.append('%s:1: el módulo no tiene docstring de cabecera' % ruta)
    definiciones = [nodo for nodo in ast.walk(arbol)
                    if isinstance(nodo, (ast.FunctionDef, ast.AsyncFunctionDef,
                                         ast.ClassDef))]
    for nodo in definiciones:
        # Política de tests (TEC-09): test_* descriptivo documenta por nombre.
        if nodo.name.startswith('test_') and nodo.name.count('_') >= 3:
            continue
        docstring = ast.get_docstring(nodo) or ''
        if len(docstring) < 25:
            problemas.append('%s:%d: «%s» no tiene docstring significativo '
                             '(mínimo 25 caracteres, TEC-V3-09)'
                             % (ruta, nodo.lineno, nodo.name))
    return problemas, len(definiciones)


# Extensión -> función que revisa un archivo de ese tipo. Para JavaScript
# se añade aquí su entrada cuando exista revisar_javascript (ver cabecera).
REVISIONES = {'.py': revisar_python}


def principal(argumentos=None):
    """Revisa las carpetas indicadas (por defecto herramientas/) y devuelve 0 o 1."""
    carpetas = [Path(argumento) for argumento in (argumentos or sys.argv[1:])]
    if not carpetas:
        carpetas = [RAIZ / 'herramientas', RAIZ / 'pruebas']
    problemas = []
    archivos = 0
    definiciones = 0
    for carpeta in carpetas:
        for ruta in sorted(carpeta.rglob('*')):
            if any(parte in ('node_modules', 'coverage', 'salida', '__pycache__')
                   for parte in ruta.parts):
                continue
            revisar = REVISIONES.get(ruta.suffix)
            if revisar is None or not ruta.is_file():
                continue
            archivos += 1
            problemas_archivo, total = revisar(ruta)
            problemas += problemas_archivo
            definiciones += total
    print('Documentación del código: %d archivo(s), %d definición(es), '
          '%d sin docstring.' % (archivos, definiciones, len(problemas)))
    for problema in problemas:
        print('  FALTA ' + problema)
    return 1 if problemas else 0


if __name__ == '__main__':
    sys.exit(principal())
