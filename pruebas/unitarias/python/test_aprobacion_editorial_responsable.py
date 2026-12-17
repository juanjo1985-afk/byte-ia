# -*- coding: utf-8 -*-
"""Guarda de la aprobación editorial 42/42 por el responsable.

Juan Jose Gonzalez Gasalla asumió la editorial pedagógica como
responsable sin revisión editorial externa: los documentos vigentes
deben decirlo así, sin fingir revisión independiente, y la validación
docente de las misiones 5 y 6 consta validada por separado.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_registro_editorial_honesto():
    """El paquete 05 nombra al responsable, la fecha y el límite."""
    texto = _texto('docs/revision-humana/05-pendientes-humanos.md')
    assert 'Juan Jose Gonzalez Gasalla' in texto
    assert '2026-12-17' in texto
    assert 'sin revisión editorial externa' in texto
    assert 'Validación docente de misiones 5 y 6\nvalidada por Juan Jose Gonzalez Gasalla' in texto


def test_pendientes_coherentes():
    """Índice y guía no presentan la editorial como firma pendiente."""
    for ruta in ('docs/revision-humana/README.md',
                 'docs/guia/pendientes-humanos.md',
                 'docs/ESTADO_Y_PENDIENTES_V4.md'):
        texto = ' '.join(_texto(ruta).split()).lower()
        assert 'sin revisión editorial externa' in texto, ruta
    assert 'editorial pendiente' not in _texto(
        'docs/revision-humana/01-legal-y-atribucion-mision-18.md')
