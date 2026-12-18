# -*- coding: utf-8 -*-
"""Estructural 1 (caso 14): la antigua misión 5 se parte en dos (42 misiones)."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _datos():
    """Lee el contenido real en español para comprobar las 42 misiones."""
    return json.loads((RAIZ / 'contenido/es/datos.json').read_text(encoding='utf-8'))


def test_42_misiones_etapas_y_estrellas():
    """42 misiones, etapa 2 con 5, 126 estrellas y matriz definida 336."""
    datos = _datos()
    assert datos['TOTAL_MISIONES'] == 42 and datos['TOTAL_ESTRELLAS'] == 126
    assert [m['numero'] for m in datos['listaMisiones']] == list(range(1, 43))
    assert datos['listaEtapas'][1]['misiones'] == [5, 6, 7, 8, 9]
    assert (RAIZ / 'pruebas/prueba_matriz_336.py').is_file()
    assert '42 misiones × 2 idiomas' in (RAIZ / 'pruebas/prueba_matriz_336.py').read_text(encoding='utf-8')


def test_dos_mitades_con_actividad_y_validacion_docente():
    """Cada mitad tiene actividad propia y validación docente de Juanjo."""
    datos = _datos()
    m5, m6 = datos['listaMisiones'][4], datos['listaMisiones'][5]
    assert 'Reglas frente a datos' in m5['titulo'] and 'red neuronal' in m6['titulo']
    assert datos['listaTarjetasReglasDatos'] and datos['opcionesReglasDatos']
    assert datos['listaMensajesSpam']
    for mision in (m5, m6):
        assert mision['docente']['estado'] == 'Validado por Juan Jose Gonzalez Gasalla el 2026-12-17'


def test_glosas_en_16_y_22():
    """Las antiguas 15 y 21 (ahora 16 y 22) abren con glosas de vocabulario."""
    datos = _datos()
    assert 'Palabras de esta misión' in datos['listaMisiones'][15]['explicacion']
    assert 'Palabras de esta misión' in datos['listaMisiones'][21]['explicacion']


def test_examenes_tras_renumerar():
    """Examen final 1–15 con 24 preguntas; bloque etapa 2 cubre 5–9."""
    examen = json.loads((RAIZ / 'contenido/es/examen.json').read_text(encoding='utf-8'))
    assert len(examen['PREGUNTAS_DEL_EXAMEN']) == 24
    assert {p['mision'] for p in examen['PREGUNTAS_DEL_EXAMEN']} >= set(range(1, 16))
    bloque = json.loads((RAIZ / 'contenido/es/examenes-bloque.json').read_text(encoding='utf-8'))
    assert {p['mision'] for p in bloque['EXAMENES_DE_BLOQUE']['2']} == {5, 6, 7, 8, 9}
