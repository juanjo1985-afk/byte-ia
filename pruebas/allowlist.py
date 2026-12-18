# -*- coding: utf-8 -*-
"""Allowlist única de consola/red para las suites Python (caso 3).

Estricto también con avisos: pageerror, console.error y console.warning
hacen fallar, salvo estos 404 conocidos y documentados: imágenes
opcionales del docente (imagenes/*.png, con ilustración SVG de respaldo)
y el vídeo opcional explicacion.mp4 (con diapositivas de respaldo).
La gemela TypeScript es pruebas/playwright-ts/tests/helpers/allowlist.ts;
ambas deben decir lo mismo (guarda en test_allowlist_unica.py).
"""
import re

RED_CONOCIDA = (
    re.compile(r'/imagenes/[\w.-]+\.png$'),
    re.compile(r'/explicacion\.mp4$'),
)


def es_red_conocida(url):
    """True si la URL es un 404 conocido y documentado de la allowlist."""
    return any(patron.search(url or '') for patron in RED_CONOCIDA)
