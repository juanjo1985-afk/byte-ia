# -*- coding: utf-8 -*-
"""Caso 25: la guía de materias se prueba siguiéndola, sin mirar código.

La guía (docs/guia/materias.md) promete un ejemplo completo y copiable:
estos tests extraen sus dos bloques JSON tal cual están escritos, crean
la materia con ellos y exigen que el validador la acepte como jugable.
Si alguien edita el ejemplo y lo rompe, la guía deja de cumplir lo que
promete y este test lo caza.
"""
import json
import re
from pathlib import Path

import validar_contenido

RAIZ = Path(__file__).resolve().parents[3]
GUIA = RAIZ / "docs" / "guia" / "materias.md"


def _bloques_json_de_la_guia():
    """Los bloques ```json de la guía, en orden: manifiesto y datos."""
    texto = GUIA.read_text(encoding="utf-8")
    return re.findall(r"```json\n(.*?)```", texto, re.S)


def test_guia_trae_ejemplo_completo_manifiesto_y_datos():
    """Exactamente dos bloques JSON y ambos se pueden leer como JSON."""
    bloques = _bloques_json_de_la_guia()
    assert len(bloques) == 2, (
        "la guía debe traer el manifiesto y los datos del ejemplo "
        "completo (hay %d bloques JSON)" % len(bloques))
    manifiesto, datos = (json.loads(bloque) for bloque in bloques)
    assert manifiesto["id"] == "ejemplo-guia"
    assert set(datos) == {"textos", "etapas", "misiones", "examen",
                          "diploma", "glosario"}


def test_materia_creada_solo_con_la_guia_es_valida(capsys):
    """La materia del ejemplo, creada solo copiando la guía, se acepta."""
    manifiesto, datos = (json.loads(bloque)
                         for bloque in _bloques_json_de_la_guia())
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_materias(
        {"materias/ejemplo-guia/manifiesto.json": manifiesto,
         "materias/ejemplo-guia/datos.json": datos}, informe)
    assert informe.fallos == []
    salida = capsys.readouterr().out
    assert "ejemplo-guia" in salida and "válida" in salida, salida


def test_guia_explica_crear_validar_ensamblar():
    """El recorrido crear-validar-ensamblar y las tablas están escritos."""
    texto = GUIA.read_text(encoding="utf-8")
    for fragmento in ("contenido/materias/",
                      "python3 herramientas/validar_contenido.py",
                      "python3 herramientas/ensamblar.py --publico",
                      "Tabla de campos",
                      "umbralAprobado",
                      "claveAlmacen",
                      "progresoRecuperado",
                      "terminal-y-python.md"):
        assert fragmento in texto, fragmento
