"""Caso 18: cifras QA con origen y evidencia fechada archivada.

La evidencia de la ronda Bloque 5 + Quick Win 1 vive en
docs/EVIDENCIA_QA_2026-12-17.md con comando/alcance/fecha/commit, la
matriz 336 reejecutada en el cierre v5 y la portada documental
enlazando a ella sin cifras viejas.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
EVIDENCIA = RAIZ / "docs/EVIDENCIA_QA_2026-12-17.md"
COMMITS_RONDA = (
    "ec43ffa", "572c77b", "e5d6a4b", "c0bce1d", "3378309",
    "b46a639", "aef7156", "502cfe6", "c60911e",
)


def test_evidencia_cita_toda_la_ronda_con_commit():
    texto = EVIDENCIA.read_text(encoding="utf-8")
    for commit in COMMITS_RONDA:
        assert commit in texto, commit
    assert "17 dic 2026" in texto
    assert "LICENCIA_PUBLICADA=false" in texto


def test_matriz_336_reejecutada_en_cierre_v5():
    texto = EVIDENCIA.read_text(encoding="utf-8")
    assert "336/336 OK" in texto
    assert "saltada por decisión de Juanjo" in texto
    for ruta in ("LEEME.md", "docs/leeme.md"):
        leeme = (RAIZ / ruta).read_text(encoding="utf-8")
        assert "336/336 correctas" in leeme, ruta


def test_portada_sin_cifras_viejas_y_enlaza_evidencia():
    portada = (RAIZ / "docs/index.md").read_text(encoding="utf-8")
    assert "EVIDENCIA_QA_2026-12-17.md" in portada
    for cifra_vieja in ("183 superadas", "434/434", "643/643"):
        assert cifra_vieja not in portada, cifra_vieja
