# -*- coding: utf-8 -*-
"""Guarda de la validación docente de las misiones nuevas 5 y 6.

Juan Jose Gonzalez Gasalla las validó a su nombre el 17 dic 2026: las
fichas ES/CA y los documentos vigentes deben decirlo, sin dejarlas
como pendientes.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
ESTADO = 'Validado por Juan Jose Gonzalez Gasalla el 2026-12-17'


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_fichas_5_y_6_validadas():
    """Las fichas docentes 5 y 6 constan validadas, en ES y CA."""
    datos = json.loads(_texto('contenido/es/datos.json'))
    misiones = {m['numero']: m for m in datos['listaMisiones']}
    for numero in (5, 6):
        assert misiones[numero]['docente']['estado'] == ESTADO
    assert all(m['docente']['estado'] == ESTADO
               for m in datos['listaMisiones'])
    ca = _texto('contenido/ca/traducciones.json')
    assert 'Pendiente de validación docente' not in ca
    assert 'validació docent de la nova missió pendent' not in ca


def test_documentos_coherentes():
    """La guía y el estado registran la validación con nombre y fecha."""
    for ruta in ('docs/guia/pendientes-humanos.md',
                 'docs/ESTADO_Y_PENDIENTES_V4.md'):
        texto = ' '.join(_texto(ruta).split())
        assert 'misiones 5 y 6' in texto, ruta
        assert 'Juan Jose Gonzalez Gasalla' in texto, ruta
        assert '17 dic 2026' in texto, ruta
