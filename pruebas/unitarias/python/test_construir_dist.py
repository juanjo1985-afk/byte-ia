# -*- coding: utf-8 -*-
"""Tests de herramientas/construir_dist.py con raíz y dist sintéticos.

ensamblar.ensamblar se sustituye por un sustituto que escribe las páginas
públicas en la raíz temporal: aquí se prueba la lista de permitidos y la
comprobación, no el ensamblador (eso está en test_ensamblar.py).
"""
import json

import pytest

import construir_dist
import ensamblar
from ayudas import ejecutar_como_principal, escribir


@pytest.fixture()
def raiz(tmp_path, monkeypatch):
    """Raíz sintética; construir_dist y ensamblar apuntan a tmp_path."""
    monkeypatch.setattr(construir_dist, 'RAIZ', tmp_path)
    monkeypatch.setattr(construir_dist, 'DESTINO', tmp_path / 'dist-publico')
    monkeypatch.setattr(ensamblar, 'RAIZ', tmp_path)
    monkeypatch.setattr(ensamblar, 'CARPETA_CONTENIDO', tmp_path / 'contenido')

    def ensamblar_simulado(solo_publico=False):
        """Sustituto del ensamblador: escribe las dos páginas públicas."""
        assert solo_publico is True  # construir nunca genera la docente
        escribir(tmp_path / 'index.html', '<html>índice</html>')
        escribir(tmp_path / 'examen.html', '<html>examen</html>')
        escribir(tmp_path / 'traducciones-ca.js', 'window.BYTE_IA_CA_DATOS = {};')

    monkeypatch.setattr(ensamblar, 'ensamblar', ensamblar_simulado)
    escribir(tmp_path / '.nojekyll', '')
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json',
             json.dumps({'LICENCIA_PUBLICADA': False}))
    escribir(tmp_path / 'contenido' / 'es' / 'textos.json', '{}')
    escribir(tmp_path / 'contenido' / 'manifiesto.json',
             json.dumps({'archivos': {'es/datos.json': 'datos',
                                      'es/textos.json': 'textos'}}))
    return tmp_path


def _poner_licencia(raiz, valor):
    """Escribe datos.json con LICENCIA_PUBLICADA = valor (None: sin la clave)."""
    datos = {} if valor is None else {'LICENCIA_PUBLICADA': valor}
    escribir(raiz / 'contenido' / 'es' / 'datos.json', json.dumps(datos))


# ---------------------------------------------------------------------------
# licencia_publicada
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('valor,esperado', [
    (True, True), (False, False), (None, False),  # None = clave ausente
    ('true', False), (1, False),                  # solo el True de JSON
])
def test_licencia_publicada(raiz, valor, esperado):
    """Comprueba licencia publicada con casos límite y el resultado esperado."""
    _poner_licencia(raiz, valor)
    assert construir_dist.licencia_publicada() is esperado


def test_licencia_publicada_sin_datos_falla(raiz):
    (raiz / 'contenido' / 'es' / 'datos.json').unlink()
    with pytest.raises(FileNotFoundError):
        construir_dist.licencia_publicada()


# ---------------------------------------------------------------------------
# construir
# ---------------------------------------------------------------------------

def test_construir_copia_solo_permitidos(raiz):
    escribir(raiz / 'LICENSE', 'licencia')
    escribir(raiz / 'tipografias' / 'fuente.woff2', 'binario')
    escribir(raiz / 'tipografias' / 'programa.exe', 'no')
    escribir(raiz / 'contenido' / 'es' / 'textos.json', '{}')
    escribir(raiz / 'contenido' / 'esquemas' / 'x.schema.json', '{}')
    escribir(raiz / 'contenido' / 'claves.json', '{}')       # nombre prohibido
    escribir(raiz / 'modulos' / 'ai' / 'datos.json', '{}')
    escribir(raiz / 'modulos' / 'ai' / 'docente' / 'secreto.json', '{}')
    escribir(raiz / 'herramientas' / 'medir-dispositivo.html', '<html>')
    escribir(raiz / 'herramientas' / 'otro.html', '<html>')
    (raiz / 'contenido' / 'carpeta.json').mkdir()  # carpeta con pinta de archivo

    construir_dist.construir()

    destino = raiz / 'dist-publico'
    publicados = sorted(p.relative_to(destino).as_posix()
                        for p in destino.rglob('*') if p.is_file())
    assert publicados == [
        '.nojekyll',
        'contenido/es/datos.json',
        'contenido/es/textos.json',
        'contenido/manifiesto.json',
        'examen.html',
        'index.html',
        'modulos/ai/datos.json',
        'tipografias/fuente.woff2',
    ]
    # Sin licencia publicada, LICENSE no se copia aunque exista.
    assert not (destino / 'LICENSE').exists()
    assert construir_dist.comprobar() == []


def test_construir_con_licencia_copia_opcionales_existentes(raiz):
    _poner_licencia(raiz, True)
    escribir(raiz / 'LICENSE', 'licencia')
    escribir(raiz / 'NOTICE', 'aviso')
    # AVISO_LEGAL.md no existe: se salta sin fallar.
    construir_dist.construir()
    destino = raiz / 'dist-publico'
    assert (destino / 'LICENSE').is_file()
    assert (destino / 'NOTICE').is_file()
    assert not (destino / 'AVISO_LEGAL.md').exists()


def test_construir_borra_dist_anterior(raiz):
    escribir(raiz / 'dist-publico' / 'viejo.txt', 'viejo')
    construir_dist.construir()
    assert not (raiz / 'dist-publico' / 'viejo.txt').exists()


def test_construir_sin_carpetas_permitidas(raiz):
    # Sin tipografias/, modulos/ ni herramientas/ en la raíz: no falla.
    construir_dist.construir()
    assert (raiz / 'dist-publico' / 'index.html').is_file()


def test_construir_falta_archivo_permitido_aborta(raiz):
    (raiz / '.nojekyll').unlink()
    with pytest.raises(SystemExit, match='Falta un archivo que debe '
                                         'publicarse: .nojekyll'):
        construir_dist.construir()


# ---------------------------------------------------------------------------
# comprobar (dist sintético, sin tocar el dist real)
# ---------------------------------------------------------------------------

@pytest.fixture()
def dist(raiz):
    """Carpeta dist-publico/ sintética con las dos páginas obligatorias."""
    destino = raiz / 'dist-publico'
    escribir(destino / 'index.html', '<html>índice</html>')
    escribir(destino / 'examen.html', '<html>examen</html>')
    escribir(raiz / 'traducciones-ca.js', 'window.BYTE_IA_CA_DATOS = {};')
    return destino


def test_comprobar_dist_limpio(raiz, dist):
    escribir(dist / 'contenido' / 'es' / 'datos.json', '{}')
    escribir(raiz / 'tipografias' / 'f.woff', 'binario')
    escribir(dist / 'tipografias' / 'f.woff', 'binario')
    (dist / 'carpeta-vacia').mkdir()
    assert construir_dist.comprobar() == []


def test_comprobar_detecta_no_permitido(dist):
    escribir(dist / 'secreto.txt', 'x')
    escribir(dist / 'contenido' / 'pagina.html', '<html>')
    problemas = construir_dist.comprobar()
    assert 'archivo que no está en la lista exacta de permitidos: secreto.txt' \
        in problemas
    assert 'archivo que no está en la lista exacta de permitidos: ' \
           'contenido/pagina.html' in problemas


def test_comprobar_detecta_nombre_y_carpeta_prohibidos(dist):
    escribir(dist / 'contenido' / 'examen_claves.json', '{}')
    escribir(dist / 'modulos' / 'docente' / 'datos.json', '{}')
    escribir(dist / 'contenido' / 'esquemas' / 'x.json', '{}')
    problemas = construir_dist.comprobar()
    assert 'nombre prohibido: contenido/examen_claves.json' in problemas
    assert 'carpeta prohibida: modulos/docente/datos.json' in problemas
    assert 'carpeta prohibida: contenido/esquemas/x.json' in problemas


def test_comprobar_detecta_claves_en_contenido(dist):
    escribir(dist / 'index.html', 'const CLAVES_DEL_EXAMEN = {};')
    problemas = construir_dist.comprobar()
    assert 'contiene «CLAVES_DEL_EXAMEN»: index.html' in problemas


def test_comprobar_detecta_falta_de_paginas(dist):
    (dist / 'index.html').unlink()
    (dist / 'examen.html').unlink()
    problemas = construir_dist.comprobar()
    assert 'falta index.html' in problemas
    assert 'falta examen.html' in problemas


def test_comprobar_no_lee_binarios_como_texto(raiz, dist):
    # Un .woff2 con bytes no UTF-8 no se abre como texto ni da problemas.
    escribir(raiz / 'tipografias' / 'f.woff2', 'binario')
    ruta = dist / 'tipografias' / 'f.woff2'
    ruta.parent.mkdir(parents=True)
    ruta.write_bytes(b'\xff\xfe CLAVES_DEL_EXAMEN')
    assert construir_dist.comprobar() == []


# ---------------------------------------------------------------------------
# Entrada como programa
# ---------------------------------------------------------------------------

def test_como_programa_construir_y_comprobar_correcto(raiz, monkeypatch, capsys):
    with pytest.raises(SystemExit) as salida_codigo:
        ejecutar_como_principal('construir_dist', raiz,
                           ['construir_dist.py'], monkeypatch)
    assert salida_codigo.value.code == 0
    salida = capsys.readouterr().out
    assert 'dist-publico/ contiene' in salida
    assert 'Comprobado: solo hay archivos de la lista exacta de permitidos' in salida
    assert (raiz / 'dist-publico' / 'index.html').is_file()


def test_como_programa_con_problemas_sale_con_1(raiz, monkeypatch, capsys):
    def ensamblar_con_claves(solo_publico=False):
        """Sustituto que deja las claves en la página pública (debe detectarse)."""
        escribir(raiz / 'index.html', 'CLAVES_DEL_EXAMEN')
        escribir(raiz / 'examen.html', '<html>examen</html>')
        escribir(raiz / 'traducciones-ca.js', 'window.BYTE_IA_CA_DATOS = {};')

    monkeypatch.setattr(ensamblar, 'ensamblar', ensamblar_con_claves)
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('construir_dist', raiz,
                           ['construir_dist.py'], monkeypatch)
    assert salida.value.code == 1
    assert 'PROBLEMAS:' in capsys.readouterr().out


def test_comprobar_detecta_licencia_en_dist_sin_publicar(dist):
    # LIC-01/TEC-05: en borrador, LICENSE dentro de dist-publico/ es problema.
    escribir(dist / 'LICENSE', 'borrador')
    problemas = construir_dist.comprobar()
    assert any('LICENSE' in problema for problema in problemas)


# ---------------------------------------------------------------------------
# Fase B: lista exacta y escaneo (SEG-04/TEC-05)
# ---------------------------------------------------------------------------

def test_comprobar_extra_plantado_en_dist(raiz, dist):
    escribir(dist / 'contenido' / 'es' / 'inventado.json', '{}')
    problemas = construir_dist.comprobar()
    assert any('inventado.json' in p for p in problemas)


def test_comprobar_enlace_simbolico_en_dist(raiz, dist):
    (dist / 'enlace.html').symlink_to(dist / 'index.html')
    problemas = construir_dist.comprobar()
    assert any('simbólico' in p for p in problemas)


def test_escanear_correcta_fuera_de_bancos():
    assert construir_dist.escanear_contenido(
        'contenido/es/examen.json', '{"correcta": true}') != []
    assert construir_dist.escanear_contenido(
        'contenido/es/datos.json', '{"correcta": true}') == []


def test_escanear_correo_no_ejemplo():
    assert construir_dist.escanear_contenido(
        'index.html', 'escribe a alguien@example.org') != []
    assert construir_dist.escanear_contenido(
        'index.html', 'ejemplo lucia.perez@correo.com.') == []


def test_archivos_exactos_incluye_materia(raiz):
    escribir(raiz / 'contenido' / 'materias' / 'prueba' / 'manifiesto.json',
             json.dumps({'id': 'prueba', 'nombre': {'es': 'X'},
                         'claveAlmacen': 'k', 'archivoDatos': 'datos.json'}))
    escribir(raiz / 'contenido' / 'materias' / 'prueba' / 'datos.json',
             json.dumps({'misiones': [{'numero': 1,
                                        'actividad': {'tipo': 'elecciones'}}]}))
    exactos = construir_dist.archivos_exactos()
    assert 'materia-prueba.html' in exactos
    assert 'contenido/materias/prueba/datos.json' in exactos


def test_construir_enlace_simbolico_origen_aborta(raiz):
    (raiz / 'index.html').symlink_to(raiz / 'examen.html')
    with pytest.raises(SystemExit, match='simbólico'):
        construir_dist.construir()


def test_archivos_exactos_incluye_solo_imagenes_validas(raiz):
    # Las imágenes del docente entran en la lista exacta solo si son
    # archivos con extensión de imagen; el resto de imagenes/ no se publica.
    escribir(raiz / 'imagenes' / 'foto.PNG', 'binario')
    escribir(raiz / 'imagenes' / 'dibujo.svg', '<svg/>')
    escribir(raiz / 'imagenes' / 'notas.txt', 'no es imagen')
    (raiz / 'imagenes' / 'subcarpeta').mkdir()
    exactos = construir_dist.archivos_exactos()
    assert 'imagenes/foto.PNG' in exactos
    assert 'imagenes/dibujo.svg' in exactos
    assert 'imagenes/notas.txt' not in exactos
    assert not any(ruta.startswith('imagenes/subcarpeta')
                   for ruta in exactos)


def test_archivos_exactos_excluye_modulo_nombre_prohibido(raiz):
    escribir(raiz / 'modulos' / 'ai' / 'claves.json', '{}')
    escribir(raiz / 'modulos' / 'ai' / 'datos.json', '{}')
    exactos = construir_dist.archivos_exactos()
    assert 'modulos/ai/claves.json' not in exactos
    assert 'modulos/ai/datos.json' in exactos


def test_catalan_desactivado_diccionario_fuera_de_dist(raiz, dist):
    """Con CATALAN_ACTIVO=False el diccionario no se publica (caso 1)."""
    assert ensamblar.CATALAN_ACTIVO is False
    assert 'traducciones-ca.js' not in construir_dist.archivos_exactos()
    construir_dist.construir()
    assert not (raiz / 'dist-publico' / 'traducciones-ca.js').exists()
    assert (raiz / 'traducciones-ca.js').is_file()  # se conserva en el repo
    # Plantado a mano en dist-publico/ es problema, no pasa de tapadillo.
    escribir(dist / 'traducciones-ca.js', 'window.BYTE_IA_CA_DATOS = {};')
    problemas = construir_dist.comprobar()
    assert any('traducciones-ca.js' in problema for problema in problemas)


def test_catalan_activo_diccionario_vuelve_a_dist(raiz, monkeypatch):
    """Al reactivar el catalán, el diccionario vuelve a publicarse."""
    monkeypatch.setattr(ensamblar, 'CATALAN_ACTIVO', True)
    assert 'traducciones-ca.js' in construir_dist.archivos_exactos()
    construir_dist.construir()
    assert (raiz / 'dist-publico' / 'traducciones-ca.js').is_file()
    assert construir_dist.comprobar() == []
    (raiz / 'dist-publico' / 'traducciones-ca.js').unlink()
    assert 'falta traducciones-ca.js' in construir_dist.comprobar()
