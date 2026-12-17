# -*- coding: utf-8 -*-
"""Guarda de la asunción sin lector de pantalla ni dispositivos.

Juan Jose Gonzalez Gasalla asumió publicar sin prueba física: los
documentos vigentes deben registrarlo sin fingir la prueba y sin
declarar conformidad WCAG.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
FRASE = 'sin prueba con lector de pantalla ni dispositivos físicos'


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def _plano(ruta):
    """Devuelve el texto con espacios normalizados y en minúsculas."""
    return ' '.join(_texto(ruta).split()).lower()


def test_registro_asuncion_honesto():
    """El documento 04 nombra al responsable, la fecha y el límite."""
    texto = _texto('docs/revision-humana/04-lector-pantalla-y-dispositivos.md')
    plano = ' '.join(texto.split()).lower()
    assert 'Juan Jose Gonzalez Gasalla' in texto
    assert '2026-12-17' in texto
    assert FRASE in plano
    assert 'no se declara' in plano and 'wcag' in plano
    assert 'Estado: pendiente de firma' not in texto


def test_pendientes_coherentes():
    """Índice, guía y estado no presentan la prueba como hecha."""
    for ruta in ('docs/revision-humana/README.md',
                 'docs/guia/pendientes-humanos.md',
                 'docs/ESTADO_Y_PENDIENTES_V4.md',
                 'docs/INDICE_CASOS.md',
                 'README.md'):
        plano = _plano(ruta)
        assert FRASE in plano, ruta
        assert 'no se declara conformidad wcag' in plano, ruta
