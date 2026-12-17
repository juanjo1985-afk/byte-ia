# -*- coding: utf-8 -*-
"""Empaqueta la entrega en un zip desde una lista permitida (TEC-11/TEC-12).

Uso: ``python3 herramientas/empaquetar.py [salida.zip]``

Incluye el código, el contenido, la documentación y las pruebas; excluye
generados (``site/``, ``dist-publico/``, ``node_modules/``, cobertura,
capturas de ``pruebas/salida/``), lo privado del docente y cualquier zip.
Las capturas de la matriz, si se entregan, van una sola vez en su carpeta
de origen: no se duplican galerías (TEC-12). No publica nada fuera.
"""
import argparse
import sys
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CARPETAS = ('contenido', 'docs', 'fuente', 'herramientas', 'modulos',
            'pruebas', 'tipografias', '.github')
ARCHIVOS = ('index.html', 'examen.html', 'traducciones-ca.js', 'README.md',
            'LEEME.md', 'CAMBIOS_ESTA_REVISION.md', 'DOCUMENTACION_TECNICA.md',
            'mkdocs.yml', 'requisitos.txt', 'requisitos-dev.txt',
            '.gitignore', '.nojekyll', 'LICENSE', 'NOTICE', 'AVISO_LEGAL.md')
EXCLUIDAS = {'node_modules', 'coverage', 'salida', '__pycache__', 'site',
             'dist-publico', 'docente', '.pytest_cache'}


def archivos_para_entrega(raiz=RAIZ):
    """Rutas relativas que entran en el zip, sin generados ni privados."""
    rutas = []
    for nombre in ARCHIVOS:
        if (raiz / nombre).is_file():
            rutas.append(nombre)
    # MM-01: una página por cada materia descubierta, no solo la de prueba.
    carpeta_materias = raiz / 'contenido' / 'materias'
    if carpeta_materias.is_dir():
        for subcarpeta in sorted(carpeta_materias.iterdir()):
            pagina = 'materia-' + subcarpeta.name + '.html'
            if subcarpeta.is_dir() and (raiz / pagina).is_file():
                rutas.append(pagina)
    for carpeta in CARPETAS:
        base = raiz / carpeta
        if not base.is_dir():
            continue
        for ruta in sorted(base.rglob('*')):
            if not ruta.is_file() or ruta.is_symlink():
                continue
            relativo = ruta.relative_to(raiz)
            if any(parte in EXCLUIDAS for parte in relativo.parts):
                continue
            if ruta.suffix in ('.zip', '.pyc'):
                continue
            rutas.append(relativo.as_posix())
    return sorted(set(rutas))


def empaquetar(salida, raiz=RAIZ):
    """Escribe el zip de entrega y devuelve cuántos archivos lleva."""
    rutas = archivos_para_entrega(raiz)
    with zipfile.ZipFile(salida, 'w', zipfile.ZIP_DEFLATED) as paquete:
        for relativo in rutas:
            # Reproducible (TEC-V3-08): fecha fija y permisos fijos, para
            # que el mismo contenido dé el mismo zip byte a byte.
            info = zipfile.ZipInfo(relativo, date_time=(2026, 12, 17, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            paquete.writestr(info, (raiz / relativo).read_bytes())
    return len(rutas)


def principal(argumentos=None):
    """Punto de entrada: un argumento opcional con la ruta del zip."""
    analizador = argparse.ArgumentParser(
        description='Empaqueta la entrega en un zip reproducible desde una '
                    'lista permitida (sin generados ni privados).')
    analizador.add_argument('salida', nargs='?', default=None,
                            help='ruta del zip (por defecto byte-ia-entrega.zip)')
    opciones = analizador.parse_args(argumentos)
    salida = Path(opciones.salida) if opciones.salida else RAIZ / 'byte-ia-entrega.zip'
    total = empaquetar(salida)
    print('Zip de entrega escrito en %s con %d archivos.' % (salida, total))
    return 0


if __name__ == '__main__':
    principal()
