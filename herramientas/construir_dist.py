# -*- coding: utf-8 -*-
"""Genera ``dist-publico/``: la carpeta con SOLO los archivos que se publican (lista de permitidos) y comprueba que no lleva nada privado.

Uso:

    python3 herramientas/construir_dist.py

Publica el contenido de ``dist-publico/`` (y no la raíz del repositorio): así un archivo interno no se publica por accidente.
El proceso falla (código de salida 1) si en esa carpeta hay algo que no esté en la lista o algo privado del docente.
No necesita la carpeta ``docente/``.
"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ensamblar  # noqa: E402

RAIZ = ensamblar.RAIZ
DESTINO = RAIZ / 'dist-publico'

# Lo único que se publica. Si algo nuevo debe publicarse, se añade aquí a propósito.
ARCHIVOS_PERMITIDOS = ['index.html', 'examen.html', 'qa-completo.html', '.nojekyll']
ARCHIVOS_OPCIONALES = ['LICENSE', 'AVISO_LEGAL.md']   # solo si la revisión legal está hecha y se ha publicado con herramientas/publicar_licencia.py
CARPETAS_PERMITIDAS = {'tipografias': ('*.woff', '*.woff2', '*.txt', '*.md'), 'herramientas': ('medir-dispositivo.html',)}   # medir-dispositivo.html se abre desde el móvil para anotar su pantalla
PROHIBIDO_EN_NOMBRE = ('corregir', 'examen_claves', 'docente', 'rubrica')
PROHIBIDO_EN_CONTENIDO = ('CLAVES_DEL_EXAMEN',)


def construir():
    ensamblar.ensamblar(solo_publico=True)
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    DESTINO.mkdir()
    for nombre in ARCHIVOS_PERMITIDOS:
        origen = RAIZ / nombre
        if not origen.exists():
            sys.exit('Falta un archivo que debe publicarse: ' + nombre)
        shutil.copy(origen, DESTINO / nombre)
    for nombre in ARCHIVOS_OPCIONALES:
        if (RAIZ / nombre).exists():
            shutil.copy(RAIZ / nombre, DESTINO / nombre)
    for carpeta, patrones in CARPETAS_PERMITIDAS.items():
        (DESTINO / carpeta).mkdir()
        for patron in patrones:
            for archivo in (RAIZ / carpeta).glob(patron):
                shutil.copy(archivo, DESTINO / carpeta / archivo.name)


def comprobar():
    """Devuelve la lista de problemas (vacía si todo está bien)."""
    problemas = []
    permitidos = set(ARCHIVOS_PERMITIDOS) | set(ARCHIVOS_OPCIONALES)
    for archivo in sorted(DESTINO.rglob('*')):
        if not archivo.is_file():
            continue
        relativo = archivo.relative_to(DESTINO).as_posix()
        carpeta = relativo.split('/')[0] if '/' in relativo else ''
        if relativo not in permitidos and carpeta not in CARPETAS_PERMITIDAS:
            problemas.append('archivo que no está en la lista de permitidos: ' + relativo)
        if any(x in archivo.name.lower() for x in PROHIBIDO_EN_NOMBRE):
            problemas.append('nombre prohibido: ' + relativo)
        if archivo.suffix in ('.html', '.js', '.css', '.txt', '.md'):
            texto = archivo.read_text(encoding='utf-8', errors='ignore')
            problemas += ['contiene «' + x + '»: ' + relativo for x in PROHIBIDO_EN_CONTENIDO if x in texto]
    for requerido in ('index.html', 'examen.html'):
        if not (DESTINO / requerido).is_file():
            problemas.append('falta ' + requerido)
    return problemas


if __name__ == '__main__':
    construir()
    problemas = comprobar()
    archivos = sorted(a.relative_to(DESTINO).as_posix() for a in DESTINO.rglob('*') if a.is_file())
    print('dist-publico/ contiene ' + str(len(archivos)) + ' archivos: ' + ', '.join(archivos))
    if problemas:
        print('PROBLEMAS:\n - ' + '\n - '.join(problemas))
        sys.exit(1)
    print('Comprobado: solo hay archivos de la lista de permitidos y nada privado.')
