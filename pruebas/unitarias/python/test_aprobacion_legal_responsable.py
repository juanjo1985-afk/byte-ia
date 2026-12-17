# -*- coding: utf-8 -*-
"""Guarda de la aprobación legal del responsable (17 dic 2026).

Juan Jose Gonzalez Gasalla aprobó las licencias como responsable y abrió
la puerta legal sin revisión jurídica externa: los avisos y el registro
deben decirlo así, sin fingir firma de una persona jurista, y la
atribución de la misión 19 quedó aprobada por el responsable sin verificación externa.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8."""
    return (RAIZ / ruta).read_text(encoding='utf-8')


def test_puerta_abierta_y_registro_honesto():
    """La bandera vale true y el registro nombra al responsable y el límite."""
    datos = json.loads(_texto('contenido/es/datos.json'))
    assert datos['LICENCIA_PUBLICADA'] is True
    registro = _texto('docs/REGISTRO_REVISION_LEGAL.md')
    assert 'Estado: APROBADA' in registro
    assert 'Juan Jose Gonzalez Gasalla' in registro
    assert '2026-12-17' in registro
    assert 'no consta revisión jurídica externa' in registro
    assert 'misión 19' in registro and 'sin verificación externa' in registro
    assert 'atribución de la misión 19' in registro.lower()


def test_avisos_sin_borrador_y_con_mision_19():
    """NOTICE y AVISO_LEGAL ya no son borrador y atribuyen la misión 19."""
    for ruta in ('NOTICE', 'AVISO_LEGAL.md'):
        texto = _texto(ruta)
        assert 'BORRADOR' not in texto, ruta
        assert 'Juan Jose Gonzalez Gasalla' in texto, ruta
        assert 'revisión jurídica externa' in texto, ruta
        assert '19' in texto and 'AI Fluency' in texto, ruta
