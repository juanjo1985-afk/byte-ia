# -*- coding: utf-8 -*-
"""Tests de herramientas/publicar_licencia.py con raíz sintética.

ensamblar.ensamblar se sustituye por un sustituto que anota la llamada: aquí se
prueba el guardarraíl --revision-legal-hecha y el cambio de
LICENCIA_PUBLICADA, no el ensamblador.
"""
import json
import sys

import pytest

import ensamblar
import publicar_licencia
from ayudas import ejecutar_como_principal, escribir


@pytest.fixture()
def proyecto(tmp_path, monkeypatch):
    """Raíz sintética con licencia sin publicar; devuelve (raíz, llamadas al ensamblador)."""
    llamadas = []
    monkeypatch.setattr(ensamblar, 'ensamblar',
                        lambda solo_publico=False: llamadas.append(solo_publico))
    monkeypatch.setattr(publicar_licencia, 'RAIZ', tmp_path)
    monkeypatch.setattr(publicar_licencia, 'DATOS',
                        tmp_path / 'contenido' / 'es' / 'datos.json')
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json',
             json.dumps({'LICENCIA_PUBLICADA': False, 'otro': 1}))
    for nombre in ('LICENSE', 'NOTICE', 'AVISO_LEGAL.md'):
        escribir(tmp_path / nombre, 'texto')
    return tmp_path, llamadas


def _datos(proyecto):
    """Lee el datos.json sintético ya parseado."""
    return json.loads((proyecto / 'contenido' / 'es' / 'datos.json')
                      .read_text(encoding='utf-8'))


def test_sin_opcion_no_cambia_nada(proyecto, monkeypatch, capsys):
    raiz, llamadas = proyecto
    monkeypatch.setattr(sys, 'argv', ['publicar_licencia.py'])
    assert publicar_licencia.principal() == 0
    assert _datos(raiz)['LICENCIA_PUBLICADA'] is False
    assert llamadas == []
    assert 'No se ha cambiado nada.' in capsys.readouterr().out


def test_con_opcion_publica_y_reensambla(proyecto, monkeypatch, capsys):
    raiz, llamadas = proyecto
    monkeypatch.setattr(sys, 'argv',
                        ['publicar_licencia.py', '--revision-legal-hecha'])
    assert publicar_licencia.principal() == 0
    datos = _datos(raiz)
    assert datos['LICENCIA_PUBLICADA'] is True
    assert datos['otro'] == 1  # el resto del JSON se conserva
    assert llamadas == [True]  # reensambla solo lo público
    assert 'LICENCIA_PUBLICADA = true' in capsys.readouterr().out


def test_con_opcion_ya_publicada(proyecto, monkeypatch, capsys):
    raiz, llamadas = proyecto
    escribir(raiz / 'contenido' / 'es' / 'datos.json',
             json.dumps({'LICENCIA_PUBLICADA': True}))
    monkeypatch.setattr(sys, 'argv',
                        ['publicar_licencia.py', '--revision-legal-hecha'])
    assert publicar_licencia.principal() == 0
    assert _datos(raiz)['LICENCIA_PUBLICADA'] is True
    assert llamadas == [True]
    assert 'ya estaba en true' in capsys.readouterr().out


def test_con_opcion_sin_clave_aborta(proyecto, monkeypatch):
    raiz, llamadas = proyecto
    escribir(raiz / 'contenido' / 'es' / 'datos.json', json.dumps({'otro': 1}))
    monkeypatch.setattr(sys, 'argv',
                        ['publicar_licencia.py', '--revision-legal-hecha'])
    with pytest.raises(SystemExit, match='No se encontró LICENCIA_PUBLICADA'):
        publicar_licencia.principal()
    assert llamadas == []


@pytest.mark.parametrize('falta', ['LICENSE', 'NOTICE', 'AVISO_LEGAL.md'])
def test_con_opcion_falta_archivo_legal_aborta(proyecto, monkeypatch, falta):
    raiz, llamadas = proyecto
    (raiz / falta).unlink()
    monkeypatch.setattr(sys, 'argv',
                        ['publicar_licencia.py', '--revision-legal-hecha'])
    with pytest.raises(SystemExit, match='Falta ' + falta):
        publicar_licencia.principal()
    assert _datos(raiz)['LICENCIA_PUBLICADA'] is False
    assert llamadas == []


def test_como_programa_sin_opcion(tmp_path, monkeypatch, capsys):
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('publicar_licencia', tmp_path,
                           ['publicar_licencia.py'], monkeypatch)
    assert salida.value.code == 0
    assert 'No se ha cambiado nada.' in capsys.readouterr().out


def test_como_programa_con_opcion(tmp_path, monkeypatch):
    llamadas = []
    monkeypatch.setattr(ensamblar, 'ensamblar',
                        lambda solo_publico=False: llamadas.append(solo_publico))
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json',
             json.dumps({'LICENCIA_PUBLICADA': False}))
    for nombre in ('LICENSE', 'NOTICE', 'AVISO_LEGAL.md'):
        escribir(tmp_path / nombre, 'texto')
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('publicar_licencia', tmp_path,
                           ['publicar_licencia.py', '--revision-legal-hecha'],
                           monkeypatch)
    assert salida.value.code == 0
    assert json.loads((tmp_path / 'contenido' / 'es' / 'datos.json')
                      .read_text(encoding='utf-8'))['LICENCIA_PUBLICADA'] \
        is True
    assert llamadas == [True]
