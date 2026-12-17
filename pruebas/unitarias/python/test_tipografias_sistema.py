"""Caso 13: tipografías del sistema como diseño (decisión 17 dic 2026).

Sin @font-face ni archivos .woff pedidos o distribuidos: no puede
haber 404 de fuentes ni licencia de tipografía de terceros aplicable.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def test_sin_font_face_ni_woff_en_lo_servido():
    for ruta in ("fuente/estilos.css", "index.html", "examen.html"):
        texto = (RAIZ / ruta).read_text(encoding="utf-8")
        assert "@font-face" not in texto, ruta
        assert ".woff" not in texto, ruta


def test_pilas_del_sistema_sin_nombres_de_terceros():
    css = (RAIZ / "fuente/estilos.css").read_text(encoding="utf-8")
    for nombre in ("Unbounded", "Inter", "JetBrains"):
        assert nombre not in css
    assert "--fuente-texto: system-ui" in css
    assert "--fuente-numeros: ui-monospace" in css


def test_decision_registrada_y_licencias_coherentes():
    licencias = (RAIZ / "tipografias/LICENCIAS.txt").read_text(encoding="utf-8")
    assert "17 de diciembre de 2026" in licencias
    assert "No se distribuye ningun archivo de tipografia de terceros" in licencias
    for ruta in ("NOTICE", "AVISO_LEGAL.md"):
        assert "SIL OFL" not in (RAIZ / ruta).read_text(encoding="utf-8"), ruta
    assert not list((RAIZ / "tipografias").glob("*.woff*"))
