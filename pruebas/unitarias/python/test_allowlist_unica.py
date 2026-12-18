# -*- coding: utf-8 -*-
"""Allowlist única gemela Python/TypeScript (auditoría fases 0-7, caso 3)."""
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ / 'pruebas'))
from allowlist import es_red_conocida  # noqa: E402


def test_allowlist_solo_imagen_y_video_opcionales():
    """Solo imagenes/*.png y explicacion.mp4 están permitidos."""
    assert es_red_conocida('http://127.0.0.1/imagenes/mision6.png')
    assert es_red_conocida('http://127.0.0.1/explicacion.mp4')
    assert not es_red_conocida('http://127.0.0.1/contenido/es/datos.json')
    assert not es_red_conocida('http://127.0.0.1/index.html')
    assert not es_red_conocida('')


def test_gemelas_dicen_lo_mismo():
    """La allowlist TS contiene los mismos patrones que la Python."""
    ts = (RAIZ / 'pruebas/playwright-ts/tests/helpers/allowlist.ts').read_text(encoding='utf-8')
    assert r'/\/imagenes\/[\w.-]+\.png$/' in ts
    assert r'/\/explicacion\.mp4$/' in ts
    comun = (RAIZ / 'pruebas/playwright-ts/tests/helpers/comun.ts').read_text(encoding='utf-8')
    assert "m.type() !== 'warning'" in comun  # estricto también con avisos
