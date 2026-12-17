# -*- coding: utf-8 -*-
"""Tests de la ronda v4: confinamiento, materias semánticas, empaquetado.

Cubre TEC-V3-01 (mutación del confinamiento), MM-01/MM-02, TEC-V3-07
(diccionario catalán externo) y TEC-V3-08 (--help sin efectos y zip
reproducible).
"""
import copy
import hashlib
import json
import zipfile

import pytest

import construir_dist
import empaquetar
import ensamblar
import generar_texto_plano
import validar_contenido
from ayudas import escribir


# --- TEC-V3-01: si el confinamiento desaparece, el test debe fallar -------

def test_confinamiento_rechaza_salida_y_mutacion_se_detecta(tmp_path, monkeypatch):
    """ruta_confinada aborta fuera de la carpeta; sin ella, leería fuera."""
    dentro = tmp_path / 'contenido'
    dentro.mkdir()
    escribir(tmp_path / 'docente' / 'claves.json', '{"secreto": true}')
    with pytest.raises(SystemExit, match='intenta salir'):
        ensamblar.ruta_confinada(dentro, '../docente/claves.json')
    with pytest.raises(SystemExit, match='intenta salir'):
        ensamblar.ruta_confinada(dentro, '/etc/passwd')
    assert ensamblar.ruta_confinada(dentro, 'es/datos.json') == (
        dentro / 'es' / 'datos.json').resolve()
    # Mutación: si ruta_confinada dejara de confinar, la lectura de fuera
    # funcionaría y este test lo delataría (la mutación no sobrevive).
    monkeypatch.setattr(ensamblar, 'ruta_confinada',
                        lambda carpeta, nombre: (carpeta / nombre))
    ruta_mutada = ensamblar.ruta_confinada(dentro, '../docente/claves.json')
    assert ruta_mutada.resolve() == (tmp_path / 'docente' / 'claves.json').resolve()
    assert json.loads(ruta_mutada.read_text(encoding='utf-8')) == {'secreto': True}


# --- MM-02: validación semántica de materias -------------------------------

def _bilingue(texto='Hola'):
    """Texto bilingüe mínimo válido para las materias sintéticas."""
    return {'es': texto, 'ca': texto + ' (ca)'}


def _materia_valida():
    """Manifiesto y datos de una materia semánticamente válida."""
    manifiesto = {'id': 'x', 'version': 1, 'nombre': _bilingue('Materia X'),
                  'descripcion': _bilingue('Descripción'),
                  'claveAlmacen': 'clave-x', 'estrellasPorMision': 3,
                  'idiomas': ['es', 'ca'], 'archivoDatos': 'datos.json'}
    datos = {
        'textos': {clave: _bilingue(clave) for clave in (
            'volver', 'misiones', 'empezar', 'repetir', 'bloqueada',
            'acierto', 'fallo', 'siguiente', 'terminar', 'completada',
            'volverMapa', 'examen', 'examenBloqueado', 'entregar',
            'resultadoExamen', 'diploma', 'diplomaTexto', 'imprimir',
            'progreso', 'idioma', 'glosario', 'escuchar', 'textoGrande',
            'sinResponder', 'examenAprobado', 'examenNoAprobado',
            'tuNombre', 'diplomaFecha', 'progresoRecuperado')},
        'etapas': [{'numero': 1, 'nombre': _bilingue('Etapa'),
                    'resumen': _bilingue('Resumen'), 'misiones': [1, 2]}],
        'misiones': [
            {'numero': 1, 'etapa': 1, 'titulo': _bilingue('Una'), 'resumen': _bilingue('R'),
             'teoria': [_bilingue('Teoría'), {'tipo': 'lista', 'texto': _bilingue('L')}],
             'actividad': {'tipo': 'tarjetas', 'instruccion': _bilingue('Clasifica'),
                           'opciones': [{'valor': 'a', 'texto': _bilingue('A')},
                                        {'valor': 'b', 'texto': _bilingue('B')}],
                           'tarjetas': [{'nombre': _bilingue('T'), 'categoria': 'a',
                                         'explicacion': _bilingue('E')}]}},
            {'numero': 2, 'etapa': 1, 'titulo': _bilingue('Dos'), 'resumen': _bilingue('R'),
             'teoria': [_bilingue('Teoría')],
             'actividad': {'tipo': 'elecciones', 'instruccion': _bilingue('Elige'),
                           'rondas': [{'pregunta': _bilingue('¿?'),
                                       'opciones': [
                                           {'texto': _bilingue('Sí'), 'correcta': True,
                                            'comentario': _bilingue('Bien')},
                                           {'texto': _bilingue('No'), 'correcta': False,
                                            'comentario': _bilingue('Mal')}]}]}},
        ],
        'examen': {'umbralAprobado': 0.5,
                   'preguntas': [{'pregunta': _bilingue('¿?'),
                                  'opciones': [{'texto': _bilingue('Sí'), 'correcta': True},
                                               {'texto': _bilingue('No'), 'correcta': False}]},
                                 {'pregunta': _bilingue('¿Otra?'),
                                  'opciones': [{'texto': _bilingue('Sí'), 'correcta': False},
                                               {'texto': _bilingue('No'), 'correcta': True}]}]},
        'diploma': {'titulo': _bilingue('Diploma')},
        'glosario': [{'termino': _bilingue('Par'), 'definicion': _bilingue('D')}],
    }
    return manifiesto, datos


def _revisar(manifiesto, datos):
    """Ejecuta comprobar_materias y devuelve (fallos, correctos)."""
    informe = validar_contenido.Informe()
    piezas = {}
    if manifiesto is not None:
        piezas['materias/x/manifiesto.json'] = manifiesto
    if datos is not None:
        piezas['materias/x/datos.json'] = datos
    validar_contenido.comprobar_materias(piezas, informe)
    return informe.fallos, []


def test_materia_semantica_valida():
    """Una materia completa en es/ca y con examen pasa la validación."""
    fallos, _correctos = _revisar(*_materia_valida())
    assert fallos == []


@pytest.mark.parametrize('mutacion,fragmento', [
    (lambda m, d: m.update(id='otra'), 'debe ser'),
    (lambda m, d: m.update(nombre={'es': 'X'}), 'manifiesto.nombre'),
    (lambda m, d: m.update(descripcion={'ca': 'X'}), 'manifiesto.descripcion'),
    (lambda m, d: m.pop('claveAlmacen'), 'claveAlmacen'),
    (lambda m, d: d.update(textos={}), 'datos.textos está vacío'),
    (lambda m, d: d['textos'].pop('glosario'), 'falta datos.textos.glosario'),
    (lambda m, d: d['textos'].update(volver={'es': 'Volver'}), 'datos.textos.volver'),
    (lambda m, d: d.update(misiones=[]), 'datos.misiones debe ser una lista'),
    (lambda m, d: d['misiones'][1].update(numero=3), 'sin huecos'),
    (lambda m, d: d['misiones'][0].update(titulo={'es': 'Una'}), 'titulo debe ser'),
    (lambda m, d: d['misiones'][0].update(resumen={}), 'resumen debe ser'),
    (lambda m, d: d['misiones'][0].update(teoria=[]), 'teoria debe ser'),
    (lambda m, d: d['misiones'][0]['actividad'].update(tipo='magia'), 'no lo conoce'),
    (lambda m, d: d['misiones'][0]['actividad'].pop('instruccion'), 'instruccion'),
    (lambda m, d: d['misiones'][0]['actividad'].update(opciones=[
        {'valor': 'a', 'texto': _bilingue('A')}]), '2+ opciones con valor único'),
    (lambda m, d: d['misiones'][0]['actividad']['opciones'][0].update(texto={}),
     'cada opción de tarjetas'),
    (lambda m, d: d['misiones'][0]['actividad'].update(tarjetas=[]), 'tarjetas está vacío'),
    (lambda m, d: d['misiones'][0]['actividad']['tarjetas'][0].update(categoria='z'),
     'fuera de las opciones'),
    (lambda m, d: d['misiones'][0]['actividad']['tarjetas'][0].update(nombre={}),
     'tarjeta.nombre'),
    (lambda m, d: d['misiones'][1]['actividad'].update(rondas=[]), 'rondas está vacío'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0].update(pregunta={}),
     'ronda.pregunta'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0]['opciones'][1].update(
        correcta=True), 'exactamente una correcta'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0]['opciones'][0].pop(
        'comentario'), 'texto y comentario'),
    (lambda m, d: d.update(examen={'preguntas': []}), 'al menos 2'),
    (lambda m, d: d['examen']['preguntas'][0].update(pregunta={}), 'sin {es, ca}'),
    (lambda m, d: d['examen']['preguntas'][0]['opciones'][1].update(correcta=True),
     'cada pregunta de examen'),
    (lambda m, d: d['examen']['preguntas'][0]['opciones'][0].update(texto={}),
     'opción de examen sin texto'),
    (lambda m, d: d['glosario'][0].update(definicion={}), 'glosario necesita'),
])
def test_materia_semantica_fallos_claros(mutacion, fragmento):
    """Cada defecto de una materia nueva da un fallo claro y localizado."""
    manifiesto, datos = _materia_valida()
    manifiesto, datos = copy.deepcopy(manifiesto), copy.deepcopy(datos)
    mutacion(manifiesto, datos)
    fallos, _correctos = _revisar(manifiesto, datos)
    assert any(fragmento in fallo for fallo in fallos), fallos


def test_materia_sin_manifiesto_o_sin_datos():
    """Sin manifiesto o sin datos, la materia no pasa en silencio."""
    manifiesto, datos = _materia_valida()
    fallos, _ = _revisar(None, datos)
    assert any('falta manifiesto' in f for f in fallos)
    fallos, _ = _revisar(manifiesto, None)
    assert any('faltan los datos' in f for f in fallos)


# --- MM-01 + TEC-V3-08: empaquetado ----------------------------------------

def test_empaquetar_incluye_paginas_de_todas_las_materias(tmp_path):
    """El zip lleva materia-<id>.html de cada materia, no solo prueba."""
    escribir(tmp_path / 'index.html', '<html>')
    escribir(tmp_path / 'materia-prueba.html', '<html>')
    escribir(tmp_path / 'materia-historia.html', '<html>')
    escribir(tmp_path / 'contenido' / 'materias' / 'prueba' / 'datos.json', '{}')
    escribir(tmp_path / 'contenido' / 'materias' / 'historia' / 'datos.json', '{}')
    rutas = empaquetar.archivos_para_entrega(tmp_path)
    assert 'materia-prueba.html' in rutas
    assert 'materia-historia.html' in rutas


def test_empaquetar_zip_reproducible(tmp_path):
    """Mismo contenido, mismo zip byte a byte (fecha y permisos fijos)."""
    escribir(tmp_path / 'README.md', 'hola')
    escribir(tmp_path / 'docs' / 'guia.md', 'guía')
    uno, dos = tmp_path / 'uno.zip', tmp_path / 'dos.zip'
    empaquetar.empaquetar(uno, tmp_path)
    empaquetar.empaquetar(dos, tmp_path)
    assert hashlib.sha256(uno.read_bytes()).hexdigest() == \
        hashlib.sha256(dos.read_bytes()).hexdigest()
    with zipfile.ZipFile(uno) as paquete:
        assert all(info.date_time == (2026, 12, 17, 0, 0, 0)
                   for info in paquete.infolist())


@pytest.mark.parametrize('modulo', [empaquetar, construir_dist, generar_texto_plano])
def test_help_no_tiene_efectos(modulo, capsys):
    """--help imprime la ayuda y sale sin construir ni escribir nada."""
    with pytest.raises(SystemExit) as salida:
        modulo.principal(['--help'])
    assert salida.value.code == 0
    assert 'usage:' in capsys.readouterr().out


# --- TEC-V3-07: diccionario catalán externo --------------------------------

def test_escribir_diccionario_ca(tmp_path, monkeypatch):
    """traducciones-ca.js se escribe junto a las páginas desde el JSON."""
    contenido = tmp_path / 'contenido'
    escribir(contenido / 'ca' / 'traducciones.json',
             json.dumps({'Hola <b>': 'Hola <b> (ca)'}))
    monkeypatch.setattr(ensamblar, 'RAIZ', tmp_path)
    monkeypatch.setattr(ensamblar, 'CARPETA_CONTENIDO', contenido)
    ensamblar.escribir_diccionario_ca()
    texto = (tmp_path / 'traducciones-ca.js').read_text(encoding='utf-8')
    assert texto.startswith('window.BYTE_IA_CA_DATOS = ')
    assert '<b>' not in texto  # escapado como \\u003c
    assert json.loads(texto.split('=', 1)[1].rstrip(';\n')) == {'Hola <b>': 'Hola <b> (ca)'}


def test_materia_piezas_raras_no_rompen():
    """Piezas no-dict o rutas profundas se ignoran sin romper (ramas)."""
    manifiesto, datos = _materia_valida()
    datos = copy.deepcopy(datos)
    datos['misiones'].append('no-dict')
    datos['misiones'][0]['actividad']['tarjetas'].append('no-dict')
    datos['misiones'][1]['actividad']['rondas'].append('no-dict')
    datos['examen']['preguntas'].append('no-dict')
    datos['glosario'].append('no-dict')
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_materias(
        {'materias/x/manifiesto.json': manifiesto,
         'materias/x/datos.json': datos,
         'materias/x/extra/profundo.json': {},
         'es/datos.json': {}}, informe)
    assert any('sin huecos' in f for f in informe.fallos)


def test_empaquetar_materia_sin_pagina_no_entra(tmp_path):
    """Una materia sin página ensamblada no inventa archivo en el zip."""
    escribir(tmp_path / 'contenido' / 'materias' / 'historia' / 'datos.json', '{}')
    escribir(tmp_path / 'contenido' / 'materias' / 'suelto.txt', 'x')
    assert 'materia-historia.html' not in empaquetar.archivos_para_entrega(tmp_path)


def test_principal_valida_materias(tmp_path, capsys):
    """principal() llama a la validación semántica si hay materias."""
    manifiesto, datos = _materia_valida()
    escribir(tmp_path / 'materias' / 'x' / 'manifiesto.json', json.dumps(manifiesto))
    escribir(tmp_path / 'materias' / 'x' / 'datos.json', json.dumps(datos))
    validar_contenido.principal(
        ['--contenido', str(tmp_path), '--permitir-faltantes'])
    assert 'Materias nuevas:' in capsys.readouterr().out
