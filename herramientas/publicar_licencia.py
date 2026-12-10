#!/usr/bin/env python3
"""Publica el LICENSE y el AVISO_LEGAL.md definitivos (copiándolos desde el material privado a la raíz) SOLO cuando la revisión legal está hecha.

Uso:
    python3 herramientas/publicar_licencia.py                          # solo muestra el estado
    python3 herramientas/publicar_licencia.py --revision-legal-hecha   # lo publica
"""
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ensamblar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
ARCHIVOS = ('LICENSE', 'AVISO_LEGAL.md')
CARPETA_PRIVADA = RAIZ / 'docente' / 'licencia'
PRIVADO = CARPETA_PRIVADA / 'LICENSE'
PUBLICO = RAIZ / 'LICENSE'


def main():
    if not PRIVADO.exists():
        sys.exit('No encuentro docente/licencia/LICENSE: este comando se ejecuta desde la copia de trabajo que tiene la carpeta docente/.')
    if '--revision-legal-hecha' not in sys.argv:
        print('LICENSE publicado en la raíz:', 'SÍ' if PUBLICO.exists() else 'NO (pendiente de revisión legal)')
        print('Para publicarlo cuando lo haya revisado una persona con criterio legal: python3 herramientas/publicar_licencia.py --revision-legal-hecha')
        return
    for nombre in ARCHIVOS:
        shutil.copy(CARPETA_PRIVADA / nombre, RAIZ / nombre)
        print('Publicado:', RAIZ / nombre)
    datos = RAIZ / 'fuente' / 'js' / 'js_datos.js'
    texto = datos.read_text(encoding='utf-8')
    nuevo = re.sub(r'const LICENCIA_PUBLICADA = false;', 'const LICENCIA_PUBLICADA = true;', texto)
    if nuevo != texto:
        datos.write_text(nuevo, encoding='utf-8')
        print('Activada la línea de licencia del pie de página (LICENCIA_PUBLICADA = true).')
    ensamblar.ensamblar()
    print('Recuerda cambiar el aviso de licencia del README (ya no son «todos los derechos reservados»)')
    print('y volver a generar el paquete público (python3 herramientas/construir_dist.py).')


if __name__ == '__main__':
    main()
