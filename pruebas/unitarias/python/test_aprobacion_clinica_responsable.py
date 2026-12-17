# -*- coding: utf-8 -*-
"""Guarda de la aprobación de la clínica del chat por el responsable.

Juan Jose Gonzalez Gasalla asumió la clínica del chat como responsable
sin revisión clínica externa: los documentos vigentes deben decirlo así,
sin fingir revisión clínica ni de protección de menores.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_registro_clinica_honesto():
    """El paquete 03 nombra al responsable, la fecha y el límite."""
    texto = _texto('docs/revision-humana/03-revision-clinica-chat.md')
    assert 'Juan Jose Gonzalez Gasalla' in texto
    assert '2026-12-17' in texto
    assert 'sin revisión\nclínica externa' in texto
    assert 'Estado: pendiente de firma' not in texto


def test_pendientes_coherentes():
    """Índice y guía no presentan la clínica como firma pendiente."""
    for ruta in ('docs/revision-humana/README.md',
                 'docs/guia/pendientes-humanos.md',
                 'docs/INDICE_CASOS.md'):
        texto = _texto(ruta)
        assert 'sin revisión clínica externa' in texto, ruta
        assert 'clínica del chat sigue pendiente' not in texto, ruta
