# -*- coding: utf-8 -*-
"""Guarda del escenario, la promesa y el responsable de datos.

Juanjo lo decidió el 17 dic 2026: familias en casa; aprender IA
jugando, sin cuentas y sin que los datos salgan del dispositivo; cada
familia responde de los datos de su dispositivo. Las firmas del
proyecto constan a nombre de Juan Jose Gonzalez Gasalla y no deben
confundirse con recibir esos datos.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _texto(ruta):
    """Lee un archivo del repo en UTF-8 y normaliza espacios."""
    return ' '.join((RAIZ / ruta).read_text(encoding='utf-8').split()).lower()


def test_decision_registrada_en_docs():
    """Estado, pendientes, privacidad y paquete registran la decisión."""
    for ruta in ('README.md',
                 'LEEME.md',
                 'docs/ESTADO_Y_PENDIENTES_V4.md',
                 'docs/guia/pendientes-humanos.md',
                 'docs/guia/privacidad-centros.md',
                 'docs/CHECKLIST_PUBLICACION.md',
                 'docs/revision-humana/README.md',
                 'docs/revision-humana/05-pendientes-humanos.md'):
        texto = _texto(ruta)
        assert 'familias en casa' in texto, ruta
        assert 'sin cuentas' in texto, ruta
        assert 'datos salgan del dispositivo' in texto, ruta
        assert 'cada familia' in texto, ruta
        assert '17 dic 2026' in texto or '17 de diciembre de 2026' in texto, ruta
    privacidad = _texto('docs/guia/privacidad-centros.md')
    assert 'no hay servidor propio ni datos de menores' in privacidad
    assert 'no recibe esos datos' in privacidad
    assert 'eso lo decide el centro' not in privacidad


def test_textos_visibles_es_ca_mismo_contenido():
    """Familias y privacidad dicen lo mismo en ES y CA, ya ensamblado."""
    es = json.loads((RAIZ / 'contenido/es/textos.json').read_text(
        encoding='utf-8'))
    ca = json.loads((RAIZ / 'contenido/ca/traducciones.json').read_text(
        encoding='utf-8'))
    intro = es['byte-ia-es-una-web-educativa-para']
    titulo = es['privacidad-responsable-titulo']
    privacidad = es['privacidad-responsable-texto']
    assert 'familias en casa' in intro
    assert 'aprender inteligencia artificial jugando, sin cuentas' in intro
    assert titulo == 'Responsable y conservación'
    assert 'cada familia es responsable de los datos' in privacidad
    assert 'no tiene cuentas ni servidor propio' in privacidad
    assert 'Juan Jose Gonzalez Gasalla consta como responsable del ' \
        'proyecto y de sus firmas, pero no recibe esos datos' in privacidad
    assert 'centro que la use debe decidir' not in privacidad
    assert 'borrador' not in titulo.lower()
    # El catalán lleva el mismo contenido, no un resumen.
    assert 'famílies a casa' in ca[intro]
    assert 'sense comptes' in ca[intro]
    assert ca[titulo] == 'Responsable i conservació'
    assert 'cada família és responsable de les dades' in ca[privacidad]
    assert 'no té comptes ni servidor propi' in ca[privacidad]
    assert 'no rep aquestes dades' in ca[privacidad]
    # Y consta en las páginas ensambladas y en el diccionario servido.
    indice = (RAIZ / 'index.html').read_text(encoding='utf-8')
    diccionario = (RAIZ / 'traducciones-ca.js').read_text(encoding='utf-8')
    assert 'familias en casa' in indice
    assert 'cada familia es responsable de los datos' in indice
    assert 'famílies a casa' in diccionario
    assert 'cada família és responsable de les dades' in diccionario
