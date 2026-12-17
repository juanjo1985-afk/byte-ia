# -*- coding: utf-8 -*-
"""Prueba del cambio 4 del Bloque 5: cobertura del examen final.

El examen final anuncia las misiones 1 a 15; cada una debe tener al
menos una pregunta atribuida, en castellano y con traducción catalana
de enunciado y opciones. Sin claves: el examen público no las lleva.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _examen():
    """Lee el examen final real del proyecto."""
    ruta = RAIZ / 'contenido' / 'es' / 'examen.json'
    return json.loads(ruta.read_text(encoding='utf-8'))


def test_cobertura_misiones_1_a_15():
    """Las 15 misiones tienen pregunta y los puntos cuadran."""
    examen = _examen()
    preguntas = examen['PREGUNTAS_DEL_EXAMEN']
    assert {p['mision'] for p in preguntas} >= set(range(1, 16))
    assert sum(p['puntos'] for p in preguntas) == \
        examen['DATOS_DEL_EXAMEN']['puntos']


def test_pregunta_mision_15_en_es_y_ca_sin_clave():
    """La pregunta de la misión 15 está traducida y no lleva clave."""
    ruta = RAIZ / 'contenido' / 'ca' / 'traducciones.json'
    traducciones = json.loads(ruta.read_text(encoding='utf-8'))
    pregunta = next(p for p in _examen()['PREGUNTAS_DEL_EXAMEN']
                    if p['mision'] == 15 and p['tipo'] == 'test')
    assert pregunta['enunciado'] in traducciones
    assert all(opcion in traducciones for opcion in pregunta['opciones'])
    assert not {'correcta', 'huella', 'explicacion'} & set(pregunta)
