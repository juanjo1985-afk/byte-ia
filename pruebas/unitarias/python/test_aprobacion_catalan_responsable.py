# -*- coding: utf-8 -*-
"""Guarda de la aprobación del catalán por el responsable (17 dic 2026).

Juan Jose Gonzalez Gasalla asumió el catalán como responsable sin firma
ni revisión de una persona catalanohablante externa: los documentos
vigentes deben decirlo así, sin fingir revisión lingüística.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_registro_catalan_honesto():
    """El paquete 02 nombra al responsable, la fecha y el límite."""
    texto = _texto('docs/revision-humana/02-firma-catalan.md')
    assert 'Juan Jose Gonzalez Gasalla' in texto
    assert '2026-12-17' in texto
    assert 'sin firma ni revisión' in texto
    assert 'catalanohablante externa' in texto
    assert 'Estado: pendiente de firma' not in texto


def test_pendientes_coherentes():
    """Índice y guía no presentan el catalán como firma pendiente."""
    for ruta in ('docs/revision-humana/README.md',
                 'docs/guia/pendientes-humanos.md',
                 'docs/INDICE_CASOS.md'):
        texto = _texto(ruta)
        assert 'catalanohablante externa' in texto, ruta
        assert 'firma del catalán sigue pendiente' not in texto, ruta
