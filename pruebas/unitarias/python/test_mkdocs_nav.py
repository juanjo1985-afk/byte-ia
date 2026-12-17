"""Caso 28: ninguna página de docs/ queda fuera de la navegación.

Las 9 páginas que MkDocs strict marcaba fuera de nav (decisiones v4,
volver atrás, cabeceras HTTP y los 6 paquetes de revisión humana)
entraron en la navegación a propósito; esta guarda impide que una
página nueva vuelva a quedar huérfana sin decidirlo.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def test_todas_las_paginas_docs_estan_en_nav():
    yml = (RAIZ / "mkdocs.yml").read_text(encoding="utf-8")
    paginas = sorted(
        str(p.relative_to(RAIZ / "docs"))
        for p in (RAIZ / "docs").rglob("*.md")
    )
    assert paginas, "sin páginas en docs/"
    fuera = [p for p in paginas if p not in yml]
    assert fuera == [], f"páginas fuera de la navegación: {fuera}"


def test_nav_no_cita_paginas_inexistentes():
    yml = (RAIZ / "mkdocs.yml").read_text(encoding="utf-8")
    for linea in yml.splitlines():
        linea = linea.strip()
        if linea.startswith("- ") and linea.endswith(".md"):
            ruta = linea.rsplit(": ", 1)[-1].strip()
            assert (RAIZ / "docs" / ruta).is_file(), ruta
