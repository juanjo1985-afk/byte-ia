# -*- coding: utf-8 -*-
"""DOC4-01: la vuelta atrás desde el zip no depende de .git."""
from pathlib import Path

import empaquetar

RAIZ = Path(__file__).resolve().parents[3]
HUELLAS = (
    '2dcf7f2887b2acaef276c505c5ea9e5b7679767b',   # v3
    '210cacd1a23c03acfb06d4c90062b03884a6d002',   # v4
    'ec43ffaa3ebf8f243b4dc093f02ea400b7171e08',   # Bloque 5 cambio 1
    '572c77b78338d6ccadb48dc5f32a36262c035410',   # cambio 2
    'e5d6a4bba86cb2d91dd5fe42b536fd7aa2132388',   # cambio 3
    'c0bce1d744fa435a9cc443671ac9f03cf8b37e3a',   # cambio 4
    '33783094b3eb232d8b85171528f37f7370230009',   # cambio 5
    'b46a639d3b61671646745b96ccaf8c7276bb1880',   # cambio 6
    'aef71566d5e10ee4b403c5f76ae9fcba1a80035c',   # cambio 7
)


def test_guia_de_vuelta_atras_en_la_entrega_sin_git():
    """La guía viaja en el zip; .git no, y el procedimiento es con zips."""
    rutas = empaquetar.archivos_para_entrega(RAIZ)
    assert 'docs/VOLVER_ATRAS.md' in rutas
    assert not any(ruta.startswith('.git/') for ruta in rutas)
    guia = (RAIZ / 'docs' / 'VOLVER_ATRAS.md').read_text(encoding='utf-8')
    for huella in HUELLAS:
        assert huella in guia
    assert 'byte-ia-academy-todo-2026-12-17-auditoria-v3-aplicada-v4.zip' in guia
    assert 'sin necesitar la carpeta `.git`' in guia
