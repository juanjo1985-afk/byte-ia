# -*- coding: utf-8 -*-
"""Tests de herramientas/generar_texto_plano.py (a_texto, pegadas, principal)."""
import json
import sys

import pytest

import generar_texto_plano
from ayudas import ejecutar_como_principal, escribir


# ---------------------------------------------------------------------------
# a_texto
# ---------------------------------------------------------------------------

def test_a_texto_quita_etiquetas_y_conserva_parrafos():
    html = '<h2>Título</h2><p>Primer <b>párrafo</b>.</p><p>Segundo.</p>'
    # Comportamiento actual: tras un título queda línea en blanco, pero la
    # regla «sin espacio tras puntuación» colapsa la línea en blanco tras
    # un párrafo acabado en punto a un solo salto.
    assert generar_texto_plano.a_texto(html) == 'Título\n\nPrimer párrafo.\nSegundo.'


def test_a_texto_oculta_script_style_svg_y_button():
    html = ('<p>Visible</p><script>var secreto = 1;</script>'
            '<style>.x { color: red; }</style>'
            '<svg><text>dibujo</text></svg>'
            '<button>Púlsame</button><p>Fin</p>')
    texto = generar_texto_plano.a_texto(html)
    assert 'Visible' in texto and 'Fin' in texto
    for oculto in ('secreto', 'color', 'dibujo', 'Púlsame'):
        assert oculto not in texto


def test_a_texto_oculto_anidado():
    html = '<p>A</p><script><b>oculto</b></script><p>B</p>'
    texto = generar_texto_plano.a_texto(html)
    assert 'oculto' not in texto
    assert 'A' in texto and 'B' in texto


def test_a_texto_listas_saltos_y_details():
    html = ('<ul><li>uno</li><li>dos</li></ul>'
            '<p>línea<br>otra</p>'
            '<details><summary>Quiero saber más</summary>'
            '<p>detalle</p></details>')
    texto = generar_texto_plano.a_texto(html)
    assert '- uno' in texto
    assert '- dos' in texto
    assert 'línea\notra' in texto
    assert 'Quiero saber más' in texto
    assert 'detalle' in texto


def test_a_texto_negrita_no_pega_y_puntuacion_sin_espacio():
    # Tras </strong> se deja un espacio, pero la puntuación se repega.
    assert generar_texto_plano.a_texto('<p><strong>Delegación.</strong> Decide</p>') == \
        'Delegación. Decide'
    assert generar_texto_plano.a_texto('<p><strong>hola</strong>, mundo</p>') == 'hola, mundo'


def test_a_texto_entidades_y_espacios():
    assert generar_texto_plano.a_texto('<p>pan &amp;   vino\t tinto</p>') == 'pan & vino tinto'


def test_a_texto_quita_titulo_prueba_rapida():
    html = '<p>Antes</p><h3>Prueba rápida (no da estrellas)</h3><p>Después</p>'
    texto = generar_texto_plano.a_texto(html)
    assert 'Prueba rápida' not in texto
    assert 'Antes' in texto and 'Después' in texto


def test_a_texto_vacio():
    assert generar_texto_plano.a_texto('') == ''
    assert generar_texto_plano.a_texto('<p>   </p>') == ''


def test_a_texto_cierre_oculto_suelto_no_deberia_ocultar():
    assert generar_texto_plano.a_texto('</script>Hola') == 'Hola'


# ---------------------------------------------------------------------------
# pegadas
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('texto,esperado', [
    ('hola.Mundo', ['a.Mundo']),
    ('hola. Mundo', []),
    ('¿Qué?Nada', ['é?Nada']),
    ('sin pegadas aquí', []),
    ('uno.Dos tres.Cuatro', ['o.Dos', 's.Cuatro']),
])
def test_pegadas(texto, esperado):
    """Comprueba pegadas con casos límite y el resultado esperado."""
    assert generar_texto_plano.pegadas(texto) == esperado


# ---------------------------------------------------------------------------
# explicaciones() y principal() con datos sintéticos
# ---------------------------------------------------------------------------

@pytest.fixture()
def proyecto(tmp_path, monkeypatch):
    """datos.json con 2 misiones y sus JSON en modulos/.../misiones."""
    datos = {'listaMisiones': [
        {'numero': 1, 'titulo': 'Una', 'explicacion': '<p>Hola mundo.</p>'},
        {'numero': 2, 'explicacion': '<p>Adiós.</p>'},  # sin título
    ]}
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json', json.dumps(datos))
    misiones = tmp_path / 'modulos' / 'ai-criterio' / 'datos' / 'misiones'
    escribir(misiones / 'mision-01.json', json.dumps(
        {'titulo': 'Una', 'teoria': {'textoPlano': 'Hola mundo.'}}))
    escribir(misiones / 'mision-02.json', json.dumps(
        {'teoria': {'textoPlano': 'Adiós.'}}))
    (tmp_path / 'docs').mkdir()
    monkeypatch.setattr(generar_texto_plano, 'RAIZ', tmp_path)
    monkeypatch.setattr(generar_texto_plano, 'DATOS',
                        tmp_path / 'contenido' / 'es' / 'datos.json')
    monkeypatch.setattr(generar_texto_plano, 'MISIONES', misiones)
    return tmp_path


def test_explicaciones(proyecto):
    """Comprueba explicaciones con casos límite y el resultado esperado."""
    assert generar_texto_plano.explicaciones() == {
        1: ('<p>Hola mundo.</p>', 'Una'),
        2: ('<p>Adiós.</p>', ''),
    }


def test_principal_sin_diferencias_devuelve_0(proyecto, monkeypatch, capsys):
    monkeypatch.setattr(sys, 'argv', ['generar_texto_plano.py'])
    assert generar_texto_plano.principal() == 0
    assert 'Misiones: 2 · JSON distintos del HTML: 0' in capsys.readouterr().out


def test_principal_con_diferencias_sin_escribir_devuelve_1_y_no_toca(
        proyecto, monkeypatch):
    ruta = proyecto / 'modulos' / 'ai-criterio' / 'datos' / 'misiones' \
        / 'mision-01.json'
    datos = json.loads(ruta.read_text(encoding='utf-8'))
    datos['teoria']['textoPlano'] = 'Texto viejo.Pegado'
    ruta.write_text(json.dumps(datos), encoding='utf-8')
    monkeypatch.setattr(sys, 'argv', ['generar_texto_plano.py'])
    assert generar_texto_plano.principal() == 1
    # Sin --escribir el JSON queda como estaba.
    assert json.loads(ruta.read_text(encoding='utf-8'))['teoria'][
        'textoPlano'] == 'Texto viejo.Pegado'


def test_principal_escribir_actualiza_json_y_revision(proyecto, monkeypatch):
    ruta = proyecto / 'modulos' / 'ai-criterio' / 'datos' / 'misiones' \
        / 'mision-01.json'
    datos = json.loads(ruta.read_text(encoding='utf-8'))
    datos['teoria']['textoPlano'] = 'Viejo'
    ruta.write_text(json.dumps(datos), encoding='utf-8')
    monkeypatch.setattr(sys, 'argv',
                        ['generar_texto_plano.py', '--escribir'])
    assert generar_texto_plano.principal() == 0
    nuevo = json.loads(ruta.read_text(encoding='utf-8'))
    assert nuevo['teoria']['textoPlano'] == 'Hola mundo.'
    assert nuevo['teoria']['nota'] == generar_texto_plano.NOTA
    revision = (proyecto / 'docs' / 'REVISION_42_MISIONES.md').read_text(
        encoding='utf-8')
    assert '| 01 | Una |' in revision
    assert '| 02 |  |' in revision  # misión sin título


def test_principal_escribir_sin_diferencias_no_reescribe_json(
        proyecto, monkeypatch):
    ruta = proyecto / 'modulos' / 'ai-criterio' / 'datos' / 'misiones' \
        / 'mision-01.json'
    antes = ruta.read_text(encoding='utf-8')
    monkeypatch.setattr(sys, 'argv',
                        ['generar_texto_plano.py', '--escribir'])
    assert generar_texto_plano.principal() == 0
    assert ruta.read_text(encoding='utf-8') == antes
    assert (proyecto / 'docs' / 'REVISION_42_MISIONES.md').is_file()


def test_como_programa_main(tmp_path, monkeypatch):
    # Como __main__, las rutas salen de __file__: se monta la estructura.
    datos = {'listaMisiones': [
        {'numero': 1, 'titulo': 'Una', 'explicacion': '<p>Hola.</p>'}]}
    escribir(tmp_path / 'contenido' / 'es' / 'datos.json', json.dumps(datos))
    escribir(tmp_path / 'modulos' / 'ai-criterio' / 'datos' / 'misiones'
             / 'mision-01.json',
             json.dumps({'teoria': {'textoPlano': 'Hola.'}}))
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('generar_texto_plano', tmp_path,
                           ['generar_texto_plano.py'], monkeypatch)
    assert salida.value.code == 0
