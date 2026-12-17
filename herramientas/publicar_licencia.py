# -*- coding: utf-8 -*-
"""Activa la licencia en el pie de la web tras la aprobación registrada.

Uso (SOLO cuando conste en docs/REGISTRO_REVISION_LEGAL.md la aprobación de
LICENSE / NOTICE / AVISO_LEGAL; en 2026-12-17 la firmó el responsable del
proyecto, sin revisión jurídica externa):

    python3 herramientas/publicar_licencia.py --revision-legal-hecha

Efectos:
  1. Pone LICENCIA_PUBLICADA = true en contenido/es/datos.json
  2. Asegura que existen LICENSE, NOTICE y AVISO_LEGAL.md en la raíz
  3. Vuelve a ensamblar las páginas públicas

Sin la opción --revision-legal-hecha no hace cambios (evita activaciones accidentales).
"""
import argparse
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATOS = RAIZ / 'contenido' / 'es' / 'datos.json'


def principal():
    """Publica la licencia solo si se confirma la aprobación registrada con --revision-legal-hecha."""
    analizador = argparse.ArgumentParser(description='Publicar licencia en Byte IA Academy')
    analizador.add_argument(
        '--revision-legal-hecha',
        action='store_true',
        help='Confirma que la aprobación legal ya consta registrada (nombre histórico de la opción)'
    )
    opciones = analizador.parse_args()
    if not opciones.revision_legal_hecha:
        print('No se ha cambiado nada.')
        print('Cuando la aprobación legal conste registrada, ejecuta:')
        print('  python3 herramientas/publicar_licencia.py --revision-legal-hecha')
        print('Hasta entonces LICENCIA_PUBLICADA debe permanecer en false.')
        return 0

    for nombre in ('LICENSE', 'NOTICE', 'AVISO_LEGAL.md'):
        if not (RAIZ / nombre).is_file():
            sys.exit('Falta ' + nombre + ' en la raíz del proyecto.')

    datos = json.loads(DATOS.read_text(encoding='utf-8'))
    if datos.get('LICENCIA_PUBLICADA') is True:
        print('LICENCIA_PUBLICADA ya estaba en true.')
    elif datos.get('LICENCIA_PUBLICADA') is False:
        datos['LICENCIA_PUBLICADA'] = True
        DATOS.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print('LICENCIA_PUBLICADA = true en contenido/es/datos.json')
    else:
        sys.exit('No se encontró LICENCIA_PUBLICADA en contenido/es/datos.json')

    sys.path.insert(0, str(RAIZ / 'herramientas'))
    import ensamblar
    ensamblar.ensamblar(solo_publico=True)
    print('Páginas públicas reensambladas.')
    print('Siguiente paso: python3 herramientas/construir_dist.py')
    print('Publica solo dist-publico/ (no la raíz del repo).')
    return 0


if __name__ == '__main__':
    sys.exit(principal())
