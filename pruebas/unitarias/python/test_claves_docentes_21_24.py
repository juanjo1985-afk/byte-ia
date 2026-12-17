# -*- coding: utf-8 -*-
"""Guarda de las claves docentes 21-24 del examen final.

Juan Jose Gonzalez Gasalla las revisó y aprobó una a una el 17 dic
2026. Los documentos vigentes deben registrarlo sin escribir los
valores, y ningún archivo del repo debe contenerlos.
"""
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_revision_registrada_sin_valores():
    """La guía, el estado y el paquete registran la revisión."""
    for ruta in ('docs/guia/pendientes-humanos.md',
                 'docs/guia/cobertura-examen.md',
                 'docs/ESTADO_Y_PENDIENTES_V4.md',
                 'docs/revision-humana/05-pendientes-humanos.md'):
        texto = ' '.join(_texto(ruta).split())
        assert '21' in texto and '24' in texto, ruta
        assert 'Juan Jose Gonzalez Gasalla' in texto, ruta
        assert '17 dic 2026' in texto, ruta
        # Ningún valor de clave escrito en la documentación.
        assert not re.search(r"2[1-4]\s*[:=]\s*\{?\s*correcta", texto), ruta


def test_sin_claves_en_el_repo():
    """El examen público no lleva claves y no hay carpeta docente."""
    examen = json.loads(_texto('contenido/es/examen.json'))
    for pregunta in examen['PREGUNTAS_DEL_EXAMEN']:
        assert 'correcta' not in pregunta
    assert not (RAIZ / 'docente').exists()
