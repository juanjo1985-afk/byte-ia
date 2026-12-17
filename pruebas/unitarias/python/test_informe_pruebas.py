# -*- coding: utf-8 -*-
"""Tests de herramientas/informe_pruebas.py (informe HTML de pruebas).

Cubren todos los formatos de entrada (JUnit pytest/Vitest, cobertura
coverage.py XML/JSON, Vitest summary/final, resumen QA), las entradas
ausentes o ilegibles (suite «no ejecutado», sin inventar cifras) y la
generación del HTML autocontenido y del resumen Markdown.
"""
import json

import pytest

import informe_pruebas as ip
from ayudas import ejecutar_como_principal, escribir


JUNIT_CON_FALLOS = """<?xml version="1.0" encoding="utf-8"?>
<testsuites><testsuite name="pytest" tests="5" failures="1" errors="1"
    skipped="1" time="2.5">
  <testcase classname="test_a" name="test_bien"/>
  <testcase classname="test_a" name="test_mal">
    <failure message="assert 1 == 2">detalle &lt;del&gt; fallo</failure>
  </testcase>
  <testcase name="test_error"><error/></testcase>
  <testcase classname="test_a" name="test_omitido"><skipped/></testcase>
</testsuite>
<testsuite name="otra" tests="1" failures="0" errors="0" skipped="0">
  <testcase classname="test_b" name="test_bien"/>
</testsuite></testsuites>
"""


# ---------------------------------------------------------------------------
# Ayudas pequeñas
# ---------------------------------------------------------------------------

def test_escapar_y_porcentaje():
    assert ip.escapar('<a & "b">') == '&lt;a &amp; &quot;b&quot;&gt;'
    assert ip.porcentaje_texto(None) == '—'
    assert ip.porcentaje_texto(98.54) == '98,5 %'
    assert ip.porcentaje_texto(100.0) == '100,0 %'


def test_entero_y_decimal():
    assert ip.entero('3') == 3
    assert ip.entero('2.0') == 2
    assert ip.entero(None) == 0
    assert ip.entero('nada', defecto=7) == 7
    assert ip.decimal('1.5') == 1.5
    assert ip.decimal('Unknown') is None
    assert ip.decimal(None) is None


def test_suite_vacia_y_estado_segun():
    suite = ip.suite_vacia('X')
    assert suite['estado'] == 'no_ejecutado' and suite['nota'] == ''
    assert ip.suite_vacia('X', 'motivo')['nota'] == 'motivo'
    assert ip.estado_segun(3, 1) == 'fallo'
    assert ip.estado_segun(3, 0) == 'ok'
    assert ip.estado_segun(0, 0) == 'no_ejecutado'


def test_metrica():
    """Comprueba metrica con casos límite y el resultado esperado."""
    assert ip.metrica('Líneas', 3, 4)['porcentaje'] == 75.0
    assert ip.metrica('Líneas', 0, 0)['porcentaje'] is None


# ---------------------------------------------------------------------------
# JUnit
# ---------------------------------------------------------------------------

def test_leer_junit_ausente_e_ilegible(tmp_path):
    suite = ip.leer_junit('Python', tmp_path / 'no-esta.xml')
    assert suite['estado'] == 'no_ejecutado'
    assert 'no se encontró' in suite['nota']
    ruta = escribir(tmp_path / 'mal.xml', 'esto no es xml')
    suite = ip.leer_junit('Python', ruta)
    assert suite['estado'] == 'no_ejecutado'
    assert 'XML no válido' in suite['nota']
    ruta = escribir(tmp_path / 'vacio.xml', '<testsuites/>')
    suite = ip.leer_junit('Python', ruta)
    assert suite['estado'] == 'no_ejecutado'
    assert 'ninguna suite' in suite['nota']


def test_leer_junit_con_fallos(tmp_path):
    ruta = escribir(tmp_path / 'junit.xml', JUNIT_CON_FALLOS)
    suite = ip.leer_junit('Unitarios Python', ruta)
    assert suite['estado'] == 'fallo'
    assert (suite['pasados'], suite['fallados'], suite['omitidos']) == (3, 2, 1)
    assert suite['duracion'] == 2.5
    assert suite['fallos'][0] == {
        'nombre': 'test_a · test_mal', 'mensaje': 'assert 1 == 2',
        'detalle': 'detalle <del> fallo'}
    # Sin classname, sin mensaje y sin texto: no se inventa nada.
    assert suite['fallos'][1] == {'nombre': 'test_error', 'mensaje': '',
                                  'detalle': ''}


def test_leer_junit_raiz_simple_y_sin_pruebas(tmp_path):
    ruta = escribir(tmp_path / 'junit.xml',
                    '<testsuite tests="2" failures="0" errors="0" '
                    'skipped="0" time="mal"><testcase name="a"/>'
                    '<testcase/></testsuite>')
    suite = ip.leer_junit('JS', ruta)
    assert suite['estado'] == 'ok' and suite['pasados'] == 2
    assert suite['duracion'] == 0.0
    ruta = escribir(tmp_path / 'cero.xml', '<testsuite tests="0"/>')
    suite = ip.leer_junit('JS', ruta)
    assert suite['estado'] == 'no_ejecutado'
    assert 'ninguna prueba' in suite['nota']


# ---------------------------------------------------------------------------
# Cobertura: coverage.py XML/JSON y Vitest summary/final
# ---------------------------------------------------------------------------

COBERTURA_XML = """<?xml version="1.0"?>
<coverage lines-valid="10" lines-covered="9" branches-valid="4"
    branches-covered="3" line-rate="0.9" branch-rate="0.75">
  <packages><package><classes>
    <class filename="herramientas/a.py" line-rate="1" branch-rate="1"/>
    <class filename="herramientas/b.py" line-rate="0.5"/>
    <class filename="herramientas/c.py"/>
  </classes></package></packages>
</coverage>
"""


def test_cobertura_xml(tmp_path):
    """Comprueba cobertura xml con casos límite y el resultado esperado."""
    ruta = escribir(tmp_path / 'cobertura.xml', COBERTURA_XML)
    cobertura = ip.leer_cobertura(ruta)
    assert [m['porcentaje'] for m in cobertura['metricas']] == [90.0, 75.0]
    assert cobertura['archivos'][0]['porcentaje'] == 100.0
    assert cobertura['archivos'][0]['detalle'] == 'ramas 100,0 %'
    assert cobertura['archivos'][1]['detalle'] == 'ramas —'
    assert cobertura['archivos'][2]['porcentaje'] is None
    ruta = escribir(tmp_path / 'mal.xml', 'no xml')
    assert ip.leer_cobertura(ruta) is None


def test_cobertura_python_json(tmp_path):
    datos = {
        'totals': {'covered_lines': 9, 'num_statements': 10,
                   'covered_branches': 4, 'num_branches': 4},
        'files': {
            'herramientas/a.py': {'summary': {
                'percent_covered': 100.0, 'covered_lines': 5,
                'num_statements': 5, 'covered_branches': 2,
                'num_branches': 2}},
            'herramientas/b.py': {},
        },
    }
    ruta = escribir(tmp_path / 'cobertura.json', json.dumps(datos))
    cobertura = ip.leer_cobertura(ruta)
    assert [m['porcentaje'] for m in cobertura['metricas']] == [90.0, 100.0]
    assert cobertura['archivos'][0]['detalle'] == 'líneas 5/5 · ramas 2/2'
    assert cobertura['archivos'][1]['porcentaje'] is None
    # Sin totals ni files: métricas a cero, sin archivos.
    cobertura = ip.cobertura_python_json({})
    assert cobertura['archivos'] == []
    assert cobertura['metricas'][0]['porcentaje'] is None


def test_nombre_visible_recorta_rutas_absolutas():
    assert ip.nombre_visible('/home/runner/repo/fuente/js/a.js') == \
        'fuente/js/a.js'
    assert ip.nombre_visible('fuente/js/a.js') == 'fuente/js/a.js'
    assert ip.nombre_visible('herramientas/a.py') == 'herramientas/a.py'


def test_cobertura_js_resumen(tmp_path):
    datos = {
        'total': {
            'lines': {'total': 10, 'covered': 10, 'pct': 100},
            'statements': {'total': 12, 'covered': 11, 'pct': 91.66},
            'functions': {'total': 3, 'covered': 3, 'pct': 100},
            'branches': {'total': 4, 'covered': 2, 'pct': 50},
        },
        'fuente/js/a.js': {
            'lines': {'total': 6, 'covered': 6, 'pct': 100},
            'branches': {'total': 2, 'covered': 1, 'pct': 50}},
        'fuente/js/b.js': {'lines': {'total': 0, 'covered': 0,
                                     'pct': 'Unknown'}},
    }
    ruta = escribir(tmp_path / 'coverage-summary.json', json.dumps(datos))
    cobertura = ip.leer_cobertura(ruta)
    assert [m['nombre'] for m in cobertura['metricas']] == [
        'Líneas', 'Sentencias', 'Funciones', 'Ramas']
    assert cobertura['metricas'][3]['porcentaje'] == 50.0
    assert [a['nombre'] for a in cobertura['archivos']] == [
        'fuente/js/a.js', 'fuente/js/b.js']
    assert cobertura['archivos'][1]['porcentaje'] is None
    assert ip.cobertura_js_resumen({})['archivos'] == []


def test_cobertura_js_final_y_contar_mapa(tmp_path):
    assert ip.contar_mapa_js(None) == (0, 0)
    assert ip.contar_mapa_js({'0': 1, '1': 0}) == (1, 2)
    assert ip.contar_mapa_js({'0': [1, 0, 2]}) == (2, 3)
    datos = {
        'fuente/js/a.js': {'s': {'0': 1, '1': 0}, 'f': {'0': 1},
                           'b': {'0': [1, 0]}},
        'fuente/js/b.js': {},
    }
    ruta = escribir(tmp_path / 'coverage-final.json', json.dumps(datos))
    cobertura = ip.leer_cobertura(ruta)
    assert [m['porcentaje'] for m in cobertura['metricas']] == [50.0, 100.0, 50.0]
    assert cobertura['archivos'][0]['porcentaje'] == 50.0
    assert 'sentencias 1/2' in cobertura['archivos'][0]['detalle']
    assert cobertura['archivos'][1]['porcentaje'] is None


def test_leer_cobertura_ausente_e_incomprensible(tmp_path):
    assert ip.leer_cobertura(tmp_path / 'no.json') is None
    ruta = escribir(tmp_path / 'mal.json', 'no json')
    assert ip.leer_cobertura(ruta) is None
    ruta = escribir(tmp_path / 'lista.json', '[1, 2]')
    assert ip.leer_cobertura(ruta) is None
    ruta = escribir(tmp_path / 'vacio.json', '{}')
    assert ip.leer_cobertura(ruta) is None


# ---------------------------------------------------------------------------
# Resumen QA
# ---------------------------------------------------------------------------

def test_leer_resumen_qa_ausente_e_ilegible(tmp_path):
    assert ip.leer_resumen_qa(None) == []
    suites = ip.leer_resumen_qa(tmp_path / 'no.json')
    assert suites[0]['estado'] == 'no_ejecutado'
    assert 'no se encontró' in suites[0]['nota']
    ruta = escribir(tmp_path / 'mal.json', 'no json')
    suites = ip.leer_resumen_qa(ruta)
    assert 'JSON no válido' in suites[0]['nota']
    ruta = escribir(tmp_path / 'numero.json', '42')
    assert ip.leer_resumen_qa(ruta) == []


def test_leer_resumen_qa_formatos(tmp_path):
    datos = {'suites': [
        {'nombre': 'Navegador 42 misiones', 'pasados': 1, 'fallados': 0,
         'detalle': 'todo bien'},
        {'nombre': 'Matriz 336', 'pasados': 0, 'fallados': 1,
         'detalle': ['línea uno', 'línea dos']},
        {'nombre': 'Sin detalle', 'pasados': 0, 'fallados': 2},
        {'pasados': 0, 'fallados': 0, 'omitidos': 1},
        None,
    ]}
    ruta = escribir(tmp_path / 'qa.json', json.dumps(datos))
    suites = ip.leer_resumen_qa(ruta)
    assert [s['estado'] for s in suites] == [
        'ok', 'fallo', 'fallo', 'no_ejecutado', 'no_ejecutado']
    assert suites[1]['detalle'] == 'línea uno\nlínea dos'
    assert suites[1]['fallos'][0]['mensaje'] == 'línea uno\nlínea dos'
    assert suites[2]['fallos'] == []
    assert suites[3]['nombre'] == 'Suite QA'
    # También la lista sin envolver.
    ruta = escribir(tmp_path / 'qa2.json',
                    json.dumps([{'nombre': 'X', 'pasados': 2}]))
    assert ip.leer_resumen_qa(ruta)[0]['pasados'] == 2
    ruta = escribir(tmp_path / 'qa3.json', json.dumps({'otra': 1}))
    assert ip.leer_resumen_qa(ruta) == []


# ---------------------------------------------------------------------------
# Adjuntar cobertura y totales
# ---------------------------------------------------------------------------

def test_adjuntar_cobertura(tmp_path):
    """Comprueba adjuntar cobertura con casos límite y el resultado esperado."""
    ruta = escribir(tmp_path / 'cobertura.xml', COBERTURA_XML)
    suites = [ip.suite_vacia('Python', 'nota previa')]
    destino = ip.adjuntar_cobertura(suites, 'Python', ruta)
    assert destino is suites[0] and destino['cobertura'] is not None
    # Cobertura ausente sobre suite con nota: se añade, no se pisa.
    ip.adjuntar_cobertura(suites, 'Python', tmp_path / 'no.xml')
    assert 'nota previa' in suites[0]['nota']
    assert 'Cobertura no disponible' in suites[0]['nota']
    # Suite nueva solo con cobertura, y suite nueva sin cobertura.
    destino = ip.adjuntar_cobertura(suites, 'JS', ruta)
    assert destino['estado'] == 'no_ejecutado'
    assert destino['cobertura'] is not None
    destino = ip.adjuntar_cobertura(suites, 'Otra', tmp_path / 'no.json')
    assert destino['cobertura'] is None
    assert destino['nota'].startswith('Cobertura no disponible')
    assert [s['nombre'] for s in suites] == ['Python', 'JS', 'Otra']


def test_totales():
    """Comprueba totales con casos límite y el resultado esperado."""
    suites = [dict(ip.suite_vacia('A'), estado='ok', pasados=3, omitidos=1),
              dict(ip.suite_vacia('B'), estado='fallo', pasados=1, fallados=2),
              ip.suite_vacia('C')]
    assert ip.totales(suites) == {'pasados': 4, 'fallados': 2, 'omitidos': 1,
                                  'ok': 1, 'fallo': 1, 'no_ejecutado': 1}
    assert ip.totales([])['pasados'] == 0


# ---------------------------------------------------------------------------
# HTML y Markdown
# ---------------------------------------------------------------------------

def suite_completa():
    """Suite con cobertura, detalle, nota y fallos de todo tipo."""
    suite = ip.suite_vacia('Unitarios <Python>')
    suite.update(estado='fallo', pasados=3, fallados=2, omitidos=1,
                 duracion=2.54, detalle='detalle qa', nota='una nota')
    suite['cobertura'] = {
        'metricas': [ip.metrica('Líneas', 9, 10)],
        'archivos': [{'nombre': 'a.py', 'porcentaje': 90.0,
                      'detalle': 'ramas 75,0 %'}]}
    suite['fallos'] = [
        {'nombre': 'test_mal', 'mensaje': 'assert', 'detalle': 'traza'},
        {'nombre': 'test_sin', 'mensaje': '', 'detalle': ''}]
    return suite


def test_generar_html_completo_y_autocontenido():
    html = ip.generar_html([suite_completa(), ip.suite_vacia('JS', 'falta')],
                           'Informe <pruebas>', '2026-12-16 20:00')
    assert html.startswith('<!DOCTYPE html>')
    assert 'lang="es"' in html and '2026-12-16 20:00' in html
    assert 'Unitarios &lt;Python&gt;' in html
    assert 'Con fallos' in html and 'No ejecutado' in html
    assert '90,0 %' in html and 'a.py' in html
    assert 'Detalle de fallos (2)' in html and '<pre>traza</pre>' in html
    assert 'detalle qa' in html and 'una nota' in html and 'falta' in html
    assert '2,5 s' in html
    # Autocontenido: sin recursos externos ni JavaScript.
    for externo in ('http://', 'https://', '<script', '<link', 'src='):
        assert externo not in html


def test_generar_html_sin_suites_ni_cobertura():
    html = ip.generar_html([], 'Informe', 'hoy')
    assert 'Sin datos' in html and '0 / 0' in html
    suite = dict(ip.suite_vacia('X'), estado='ok', pasados=1)
    suite['cobertura'] = {'metricas': [ip.metrica('Líneas', 1, 1)],
                          'archivos': []}
    html = ip.generar_html([suite], 'Informe', 'hoy')
    assert 'Correcto' in html and '100,0 %' in html and '—' in html


def test_generar_resumen_markdown():
    sin_metricas = dict(ip.suite_vacia('Sin métricas'),
                        cobertura={'metricas': [], 'archivos': []})
    texto = ip.generar_resumen_markdown(
        [suite_completa(), ip.suite_vacia('JS'), sin_metricas], 'Informe')
    assert '## Informe' in texto
    assert '| Unitarios <Python> | Tests unitarios | Con fallos | 3 | 2 | 1 | 90,0 % |' in texto
    assert '| JS | Guardas estáticas y de publicación | No ejecutado | 0 | 0 | 0 | — |' in texto
    assert '| Sin métricas | Guardas estáticas y de publicación | No ejecutado | 0 | 0 | 0 | — |' in texto
    assert 'artefacto descargable' in texto


def test_separar_nombre_ruta():
    assert ip.separar_nombre_ruta('Unitarios Python=a/b.xml') == (
        'Unitarios Python', 'a/b.xml')
    assert ip.separar_nombre_ruta('a/b/junit-js.xml') == (
        'junit-js', 'a/b/junit-js.xml')


# ---------------------------------------------------------------------------
# Programa completo
# ---------------------------------------------------------------------------

def test_principal_completo(tmp_path, capsys):
    """Comprueba principal completo con casos límite y el resultado esperado."""
    junit = escribir(tmp_path / 'junit.xml', JUNIT_CON_FALLOS)
    cobertura = escribir(tmp_path / 'cobertura.xml', COBERTURA_XML)
    qa = escribir(tmp_path / 'qa.json', json.dumps({'suites': [
        {'nombre': 'Navegador', 'pasados': 1, 'fallados': 0}]}))
    salida = tmp_path / 'salida' / 'informe.html'
    resumen = escribir(tmp_path / 'resumen.md', 'antes\n')
    codigo = ip.principal([
        '--salida', str(salida),
        '--junit', 'Unitarios Python=' + str(junit),
        '--junit', 'Unitarios JavaScript=' + str(tmp_path / 'falta.xml'),
        '--cobertura', 'Unitarios Python=' + str(cobertura),
        '--resumen-qa', str(qa),
        '--resumen-markdown', str(resumen),
        '--titulo', 'Informe de pruebas',
        '--fecha', '2026-12-16 20:00',
    ])
    assert codigo == 0
    html = salida.read_text(encoding='utf-8')
    assert 'Unitarios Python' in html and 'Navegador' in html
    assert 'No ejecutado' in html  # la suite JS sin JUnit
    texto_resumen = resumen.read_text(encoding='utf-8')
    assert texto_resumen.startswith('antes\n')  # se añade, no se pisa
    assert '| Navegador | Comprobaciones en navegador (E2E) | Correcto | 1 | 0 | 0 | — |' in texto_resumen
    assert 'Informe de pruebas escrito en' in capsys.readouterr().out


def test_principal_sin_entradas_y_fecha_automatica(tmp_path):
    salida = tmp_path / 'informe.html'
    assert ip.principal(['--salida', str(salida)]) == 0
    assert 'Sin datos' in salida.read_text(encoding='utf-8')


def test_como_programa_principal(tmp_path, monkeypatch):
    salida = tmp_path / 'informe.html'
    with pytest.raises(SystemExit) as salida_sistema:
        ejecutar_como_principal(
            'informe_pruebas', tmp_path,
            ['informe_pruebas.py', '--salida', str(salida),
             '--fecha', '2026-12-16'], monkeypatch)
    assert salida_sistema.value.code == 0
    assert salida.is_file()


# ---------------------------------------------------------------------------
# Fase B: tipos de suite sin total mezclado (QA-05)
# ---------------------------------------------------------------------------

def test_tipo_de_suite_y_totales_por_tipo():
    assert ip.tipo_de_suite('Unitarios Python') == 'unitarios'
    assert ip.tipo_de_suite('Navegador 42 misiones') == 'navegador'
    assert ip.tipo_de_suite('Matriz 336') == 'navegador'
    assert ip.tipo_de_suite('Elementos auditados') == 'elementos'
    assert ip.tipo_de_suite('CSP') == 'guardas'
    assert ip.tipo_de_suite('X', 'unitarios') == 'unitarios'
    suites = [dict(ip.suite_vacia('Unitarios Python'), pasados=3),
              dict(ip.suite_vacia('CSP'), pasados=1)]
    por_tipo = ip.totales_por_tipo(suites)
    assert por_tipo['unitarios']['pasados'] == 3
    assert por_tipo['guardas']['pasados'] == 1


def test_sin_duplicadas_quita_agregadora():
    suites = [ip.suite_vacia('Unitarios Python'),
              ip.suite_vacia('Unitarios Python'),
              ip.suite_vacia('CSP')]
    assert [s['nombre'] for s in ip.sin_duplicadas(suites)] == [
        'Unitarios Python', 'CSP']
