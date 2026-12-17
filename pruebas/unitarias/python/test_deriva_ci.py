"""Caso 29: la deriva CI cubre todas las páginas materia-*.html.

Antes el control citaba solo materia-prueba.html con git diff, así
que una segunda materia modificada (o una página nueva sin confirmar
tras ensamblar) pasaba inadvertida. Ahora usa el patrón completo con
git status, que ve modificadas y nuevas, y mensaje claro.
"""
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
PATRON = ":(glob)materia-*.html"


def test_publicar_usa_patron_completo_no_solo_prueba():
    yml = (RAIZ / ".github/workflows/publicar.yml").read_text(encoding="utf-8")
    assert PATRON in yml
    assert "git status --porcelain" in yml
    assert "Deriva en páginas generadas" in yml
    assert "git diff --exit-code -- index.html examen.html materia-prueba.html" not in yml


def _git(carpeta, *args):
    """Ejecuta git en la carpeta temporal y devuelve su salida."""
    return subprocess.run(
        ["git", *args], cwd=carpeta, capture_output=True, text=True, check=True
    ).stdout


def test_deriva_de_segunda_materia_y_pagina_nueva_se_detectan(tmp_path):
    _git(tmp_path, "init", "-q")
    _git(tmp_path, "config", "user.email", "prueba@ejemplo.invalid")
    _git(tmp_path, "config", "user.name", "Prueba")
    (tmp_path / "materia-prueba.html").write_text("prueba\n", encoding="utf-8")
    (tmp_path / "materia-mates.html").write_text("mates\n", encoding="utf-8")
    _git(tmp_path, "add", ".")
    _git(tmp_path, "commit", "-qm", "base")
    assert _git(tmp_path, "status", "--porcelain", "--", PATRON) == ""
    # Deriva provocada en la segunda materia y página nueva sin confirmar.
    (tmp_path / "materia-mates.html").write_text("mates cambiado\n", encoding="utf-8")
    (tmp_path / "materia-nueva.html").write_text("nueva\n", encoding="utf-8")
    salida = _git(tmp_path, "status", "--porcelain", "--", PATRON)
    assert "materia-mates.html" in salida
    assert "materia-nueva.html" in salida
