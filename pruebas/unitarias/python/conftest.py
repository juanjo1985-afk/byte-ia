# -*- coding: utf-8 -*-
"""Tests unitarios pytest de herramientas/*.py.

Sin red, sin navegador y sin tocar archivos reales del repo: todo lo que
escribe usa tmp_path y monkeypatch de las constantes de ruta de cada módulo.

Ejecutar desde la raíz del repo:
    python -m pytest pruebas/unitarias/python --cov=herramientas \
        --cov-config=pruebas/unitarias/python/.coveragerc
"""
import sys
from pathlib import Path

RAIZ_REPO = Path(__file__).resolve().parents[3]
CARPETA_HERRAMIENTAS = RAIZ_REPO / 'herramientas'

# herramientas/ no es un paquete: se importa añadiéndola al sys.path,
# igual que hace construir_dist.py con ensamblar.
if str(CARPETA_HERRAMIENTAS) not in sys.path:
    sys.path.insert(0, str(CARPETA_HERRAMIENTAS))
