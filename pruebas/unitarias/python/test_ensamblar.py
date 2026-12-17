# -*- coding: utf-8 -*-
"""Tests de herramientas/ensamblar.py con un proyecto sintético en tmp_path."""
import json

import pytest

import ensamblar
from ayudas import ejecutar_como_principal, escribir


@pytest.fixture()
def proyecto(tmp_path, monkeypatch):
    """Raíz sintética con fuente/, contenido/ y constantes redirigidas."""
    fuente = tmp_path / 'fuente'
    contenido = tmp_path / 'contenido'
    (fuente / 'html').mkdir(parents=True)
    (fuente / 'js').mkdir()
    (contenido / 'es').mkdir(parents=True)
    (contenido / 'ca').mkdir(parents=True)
    (contenido / 'ca' / 'traducciones.json').write_text('{"Hola": "Hola"}', encoding='utf-8')
    monkeypatch.setattr(ensamblar, 'RAIZ', tmp_path)
    monkeypatch.setattr(ensamblar, 'CARPETA_FUENTE', fuente)
    monkeypatch.setattr(ensamblar, 'CARPETA_DOCENTE', tmp_path / 'docente')
    monkeypatch.setattr(ensamblar, 'ARCHIVO_CLAVES',
                        tmp_path / 'docente' / 'claves' / 'examen_claves.js')
    monkeypatch.setattr(ensamblar, 'CARPETA_CONTENIDO', contenido)
    monkeypatch.setattr(ensamblar, 'CARPETA_POR_EXTENSION', {
        '.css': fuente, '.html': fuente / 'html', '.js': fuente / 'js'})
    return tmp_path


# ---------------------------------------------------------------------------
# bloque_contenido
# ---------------------------------------------------------------------------

def test_bloque_contenido_incrusta_json_y_escapa_menor_que(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'datos.json',
             json.dumps({'texto': '</script><b>hola</b>', 'n': 1}))
    bloque = ensamblar.bloque_contenido('es/datos')
    assert bloque.startswith(
        '<script type="application/json" data-contenido="es/datos">')
    assert bloque.endswith('</script>')
    # Ningún '<' del contenido puede cerrar el bloque: va como \u003c.
    interior = bloque.split('>', 1)[1].rsplit('</script>', 1)[0]
    assert '<' not in interior
    assert '\\u003c/script>' in interior
    # Y el JSON incrustado sigue siendo el mismo dato al parsearlo.
    assert json.loads(interior) == {'texto': '</script><b>hola</b>', 'n': 1}


def test_bloque_contenido_inexistente_aborta(proyecto):
    with pytest.raises(SystemExit, match='Falta el contenido'):
        ensamblar.bloque_contenido('es/no-existe')


def test_bloque_contenido_json_invalido_falla(proyecto):
    escribir(proyecto / 'contenido' / 'roto.json', '{no es json')
    with pytest.raises(json.JSONDecodeError):
        ensamblar.bloque_contenido('roto')


# ---------------------------------------------------------------------------
# texto_interfaz
# ---------------------------------------------------------------------------

def test_texto_interfaz_escapa_html_y_comillas(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'textos.json',
             json.dumps({'saludo': 'a<b> & "c"'}))
    assert ensamblar.texto_interfaz('saludo') == 'a&lt;b&gt; &amp; &quot;c&quot;'


def test_texto_interfaz_clave_ausente_aborta(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'textos.json', '{"otra": "x"}')
    with pytest.raises(SystemExit, match='Falta el texto'):
        ensamblar.texto_interfaz('saludo')


# ---------------------------------------------------------------------------
# leer_bloque
# ---------------------------------------------------------------------------

def test_leer_bloque_claves_prohibidas_en_publico(proyecto):
    # Aunque el archivo de claves exista, una página pública no puede leerlo.
    escribir(proyecto / 'docente' / 'claves' / 'examen_claves.js',
             'const CLAVES_DEL_EXAMEN = {};')
    with pytest.raises(SystemExit, match='página pública pide'):
        ensamblar.leer_bloque('examen_claves.js', docente=False)


def test_leer_bloque_claves_docente_sin_archivo_aborta(proyecto):
    with pytest.raises(SystemExit, match='Falta .*examen_claves'):
        ensamblar.leer_bloque('examen_claves.js', docente=True)


def test_leer_bloque_claves_docente_con_archivo(proyecto):
    escribir(proyecto / 'docente' / 'claves' / 'examen_claves.js', 'CLAVES;')
    assert ensamblar.leer_bloque('examen_claves.js', docente=True) == 'CLAVES;'


def test_leer_bloque_prefijos_contenido_y_texto(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'datos.json', '{"a": 1}')
    escribir(proyecto / 'contenido' / 'es' / 'textos.json', '{"t": "<x>"}')
    assert '"a":1' in ensamblar.leer_bloque('contenido:es/datos')
    assert ensamblar.leer_bloque('texto:t') == '&lt;x&gt;'


def test_leer_bloque_css_y_js_desde_su_carpeta(proyecto):
    escribir(proyecto / 'fuente' / 'estilos.css', 'body { color: red; }')
    escribir(proyecto / 'fuente' / 'js' / 'app.js', 'console.log(1);')
    assert ensamblar.leer_bloque('estilos.css') == 'body { color: red; }'
    assert ensamblar.leer_bloque('app.js') == 'console.log(1);'


def test_leer_bloque_html_sustituye_marcadores_de_texto(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'textos.json',
             json.dumps({'titulo': 'Hola <b>'}))
    escribir(proyecto / 'fuente' / 'html' / 'cabecera.html',
             '<h1>{{texto:titulo}}</h1>')
    assert ensamblar.leer_bloque('cabecera.html') == '<h1>Hola &lt;b&gt;</h1>'


def test_leer_bloque_inexistente_aborta(proyecto):
    with pytest.raises(SystemExit, match='Falta el bloque'):
        ensamblar.leer_bloque('no-existe.js')


def test_leer_bloque_extension_desconocida_aborta_con_mensaje(proyecto):
    with pytest.raises(SystemExit, match='extensión no admitida'):
        ensamblar.leer_bloque('raro.xyz')


@pytest.mark.parametrize('nombre', [
    '../../docente/claves/examen_claves.js',  # las claves por traversal (TEC-02)
    '../plantilla.html',
    'contenido:../es/datos',
    'contenido:../../docente/claves/examen_claves',
    '/etc/passwd.js',
])
def test_leer_bloque_no_puede_salir_de_su_carpeta(proyecto, nombre):
    escribir(proyecto / 'docente' / 'claves' / 'examen_claves.js',
             'const CLAVES_DEL_EXAMEN = {};')
    with pytest.raises(SystemExit):
        ensamblar.leer_bloque(nombre)


def test_plantilla_correccion_real_existe_sin_claves():
    # TEC-01: la plantilla docente viaja en el repo y no lleva claves dentro.
    plantilla = (ensamblar.RAIZ / 'fuente' / 'plantilla_correccion.html')
    texto = plantilla.read_text(encoding='utf-8')
    assert '{{examen_claves.js}}' in texto
    assert 'CLAVES_DEL_EXAMEN' not in texto


# ---------------------------------------------------------------------------
# ensamblar_pagina
# ---------------------------------------------------------------------------

def _plantilla(proyecto, cuerpo, nombre='plantilla.html'):
    """Escribe una plantilla en fuente/ del proyecto sintético."""
    escribir(proyecto / 'fuente' / nombre, cuerpo)


def test_ensamblar_pagina_correcta_escribe_salida(proyecto, capsys):
    escribir(proyecto / 'fuente' / 'js' / 'app.js', "'use strict';\napp();")
    _plantilla(proyecto, '<html><script>{{app.js}}</script></html>')
    ensamblar.ensamblar_pagina('plantilla.html', 'index.html')
    salida = (proyecto / 'index.html').read_text(encoding='utf-8')
    assert "'use strict';" in salida and 'app();' in salida
    assert 'Ensamblado' in capsys.readouterr().out


def test_ensamblar_pagina_crea_carpetas_de_salida(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js', "'use strict';")
    _plantilla(proyecto, '{{app.js}}')
    ensamblar.ensamblar_pagina('plantilla.html', 'sub/carpeta/pagina.html')
    assert (proyecto / 'sub' / 'carpeta' / 'pagina.html').is_file()


def test_ensamblar_pagina_publica_rechaza_claves_del_examen(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js',
             "'use strict'; const CLAVES_DEL_EXAMEN = {};")
    _plantilla(proyecto, '{{app.js}}')
    with pytest.raises(SystemExit, match='contiene las claves del examen'):
        ensamblar.ensamblar_pagina('plantilla.html', 'index.html')
    assert not (proyecto / 'index.html').exists()


def test_ensamblar_pagina_docente_permite_claves(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js',
             "'use strict'; const CLAVES_DEL_EXAMEN = {};")
    _plantilla(proyecto, '{{app.js}}')
    ensamblar.ensamblar_pagina('plantilla.html', 'docente/corregir.html',
                               docente=True)
    assert 'CLAVES_DEL_EXAMEN' in (
        proyecto / 'docente' / 'corregir.html').read_text(encoding='utf-8')


def test_ensamblar_pagina_rechaza_use_strict_duplicado(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js',
             "'use strict';\n'use strict';")
    _plantilla(proyecto, '{{app.js}}')
    with pytest.raises(SystemExit, match="'use strict' aparece 2 veces"):
        ensamblar.ensamblar_pagina('plantilla.html', 'index.html')


def test_ensamblar_pagina_rechaza_use_strict_ausente(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js', 'app();')
    _plantilla(proyecto, '{{app.js}}')
    with pytest.raises(SystemExit, match="'use strict' aparece 0 veces"):
        ensamblar.ensamblar_pagina('plantilla.html', 'index.html')


def test_ensamblar_pagina_marcador_residual_en_bloque_aborta(proyecto):
    # TEC-04: un marcador {{...}} que quede en la salida (también dentro de
    # un bloque) aborta en vez de publicarse a medias.
    escribir(proyecto / 'fuente' / 'js' / 'app.js',
             "'use strict'; const s = '{{texto:titulo}}';")
    _plantilla(proyecto, '{{app.js}}')
    with pytest.raises(SystemExit, match='marcador sin sustituir'):
        ensamblar.ensamblar_pagina('plantilla.html', 'index.html')


# ---------------------------------------------------------------------------
# ensamblar() y entrada como programa
# ---------------------------------------------------------------------------

def _paginas_sinteticas(proyecto, monkeypatch):
    """Tres plantillas mínimas (pública, examen y docente) y constantes redirigidas."""
    escribir(proyecto / 'fuente' / 'js' / 'app.js', "'use strict';")
    _plantilla(proyecto, 'PUB {{app.js}}', 'plantilla.html')
    _plantilla(proyecto, 'EXA {{app.js}}', 'plantilla_examen.html')
    _plantilla(proyecto, 'DOC {{app.js}}', 'plantilla_correccion.html')
    monkeypatch.setattr(ensamblar, 'PAGINAS_PUBLICAS',
                        [('plantilla.html', 'index.html'),
                         ('plantilla_examen.html', 'examen.html')])
    monkeypatch.setattr(ensamblar, 'PAGINA_DOCENTE',
                        ('plantilla_correccion.html', 'docente/corregir.html'))


def test_ensamblar_solo_publico_no_genera_docente(proyecto, monkeypatch):
    _paginas_sinteticas(proyecto, monkeypatch)
    escribir(proyecto / 'docente' / 'claves' / 'examen_claves.js', 'CLAVES;')
    ensamblar.ensamblar(solo_publico=True)
    assert (proyecto / 'index.html').is_file()
    assert (proyecto / 'examen.html').is_file()
    assert not (proyecto / 'docente' / 'corregir.html').exists()


def test_ensamblar_completo_con_claves_genera_docente(proyecto, monkeypatch):
    _paginas_sinteticas(proyecto, monkeypatch)
    escribir(proyecto / 'docente' / 'claves' / 'examen_claves.js', 'CLAVES;')
    ensamblar.ensamblar()
    assert (proyecto / 'docente' / 'corregir.html').is_file()


def test_ensamblar_sin_claves_avisa_y_no_genera_docente(
        proyecto, monkeypatch, capsys):
    _paginas_sinteticas(proyecto, monkeypatch)
    ensamblar.ensamblar()
    assert not (proyecto / 'docente' / 'corregir.html').exists()
    assert 'no se genera docente/corregir.html' in capsys.readouterr().out


def test_ensamblar_avisa_si_hay_corregir_en_raiz(proyecto, monkeypatch, capsys):
    _paginas_sinteticas(proyecto, monkeypatch)
    escribir(proyecto / 'corregir.html', 'viejo')
    ensamblar.ensamblar(solo_publico=True)
    assert 'ATENCIÓN: hay un corregir.html en la raíz' in capsys.readouterr().out


def _proyecto_como_programa(tmp_path):
    """Estructura mínima para ejecutar ensamblar.py como __main__."""
    escribir(tmp_path / 'fuente' / 'js' / 'app.js', "'use strict';")
    escribir(tmp_path / 'fuente' / 'plantilla.html', 'PUB {{app.js}}')
    escribir(tmp_path / 'fuente' / 'plantilla_examen.html', 'EXA {{app.js}}')
    escribir(tmp_path / 'fuente' / 'plantilla_correccion.html',
             'DOC {{app.js}} {{examen_claves.js}}')
    escribir(tmp_path / 'contenido' / 'ca' / 'traducciones.json', '{}')
    return tmp_path


def test_como_programa_publico(tmp_path, monkeypatch):
    _proyecto_como_programa(tmp_path)
    ejecutar_como_principal('ensamblar', tmp_path,
                       ['ensamblar.py', '--publico'], monkeypatch)
    assert (tmp_path / 'index.html').is_file()
    assert (tmp_path / 'examen.html').is_file()
    assert not (tmp_path / 'docente' / 'corregir.html').exists()


def test_como_programa_completo_con_claves(tmp_path, monkeypatch):
    _proyecto_como_programa(tmp_path)
    escribir(tmp_path / 'docente' / 'claves' / 'examen_claves.js',
             'const CLAVES_DEL_EXAMEN = {};')
    ejecutar_como_principal('ensamblar', tmp_path, ['ensamblar.py'], monkeypatch)
    corregir = (tmp_path / 'docente' / 'corregir.html').read_text(
        encoding='utf-8')
    assert 'CLAVES_DEL_EXAMEN' in corregir
    # Y las públicas no las llevan.
    assert 'CLAVES_DEL_EXAMEN' not in (
        tmp_path / 'index.html').read_text(encoding='utf-8')


# ---------------------------------------------------------------------------
# Fase B: materias (UX-08), orden canónico y duplicados (TEC-03/TEC-06)
# ---------------------------------------------------------------------------

def _materia(proyecto, identificador='prueba'):
    """Crea una materia sintética solo con JSON + manifiesto."""
    escribir(proyecto / 'contenido' / 'materias' / identificador / 'manifiesto.json',
             json.dumps({'id': identificador,
                         'nombre': {'es': 'Materia X', 'ca': 'Matèria X'},
                         'claveAlmacen': 'clave-x', 'archivoDatos': 'datos.json'}))
    escribir(proyecto / 'contenido' / 'materias' / identificador / 'datos.json',
             json.dumps({'misiones': [{'numero': 1,
                                        'actividad': {'tipo': 'tarjetas'}}]}))


def test_descubrir_materias_solo_json(proyecto):
    _materia(proyecto)
    materias = ensamblar.descubrir_materias()
    assert [m['id'] for m in materias] == ['prueba']
    assert 'materia-prueba.html' in ensamblar.enlaces_materias()
    assert 'Materia X' in ensamblar.enlaces_materias()
    # Caso 26: nombre en los dos idiomas para el idioma activo
    assert 'data-nombre-es="Materia X"' in ensamblar.enlaces_materias()
    assert 'data-nombre-ca="Matèria X"' in ensamblar.enlaces_materias()


def test_descubrir_materias_sin_carpeta(proyecto):
    assert ensamblar.descubrir_materias() == []
    assert ensamblar.enlaces_materias() == ''


def test_materia_sin_manifiesto_aborta(proyecto):
    (proyecto / 'contenido' / 'materias' / 'rota').mkdir(parents=True)
    with pytest.raises(SystemExit, match='manifiesto'):
        ensamblar.descubrir_materias()


def test_materia_id_distinto_aborta(proyecto):
    _materia(proyecto, 'otra')
    escribir(proyecto / 'contenido' / 'materias' / 'otra' / 'manifiesto.json',
             json.dumps({'id': 'distinta', 'nombre': 'X', 'claveAlmacen': 'k'}))
    with pytest.raises(SystemExit, match='id igual'):
        ensamblar.descubrir_materias()


def test_materia_tipo_desconocido_aborta(proyecto):
    _materia(proyecto)
    escribir(proyecto / 'contenido' / 'materias' / 'prueba' / 'datos.json',
             json.dumps({'misiones': [{'numero': 1,
                                        'actividad': {'tipo': 'magia'}}]}))
    with pytest.raises(SystemExit, match='motor genérico'):
        ensamblar.descubrir_materias()


def test_marcador_con_espacios_aborta(proyecto):
    with pytest.raises(SystemExit, match='mal escrito'):
        ensamblar.sustituir_marcadores('{{ app.js }}')


def test_funcion_duplicada_aborta(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'a.js', 'function repetida() {}')
    escribir(proyecto / 'fuente' / 'js' / 'b.js', 'function repetida() {}')
    with pytest.raises(SystemExit, match='duplicada'):
        ensamblar.comprobar_orden_y_duplicados(
            'plantilla.html', '{{a.js}}{{b.js}}')


def test_orden_no_canonico_aborta(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'js_idioma.js', 'function idioma() {}')
    escribir(proyecto / 'fuente' / 'js' / 'js_contenido.js', 'function contenido() {}')
    with pytest.raises(SystemExit, match='canónico'):
        ensamblar.comprobar_orden_y_duplicados(
            'plantilla.html', '{{js_idioma.js}}{{js_contenido.js}}')


def test_argumento_desconocido_aborta():
    with pytest.raises(SystemExit):
        ensamblar.principal(['--inventado'])


def test_materia_archivo_suelto_se_ignora(proyecto):
    _materia(proyecto)
    escribir(proyecto / 'contenido' / 'materias' / 'leeme.txt', 'hola')
    assert [m['id'] for m in ensamblar.descubrir_materias()] == ['prueba']


def test_materia_sin_nombre_aborta(proyecto):
    _materia(proyecto)
    escribir(proyecto / 'contenido' / 'materias' / 'prueba' / 'manifiesto.json',
             json.dumps({'id': 'prueba', 'claveAlmacen': 'k'}))
    with pytest.raises(SystemExit, match='nombre'):
        ensamblar.descubrir_materias()


def test_materia_sin_datos_aborta(proyecto):
    _materia(proyecto)
    (proyecto / 'contenido' / 'materias' / 'prueba' / 'datos.json').unlink()
    with pytest.raises(SystemExit, match='Faltan los datos'):
        ensamblar.descubrir_materias()


def test_materia_sin_misiones_aborta(proyecto):
    _materia(proyecto)
    escribir(proyecto / 'contenido' / 'materias' / 'prueba' / 'datos.json',
             json.dumps({'misiones': []}))
    with pytest.raises(SystemExit, match='no tiene misiones'):
        ensamblar.descubrir_materias()


def test_enlaces_materia_nombre_texto_y_paginas(proyecto):
    _materia(proyecto)
    escribir(proyecto / 'contenido' / 'materias' / 'prueba' / 'manifiesto.json',
             json.dumps({'id': 'prueba', 'nombre': 'Nombre plano',
                         'claveAlmacen': 'k', 'archivoDatos': 'datos.json'}))
    assert 'Nombre plano' in ensamblar.leer_bloque('materias')
    salidas = [salida for _p, salida, _r in ensamblar.paginas_publicas()]
    assert 'materia-prueba.html' in salidas


def test_textos_interfaz_usa_cache(proyecto):
    escribir(proyecto / 'contenido' / 'es' / 'textos.json', '{"a": "1"}')
    assert ensamblar.textos_interfaz() == {'a': '1'}
    escribir(proyecto / 'contenido' / 'es' / 'textos.json', '{"a": "2"}')
    assert ensamblar.textos_interfaz() == {'a': '1'}  # segunda vez: caché


def test_construir_pagina_con_reemplazos(proyecto):
    escribir(proyecto / 'fuente' / 'js' / 'app.js', "'use strict';")
    _plantilla(proyecto, 'Materia __ID__ {{app.js}}')
    documento = ensamblar.construir_pagina(
        'plantilla.html', 'index.html', reemplazos={'__ID__': 'prueba'})
    assert 'Materia prueba' in documento
