# -*- coding: utf-8 -*-
"""QA estático: activador html|json|auto de la teoría de misiones."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import RAIZ, prueba, aviso, resumen


def main():
    """Definición «main» de prueba activador teoria: cumple su papel en la suite y se describe en el código que la usa."""
    print('\nACTIVADOR DE FUENTE DE TEORÍA')
    cargador = (RAIZ / 'fuente' / 'js' / 'js_cargador_modulo.js').read_text(encoding='utf-8')
    motores = (RAIZ / 'fuente' / 'js' / 'js_motores.js').read_text(encoding='utf-8')
    plantilla = (RAIZ / 'fuente' / 'plantilla.html').read_text(encoding='utf-8')
    index = RAIZ / 'index.html'
    index_t = index.read_text(encoding='utf-8') if index.is_file() else ''

    prueba('plantilla incluye js_cargador_modulo.js', '{{js_cargador_modulo.js}}' in plantilla or 'ByteCargadorModulo' in index_t)
    for nombre in (
        'obtenerFuenteTeoria',
        'fijarFuenteTeoria',
        'resolverHtmlTeoria',
        'precargarTeoriasJson',
        'necesitaPrecargaJson',
        'htmlTeoriaDesdeJson',
        'CLAVE_FUENTE_TEORIA',
    ):
        prueba('cargador expone/define ' + nombre, nombre in cargador)

    prueba('fuentes válidas html json auto', all(x in cargador for x in ("'html'", "'json'", "'auto'")) or all(x in cargador for x in ('html: true', 'json: true', 'auto: true')))
    prueba('lee parámetro URL teoria=', 'teoria' in cargador and 'URLSearchParams' in cargador)
    prueba('motores usan resolverHtmlTeoria', 'resolverHtmlTeoria' in motores)
    textos = (RAIZ / 'contenido' / 'es' / 'textos.json').read_text(encoding='utf-8')
    prueba('vistas marcan data-fuente-teoria', 'data-fuente-teoria' in motores or 'data-fuente-teoria' in textos)
    prueba('registrarActividades precarga JSON si hace falta', 'necesitaPrecargaJson' in motores and 'precargarTeoriasJson' in motores)
    prueba('htmlTeoriaDesdeJson escapa <', 'escaparHtml' in cargador and '&lt;' in cargador)

    # Dist incluye modulos
    dist_py = (RAIZ / 'herramientas' / 'construir_dist.py').read_text(encoding='utf-8')
    prueba('construir_dist contempla carpeta modulos', 'modulos' in dist_py)

    # Docs
    prueba('existe guía ACTIVADOR_FUENTE_TEORIA.md', (RAIZ / 'docs' / 'ACTIVADOR_FUENTE_TEORIA.md').is_file())

    if index_t:
        prueba('index ensamblado contiene ByteCargadorModulo', 'ByteCargadorModulo' in index_t)
        prueba('index contiene data-fuente-teoria en plantilla de vista', 'data-fuente-teoria' in index_t)

    ok = resumen('prueba_activador_teoria')
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
