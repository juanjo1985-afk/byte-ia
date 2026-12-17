# -*- coding: utf-8 -*-
"""Tests de herramientas/empaquetar.py con raíz sintética."""
import zipfile

import empaquetar
from ayudas import escribir


def test_archivos_para_entrega_excluye_generados_y_privados(tmp_path):
    """Sin site/, dist, node_modules, capturas ni docente en el zip."""
    escribir(tmp_path / 'index.html', '<html>')
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json', '{}')
    escribir(tmp_path / 'site' / 'index.html', 'generado')
    escribir(tmp_path / 'pruebas' / 'salida' / 'captura.png', 'png')
    escribir(tmp_path / 'pruebas' / 'unitarias' / 'js' / 'node_modules' / 'x.js', 'x')
    escribir(tmp_path / 'docente' / 'claves' / 'examen_claves.js', 'secreto')
    rutas = empaquetar.archivos_para_entrega(tmp_path)
    assert 'index.html' in rutas
    assert 'contenido/es/datos.json' in rutas
    assert not any(r.startswith(('site/', 'docente/')) for r in rutas)
    assert not any('node_modules' in r or 'salida' in r for r in rutas)


def test_empaquetar_escribe_zip(tmp_path):
    """El zip contiene los archivos de la lista, una sola vez cada uno."""
    escribir(tmp_path / 'README.md', 'hola')
    escribir(tmp_path / 'docs' / 'guia.md', 'guía')
    salida = tmp_path / 'entrega.zip'
    total = empaquetar.empaquetar(salida, tmp_path)
    with zipfile.ZipFile(salida) as paquete:
        nombres = paquete.namelist()
    assert total == len(nombres) == len(set(nombres))
    assert 'docs/guia.md' in nombres


def test_principal_con_salida(tmp_path, monkeypatch):
    """principal escribe en la ruta indicada."""
    monkeypatch.setattr(empaquetar, 'RAIZ', tmp_path)
    escribir(tmp_path / 'README.md', 'hola')
    salida = tmp_path / 'salida.zip'
    assert empaquetar.principal([str(salida)]) == 0
    assert salida.is_file()


def test_principal_sin_argumentos_y_carpetas_ausentes(tmp_path, monkeypatch):
    """Sin argumentos usa byte-ia-entrega.zip; carpetas ausentes no fallan."""
    monkeypatch.setattr(empaquetar, 'RAIZ', tmp_path)
    escribir(tmp_path / 'README.md', 'hola')
    assert empaquetar.principal([]) == 0
    assert (tmp_path / 'byte-ia-entrega.zip').is_file()


def test_excluye_zip_y_como_programa(tmp_path, monkeypatch):
    """Los .zip no entran y el módulo funciona como programa."""
    from ayudas import ejecutar_como_principal
    escribir(tmp_path / 'docs' / 'viejo.zip', 'zip')
    escribir(tmp_path / 'README.md', 'hola')
    assert 'docs/viejo.zip' not in empaquetar.archivos_para_entrega(tmp_path)
    ejecutar_como_principal('empaquetar', tmp_path,
                            ['empaquetar.py', str(tmp_path / 'salida.zip')],
                            monkeypatch)
    assert (tmp_path / 'salida.zip').is_file()
