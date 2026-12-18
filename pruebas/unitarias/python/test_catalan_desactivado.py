# -*- coding: utf-8 -*-
"""Catalán desactivado hasta revisión (auditoría fases 0-7, casos 1, 5, 6 y 8).

El producto ensamblado lleva el interruptor en false, el contenido y el
diccionario CA se conservan, los errores de perfil están completos en
catalán y la reactivación es un solo cambio documentado.
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ / 'herramientas'))
import construir_dist  # noqa: E402
import ensamblar  # noqa: E402


def test_interruptor_desactivado_y_paginas_en_castellano():
    """El ensamblador desactiva CA y ninguna página publicada lo activa."""
    assert ensamblar.CATALAN_ACTIVO is False
    for pagina in ('index.html', 'examen.html', 'materia-prueba.html'):
        texto = (RAIZ / pagina).read_text(encoding='utf-8')
        assert '/*catalan-activo*/false' in texto, pagina
        assert '/*catalan-activo*/true' not in texto, pagina
        assert '__CATALAN_ACTIVO__' not in texto, pagina


def test_reactivacion_es_un_solo_interruptor(monkeypatch):
    """Con CATALAN_ACTIVO=True el marcador sale en true (reactivación)."""
    monkeypatch.setattr(ensamblar, 'CATALAN_ACTIVO', True)
    documento = ensamblar.construir_pagina('plantilla_materia.html',
                                           'materia-x.html',
                                           reemplazos={'__ID__': 'prueba'})
    assert '/*catalan-activo*/true' in documento
    assert '/*catalan-activo*/false' not in documento


def test_contenido_ca_conservado_y_errores_de_perfil_completos():
    """Diccionario CA presente y errores de perfil traducidos (caso 8)."""
    ca = json.loads((RAIZ / 'contenido/ca/traducciones.json').read_text(encoding='utf-8'))
    textos = json.loads((RAIZ / 'contenido/es/textos.json').read_text(encoding='utf-8'))
    assert len(ca) > 7000
    for clave in ('escribe-tu-nombre-o-un-apodo-para',
                  'escudo-de-privacidad-escribe-solo-tu-nombre-2',
                  'no-escribas-numeros-largos-telefonos-ni-correos',
                  'usa-solo-letras-numeros-y-espacios-en',
                  'ya-hay-un-perfil-con-ese-nombre',
                  'ya-hay-demasiados-perfiles-en-este-dispositivo',
                  'seguro-que-quieres-borrar-el-perfil-de',
                  'se-perderan-sus-estrellas', 'confirmar-borrar-final'):
        assert textos[clave] in ca, clave
        assert ca[textos[clave]] != textos[clave], clave


def test_documento_de_reactivacion():
    """La reactivación está documentada paso a paso."""
    texto = (RAIZ / 'docs/CATALAN_DESACTIVADO.md').read_text(encoding='utf-8')
    assert 'CATALAN_ACTIVO = True' in texto
    assert 'ensamblar.py --publico' in texto


def test_diccionario_fuera_de_lo_publicado_mientras_ca_desactivado():
    """El diccionario se conserva en el repo pero no se publica."""
    assert (RAIZ / 'traducciones-ca.js').is_file()
    assert 'traducciones-ca.js' not in construir_dist.archivos_exactos()
