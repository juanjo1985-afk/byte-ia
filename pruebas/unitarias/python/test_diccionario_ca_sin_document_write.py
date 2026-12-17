# -*- coding: utf-8 -*-
"""Estructural 2 (caso 16): diccionario catalán sin document.write."""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
PLANTILLAS = {
    'fuente/plantilla.html': "guion.src = 'traducciones-ca.js';",
    'fuente/plantilla_examen.html': "guion.src = 'traducciones-ca.js';",
    'fuente/plantilla_correccion.html': "guion.src = '../traducciones-ca.js';",
}


def _leer(ruta):
    """Lee un archivo del proyecto en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_sin_document_write_en_plantillas_ni_generadas():
    """Ninguna plantilla ni página generada usa document.write."""
    for ruta in list(PLANTILLAS) + ['index.html', 'examen.html']:
        assert 'document.write(' not in _leer(ruta), ruta


def test_carga_ordenada_solo_en_catalan_con_csp_intacta():
    """Carga dinámica ordenada, oculta hasta aplicar y CSP sin cambios."""
    for ruta, origen in PLANTILLAS.items():
        texto = _leer(ruta)
        assert origen in texto, ruta
        assert 'guion.async = false;' in texto, ruta
        assert 'guion.onerror = mostrar;' in texto, ruta
        assert "document.documentElement.style.visibility = 'hidden';" in texto, ruta
        assert "script-src 'self' 'unsafe-inline'" in texto, ruta
    idioma = _leer('fuente/js/js_idioma.js')
    assert "document.documentElement.style.visibility = '';" in idioma
