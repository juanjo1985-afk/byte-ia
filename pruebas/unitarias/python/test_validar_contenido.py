# -*- coding: utf-8 -*-
"""Tests unitarios de herramientas/validar_contenido.py (funciones y clases).

El principal()/línea de comandos con carpetas sintéticas está en test_validar_main.py.
El validador de esquemas se prueba siempre con forzar_minimo=True para que
el resultado no dependa de si jsonschema está instalado; la rama con
jsonschema se prueba con un módulo falso inyectado en sys.modules.
"""
import json
import sys
import types

import pytest

import validar_contenido
from ayudas import escribir


# ---------------------------------------------------------------------------
# Informe
# ---------------------------------------------------------------------------

def test_informe_acumula_e_imprime(capsys):
    informe = validar_contenido.Informe()
    informe.correcto('bien')
    informe.fallo('mal')
    informe.aviso('ojo')
    informe.falta('ausente')
    informe.falta('ausente permitido', permitir=True)
    salida = capsys.readouterr().out
    assert 'OK    bien' in salida
    assert 'FALLO mal' in salida
    assert 'AVISO ojo' in salida
    assert 'FALTA ausente' in salida
    assert '(permitido por --permitir-faltantes)' in salida
    assert informe.fallos == ['mal', 'ausente']
    assert informe.avisos == ['ojo', 'ausente permitido']
    assert informe.faltantes == ['ausente', 'ausente permitido']


# ---------------------------------------------------------------------------
# leer_json
# ---------------------------------------------------------------------------

def test_leer_json_valido(tmp_path):
    ruta = escribir(tmp_path / 'a.json', '{"x": [1, 2]}')
    informe = validar_contenido.Informe()
    datos, texto = validar_contenido.leer_json(ruta, informe, 'a.json')
    assert datos == {'x': [1, 2]}
    assert texto == '{"x": [1, 2]}'
    assert informe.fallos == []


def test_leer_json_con_bom(tmp_path):
    ruta = tmp_path / 'a.json'
    ruta.write_bytes(b'\xef\xbb\xbf{"x": 1}')
    datos, _ = validar_contenido.leer_json(ruta, validar_contenido.Informe(), 'a.json')
    assert datos == {'x': 1}


def test_leer_json_claves_duplicadas_se_detectan(tmp_path):
    ruta = escribir(tmp_path / 'a.json', '{"x": 1, "x": 2, "y": {"z": 1, "z": 2}}')
    informe = validar_contenido.Informe()
    datos, _ = validar_contenido.leer_json(ruta, informe, 'a.json')
    # Devuelve los datos (último valor) pero registra el fallo.
    assert datos == {'x': 2, 'y': {'z': 2}}
    assert informe.fallos == ['a.json: claves duplicadas: x, z']


def test_leer_json_invalido(tmp_path):
    ruta = escribir(tmp_path / 'a.json', '{roto')
    informe = validar_contenido.Informe()
    datos, texto = validar_contenido.leer_json(ruta, informe, 'a.json')
    assert datos is None
    assert texto == '{roto'
    assert 'JSON no válido' in informe.fallos[0]


def test_leer_json_inexistente(tmp_path):
    informe = validar_contenido.Informe()
    datos, texto = validar_contenido.leer_json(tmp_path / 'no.json', informe, 'no.json')
    assert datos is None and texto is None
    assert 'no se puede leer' in informe.fallos[0]


def test_leer_json_no_utf8(tmp_path):
    ruta = tmp_path / 'a.json'
    ruta.write_bytes(b'{"x": "\xff"}')
    informe = validar_contenido.Informe()
    datos, texto = validar_contenido.leer_json(ruta, informe, 'a.json')
    assert datos is None and texto is None
    assert 'no se puede leer' in informe.fallos[0]


# ---------------------------------------------------------------------------
# _tipo_correcto
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('valor,tipo,esperado', [
    ({}, 'object', True), ([], 'object', False),
    ([], 'array', True), ('x', 'array', False),
    ('x', 'string', True), (1, 'string', False),
    (1, 'integer', True), (1.0, 'integer', False),
    (True, 'integer', False),          # bool no es integer
    (1, 'number', True), (1.5, 'number', True),
    (True, 'number', False),           # bool no es number
    ('1', 'number', False),
    (True, 'boolean', True), (1, 'boolean', False),
    (None, 'null', True), (0, 'null', False),
    ('lo que sea', 'tipo-desconocido', True),  # tipo no soportado: no bloquea
])
def test_tipo_correcto(valor, tipo, esperado):
    """Comprueba tipo correcto con casos límite y el resultado esperado."""
    assert validar_contenido._tipo_correcto(valor, tipo) is esperado


# ---------------------------------------------------------------------------
# _validar_minimo: subconjunto de JSON Schema soportado
# ---------------------------------------------------------------------------

def errores_de(valor, esquema):
    """Errores del validador mínimo al validar el valor contra el esquema."""
    errores = []
    validar_contenido._validar_minimo(valor, esquema, esquema, '(raíz)', errores)
    return errores


def test_minimo_esquemas_booleanos_y_no_dict():
    assert errores_de('x', True) == []
    assert errores_de('x', False) == ['(raíz): valor no permitido']
    assert errores_de('x', 'no-es-un-esquema') == []


def test_minimo_ref_local():
    esquema = {'$defs': {'entero': {'type': 'integer'}},
               '$ref': '#/$defs/entero'}
    assert errores_de(3, esquema) == []
    assert errores_de('x', esquema) != []


def test_minimo_ref_a_clave_con_barra_y_tilde():
    esquema = {'$defs': {'a/b~c': {'type': 'string'}},
               '$ref': '#/$defs/a~1b~0c'}
    assert errores_de('x', esquema) == []
    assert errores_de(1, esquema) != []


def test_minimo_const_y_enum():
    assert errores_de('a', {'const': 'a'}) == []
    assert errores_de('b', {'const': 'a'}) != []
    assert errores_de(2, {'enum': [1, 2, 3]}) == []
    assert errores_de(4, {'enum': [1, 2, 3]}) != []


def test_minimo_not_allof_anyof_oneof():
    assert errores_de('x', {'not': {'type': 'integer'}}) == []
    assert errores_de(1, {'not': {'type': 'integer'}}) != []
    assert errores_de(5, {'allOf': [{'type': 'integer'},
                                    {'minimum': 1}]}) == []
    assert errores_de(0, {'allOf': [{'type': 'integer'},
                                    {'minimum': 1}]}) != []
    assert errores_de('x', {'anyOf': [{'type': 'integer'},
                                      {'type': 'string'}]}) == []
    assert errores_de(1.5, {'anyOf': [{'type': 'integer'},
                                      {'type': 'string'}]}) != []
    assert errores_de(1, {'oneOf': [{'type': 'integer'},
                                    {'type': 'string'}]}) == []
    assert errores_de(1, {'oneOf': [{'type': 'integer'},
                                    {'type': 'number'}]}) != []  # cumple 2
    assert errores_de('x', {'oneOf': [{'type': 'integer'},
                                      {'type': 'number'}]}) != []  # cumple 0


def test_minimo_tipo_incorrecto_corta_la_validacion():
    errores = errores_de('texto', {'type': 'object', 'required': ['a']})
    assert len(errores) == 1
    assert 'se esperaba object' in errores[0]


def test_minimo_cadenas_minlength_y_pattern():
    assert errores_de('abc', {'type': 'string', 'minLength': 3}) == []
    assert errores_de('ab', {'type': 'string', 'minLength': 3}) != []
    assert errores_de('m01', {'pattern': r'^m\d+$'}) == []
    assert errores_de('xyz', {'pattern': r'^m\d+$'}) != []
    # minLength/pattern no se aplican a valores que no son cadena.
    assert errores_de(5, {'minLength': 3, 'pattern': '^a'}) == []


def test_minimo_numeros_minimum_y_exclusive():
    assert errores_de(5, {'minimum': 5}) == []
    assert errores_de(4, {'minimum': 5}) != []
    assert errores_de(6, {'exclusiveMinimum': 5}) == []
    assert errores_de(5, {'exclusiveMinimum': 5}) != []
    # Un bool no se trata como número aunque en Python True == 1.
    assert errores_de(True, {'minimum': 5}) == []
    assert errores_de('x', {'minimum': 5}) == []


def test_minimo_maximum_y_maxlength_no_soportados():
    assert errores_de(10, {'maximum': 5}) != []
    assert errores_de('abcdef', {'maxLength': 3}) != []


def test_minimo_listas():
    """Comprueba minimo listas con casos límite y el resultado esperado."""
    esquema = {'type': 'array', 'minItems': 2, 'uniqueItems': True,
               'items': {'type': 'integer'}}
    assert errores_de([1, 2], esquema) == []
    assert errores_de([1], esquema) != []                # minItems
    assert errores_de([1, 1], esquema) != []             # uniqueItems
    assert errores_de([1, 'x'], esquema) != []           # items
    # uniqueItems con objetos (se comparan serializados con claves ordenadas)
    assert errores_de([{'a': 1}, {'a': 1}], {'uniqueItems': True}) != []
    assert errores_de([{'a': 1}, {'a': 2}], {'uniqueItems': True}) == []
    # Sin uniqueItems, repetidos valen.
    assert errores_de([1, 1], {'type': 'array'}) == []


def test_minimo_objetos_required_properties_additional():
    esquema = {'type': 'object', 'required': ['a'],
               'properties': {'a': {'type': 'integer'}},
               'additionalProperties': False}
    assert errores_de({'a': 1}, esquema) == []
    assert errores_de({}, esquema) != []                  # falta required
    assert errores_de({'a': 'x'}, esquema) != []         # tipo de property
    assert errores_de({'a': 1, 'b': 2}, esquema) != []   # clave no permitida


def test_minimo_additional_properties_con_esquema_y_true():
    esquema = {'properties': {'a': {'type': 'integer'}},
               'additionalProperties': {'type': 'string'}}
    assert errores_de({'a': 1, 'b': 'x'}, esquema) == []
    assert errores_de({'a': 1, 'b': 2}, esquema) != []
    # additionalProperties: true permite cualquier clave extra.
    assert errores_de({'a': 1, 'b': 2},
                      {'properties': {'a': {}}, 'additionalProperties': True}) == []
    # Sin additionalProperties, las claves extra no se miran.
    assert errores_de({'z': 1}, {'properties': {'a': {}}}) == []


def test_minimo_objetos_min_max_properties_y_property_names():
    assert errores_de({'a': 1}, {'minProperties': 1, 'maxProperties': 2}) == []
    assert errores_de({}, {'minProperties': 1}) != []
    assert errores_de({'a': 1, 'b': 2, 'c': 3}, {'maxProperties': 2}) != []
    esquema = {'propertyNames': {'pattern': r'^[a-z]+$'}}
    assert errores_de({'abc': 1}, esquema) == []
    assert errores_de({'ABC': 1}, esquema) != []


def test_sin_errores():
    """Comprueba sin errores con casos límite y el resultado esperado."""
    assert validar_contenido._sin_errores(1, {'type': 'integer'}, {}, '(raíz)') is True
    assert validar_contenido._sin_errores('x', {'type': 'integer'}, {}, '(raíz)') is False


# ---------------------------------------------------------------------------
# ValidadorEsquemas
# ---------------------------------------------------------------------------

ESQUEMA_BASE = {'$schema': 'https://json-schema.org/draft/2020-12/schema',
                'type': 'object', 'required': ['a']}


def test_validador_minimo_descripcion_y_validacion():
    validador = validar_contenido.ValidadorEsquemas(forzar_minimo=True)
    assert validador.modulo is None
    assert 'validador interno mínimo' in validador.descripcion
    assert '--sin-jsonschema' in validador.descripcion
    assert validador.validar({'a': 1}, ESQUEMA_BASE) == []
    assert validador.validar({}, ESQUEMA_BASE) != []


def test_validador_minimo_trunca_a_20_errores():
    esquema = {'type': 'object',
               'required': ['k%d' % i for i in range(30)]}
    errores = validar_contenido.ValidadorEsquemas(forzar_minimo=True).validar({}, esquema)
    assert len(errores) == 21
    assert errores[-1] == '... (más errores omitidos)'


def test_validador_comprobar_esquema_minimo():
    validador = validar_contenido.ValidadorEsquemas(forzar_minimo=True)
    assert validador.comprobar_esquema(ESQUEMA_BASE) == []
    assert validador.comprobar_esquema('no-dict') == [
        'el esquema no es un objeto JSON']
    errores = validador.comprobar_esquema({'$schema': 'otro'})
    assert len(errores) == 1 and 'draft 2020-12' in errores[0]


def test_validador_sin_jsonschema_instalado(monkeypatch):
    # Sin jsonschema importable, el constructor cae al validador mínimo.
    monkeypatch.setitem(sys.modules, 'jsonschema', None)
    validador = validar_contenido.ValidadorEsquemas()
    assert validador.modulo is None
    assert 'jsonschema no está instalado' in validador.descripcion


class _ErrorFalso:
    """Imita un error de jsonschema: ruta absoluta y mensaje."""

    def __init__(self, ruta, mensaje):
        """Guarda la ruta y el mensaje como los expone jsonschema."""
        self.absolute_path = ruta
        self.message = mensaje


def _jsonschema_falso(errores=(), comprobacion_falla=False):
    """Módulo jsonschema falso con un Draft202012Validator controlable."""
    modulo = types.ModuleType('jsonschema')

    class Draft202012Validator:
        """Sustituto de jsonschema.Draft202012Validator para las pruebas."""

        def __init__(self, esquema):
            """Guarda el esquema recibido, como la clase real."""
            self.esquema = esquema

        @staticmethod
        def check_schema(esquema):
            """Falla si la prueba pidió que la comprobación del esquema falle."""
            if comprobacion_falla:
                raise ValueError('esquema roto')

        def iter_errors(self, datos):
            """Devuelve los errores prefijados por la prueba."""
            return iter(errores)

    modulo.Draft202012Validator = Draft202012Validator
    return modulo


def test_validador_con_jsonschema_falso(monkeypatch):
    errores = [_ErrorFalso(['b', 0], 'mal b'), _ErrorFalso([], 'mal raíz')]
    monkeypatch.setitem(sys.modules, 'jsonschema',
                        _jsonschema_falso(errores))
    # Forzamos que importlib.metadata.version('jsonschema') falle (como si
    # no estuviera instalado, aunque el entorno lo tenga): la descripción
    # cae al genérico 'jsonschema'.
    import importlib.metadata

    def _sin_version(nombre):
        """Imita que el paquete no tiene versión registrada."""
        raise importlib.metadata.PackageNotFoundError(nombre)

    monkeypatch.setattr(importlib.metadata, 'version', _sin_version)
    validador = validar_contenido.ValidadorEsquemas()
    assert validador.descripcion == 'jsonschema (Draft202012Validator)'
    resultado = validador.validar({}, ESQUEMA_BASE)
    # Ordenados por ruta: la raíz ([]) va antes que ['b', 0].
    assert resultado == ['(raíz): mal raíz', 'b.0: mal b']
    assert validador.comprobar_esquema(ESQUEMA_BASE) == []


def test_validador_con_jsonschema_version_y_comprobacion_falla(monkeypatch):
    monkeypatch.setitem(sys.modules, 'jsonschema',
                        _jsonschema_falso(comprobacion_falla=True))
    import importlib.metadata
    monkeypatch.setattr(importlib.metadata, 'version',
                        lambda nombre: '9.9.9')
    validador = validar_contenido.ValidadorEsquemas()
    assert validador.descripcion == 'jsonschema 9.9.9 (Draft202012Validator)'
    errores = validador.comprobar_esquema(ESQUEMA_BASE)
    assert errores == ['esquema no válido: esquema roto']


def test_validador_con_jsonschema_trunca_a_20(monkeypatch):
    errores = [_ErrorFalso(['k%d' % i], 'mal') for i in range(30)]
    monkeypatch.setitem(sys.modules, 'jsonschema',
                        _jsonschema_falso(errores))
    resultado = validar_contenido.ValidadorEsquemas().validar({}, ESQUEMA_BASE)
    assert len(resultado) == 21
    assert resultado[-1] == '... (más errores omitidos)'


# ---------------------------------------------------------------------------
# buscar_claves_prohibidas
# ---------------------------------------------------------------------------

def test_buscar_claves_prohibidas_anidadas():
    datos = {'ok': 1,
             'lista': [{'correcta': 'a'}, {'nada': {'correcta': 'b'}}],
             'correcta': 'raíz'}
    hallazgos = []
    validar_contenido.buscar_claves_prohibidas(datos, {'correcta'}, 'examen.json', hallazgos)
    assert hallazgos == ['examen.json.lista[0].correcta',
                         'examen.json.lista[1].nada.correcta',
                         'examen.json.correcta']


def test_buscar_claves_prohibidas_sin_hallazgos_ni_contenedores():
    hallazgos = []
    validar_contenido.buscar_claves_prohibidas({'a': [1, 'x', None]}, {'correcta'},
                                'r', hallazgos)
    validar_contenido.buscar_claves_prohibidas('texto', {'correcta'}, 'r', hallazgos)
    validar_contenido.buscar_claves_prohibidas(42, {'correcta'}, 'r', hallazgos)
    assert hallazgos == []


# ---------------------------------------------------------------------------
# rutas_del_manifiesto / _normalizar_ruta
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('manifiesto,esperado', [
    ({'archivos': ['es/datos.json', 'es/textos.json']},
     ['es/datos.json', 'es/textos.json']),
    ({'ficheros': [{'ruta': 'es/datos.json'}]}, ['es/datos.json']),
    ({'contenido': [{'path': 'es/datos.json'}]}, ['es/datos.json']),
    ({'files': {'es/datos.json': {}, 'es/textos.json': {}}},
     ['es/datos.json', 'es/textos.json']),
    ({'entries': ['a.json']}, ['a.json']),
    # Entradas no reconocidas dentro de la lista se ignoran.
    ({'archivos': [42, {'sin-ruta': 1}, 'a.json']}, ['a.json']),
    # Primera clave reconocida con rutas manda.
    ({'archivos': [], 'ficheros': ['b.json']}, ['b.json']),
    ({'archivos': 'no-es-lista'}, None),
    ({'otra': ['a.json']}, None),
    ({}, None),
    ('no-es-dict', None),
    (None, None),
])
def test_rutas_del_manifiesto(manifiesto, esperado):
    assert validar_contenido.rutas_del_manifiesto(manifiesto) == esperado


@pytest.mark.parametrize('ruta,esperado', [
    ('es/datos.json', 'es/datos.json'),
    ('./es/datos.json', 'es/datos.json'),
    ('contenido/es/datos.json', 'es/datos.json'),
    ('  es/datos.json  ', 'es/datos.json'),
])
def test_normalizar_ruta(ruta, esperado):
    """Comprueba normalizar ruta con casos límite y el resultado esperado."""
    assert validar_contenido._normalizar_ruta(ruta) == esperado


# ---------------------------------------------------------------------------
# diccionario_plano
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('datos,esperado', [
    ({'a': '1', 'b': '2'}, {'a': '1', 'b': '2'}),
    ({}, {}),
    ({'textos': {'a': '1'}}, {'a': '1'}),
    ({'BYTE_IA_CA': {'hola': 'hola'}}, {'hola': 'hola'}),
    ({'a': 1}, None),                       # valores no cadena, sin envolver
    ({'a': {'b': 1}}, None),                # envuelto pero no plano
    ({'a': {'b': '1'}, 'c': {'d': '2'}}, None),  # dos globales
    ('no-dict', None),
    (None, None),
    ([], None),
])
def test_diccionario_plano(datos, esperado):
    """Comprueba diccionario plano con casos límite y el resultado esperado."""
    assert validar_contenido.diccionario_plano(datos) == esperado


# ---------------------------------------------------------------------------
# comprobar_examen (datos sintéticos)
# ---------------------------------------------------------------------------

def _examen(numero_preguntas=24, puntos_por_pregunta=1, bloques=('b1',), total=None):
    """Examen sintético coherente, salvo lo que cada prueba rompa después."""
    preguntas = [{'numero': indice + 1, 'bloque': bloques[indice % len(bloques)],
                  'puntos': puntos_por_pregunta} for indice in range(numero_preguntas)]
    return {
        'PREGUNTAS_DEL_EXAMEN': preguntas,
        'BLOQUES_DEL_EXAMEN': [{'id': bloque} for bloque in bloques],
        'DATOS_DEL_EXAMEN': {'puntos': numero_preguntas * puntos_por_pregunta
                             if total is None else total},
    }


def test_comprobar_examen_correcto():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(_examen(), informe)
    assert informe.fallos == []
    # Sin campo mision, la cobertura 1 a 15 avisa (no inventa preguntas).
    assert len(informe.avisos) == 1 and 'sin pregunta' in informe.avisos[0]


def test_comprobar_examen_ignora_datos_no_dict_o_sin_preguntas():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen('no-dict', informe)
    validar_contenido.comprobar_examen({}, informe)
    validar_contenido.comprobar_examen({'PREGUNTAS_DEL_EXAMEN': 'no-lista'}, informe)
    assert informe.fallos == [] and informe.avisos == []


def test_comprobar_examen_numeros_repetidos():
    datos = _examen()
    datos['PREGUNTAS_DEL_EXAMEN'][1]['numero'] = 1
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(datos, informe)
    assert any('números de pregunta repetidos' in fallo for fallo in informe.fallos)


def test_comprobar_examen_bloque_inexistente_y_bloques_repetidos():
    datos = _examen(bloques=('b1', 'b1'))
    datos['PREGUNTAS_DEL_EXAMEN'][0]['bloque'] = 'no-existe'
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(datos, informe)
    assert any('ids de bloque repetidos' in fallo for fallo in informe.fallos)
    assert any('apunta al bloque no-existe' in fallo for fallo in informe.fallos)


def test_comprobar_examen_sin_bloques_ni_datos():
    datos = _examen()
    del datos['BLOQUES_DEL_EXAMEN']
    del datos['DATOS_DEL_EXAMEN']
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(datos, informe)
    assert informe.fallos == []


def test_comprobar_examen_puntos_no_suman():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(_examen(total=999), informe)
    assert any('suman 24 puntos' in fallo for fallo in informe.fallos)


def test_comprobar_examen_numero_de_preguntas_distinto_avisa():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(_examen(numero_preguntas=3), informe)
    assert informe.fallos == []
    assert any('hay 3 preguntas' in aviso for aviso in informe.avisos)


def test_comprobar_examen_preguntas_no_dict_y_puntos_no_numericos():
    datos = {'PREGUNTAS_DEL_EXAMEN': ['rara', {'numero': 1, 'puntos': 'x'}],
             'BLOQUES_DEL_EXAMEN': ['rara', {'id': 'b1'}],
             'DATOS_DEL_EXAMEN': {'puntos': 0}}
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examen(datos, informe)
    # La pregunta dict apunta a bloque None (inexistente) y suma 0 == total.
    assert any('apunta al bloque None' in fallo for fallo in informe.fallos)
    assert not any('suman' in fallo for fallo in informe.fallos)


def test_constantes_de_claves_prohibidas():
    assert 'CLAVES_DEL_EXAMEN' in validar_contenido.CLAVES_PROHIBIDAS_GLOBALES
    assert 'correcta' in validar_contenido.CLAVES_PROHIBIDAS_EXAMEN
    assert validar_contenido.MENCIONES_PROHIBIDAS == ('CLAVES_DEL_EXAMEN', 'examen_claves')
    assert json.dumps(sorted(validar_contenido.ESQUEMAS_ESPERADOS))


# ---------------------------------------------------------------------------
# Cobertura ca: normalizar y clasificar sin traducción (QA-03)
# ---------------------------------------------------------------------------

@pytest.mark.parametrize('valor,esperado', [
    ('<div class="x">', 'markup-codigo'),
    ('"Inter", sans-serif', 'markup-codigo'),
    ('ByteModulos.registrar: falta id', 'markup-codigo'),
    ('123', 'codigo'),
    ('boton-primario boton', 'codigo'),
    (' texto con espacio inicial', 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'),
    ('empieza en minúscula', 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'),
    ('. Solo se puede una vez', 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'),
    ('3 estrellas de oro', 'trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'),
    ('Hola a todo el mundo', 'texto'),
])
def test_clasificar_sin_traduccion(valor, esperado):
    assert validar_contenido.clasificar_sin_traduccion(valor) == esperado


def test_normalizar_texto_colapsa_espacios():
    assert validar_contenido.normalizar_texto('  Hacer   el examen ') == 'Hacer el examen'


# ---------------------------------------------------------------------------
# Fase B: lista blanca HTML (SEG-02) y límites del validador mínimo
# ---------------------------------------------------------------------------

def test_html_contenido_permitido():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_html_contenido(
        {'a': '<p><strong>hola</strong></p>'}, 'x', informe, [0])
    assert informe.fallos == []


@pytest.mark.parametrize('html_malo', [
    '<script>alert(1)</script>',
    '<img src="x" onerror="alert(1)">',
    '<svg onload="alert(1)"></svg>',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="https://example.com/">x</a>',
    '<p style="color:red">x</p>',
    '<iframe src="x"></iframe>',
])
def test_html_contenido_rechaza_peligroso(html_malo):
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_html_contenido(html_malo, 'x', informe, [0])
    assert informe.fallos != []


def test_minimo_maximum_maxlength_maxitems():
    assert errores_de(5, {'maximum': 5}) == []
    assert errores_de(6, {'maximum': 5}) != []
    assert errores_de(5, {'exclusiveMaximum': 5}) != []
    assert errores_de('abc', {'maxLength': 3}) == []
    assert errores_de([1, 2, 3], {'maxItems': 2}) != []


def test_examen_cobertura_completa_sin_aviso():
    informe = validar_contenido.Informe()
    preguntas = [{'numero': n, 'bloque': 1, 'puntos': 0, 'mision': n}
                 for n in range(1, 16)]
    preguntas += [{'numero': 16 + i, 'bloque': 1, 'puntos': 0, 'mision': 1}
                  for i in range(8)]
    validar_contenido.comprobar_examen(
        {'PREGUNTAS_DEL_EXAMEN': preguntas,
         'BLOQUES_DEL_EXAMEN': [{'id': 1}],
         'DATOS_DEL_EXAMEN': {'puntos': 0}}, informe)
    assert informe.fallos == []
    assert not any('sin pregunta' in a for a in informe.avisos)


# ---------------------------------------------------------------------------
# Huella y comprobar_examenes_bloque (banco público sin clave en claro)
# ---------------------------------------------------------------------------

def _pregunta_bloque(texto_correcto='bien', opciones=('bien', 'mal', 'regular', 'peor'),
                     mision=1, enunciado='¿Pregunta?'):
    """Pregunta de bloque de ejemplo con su huella calculada."""
    return {'mision': mision, 'tipo': 'test', 'enunciado': enunciado,
            'opciones': list(opciones),
            'huella': validar_contenido.huella_respuesta_correcta(mision, enunciado, texto_correcto),
            'explicacion': 'Porque sí.', 'imagen': ''}


def test_huella_respuesta_correcta_estable_y_normaliza():
    huella = validar_contenido.huella_respuesta_correcta(4, '¿Qué haces?', 'Parar y contarlo.')
    assert len(huella) == 16 and all(c in '0123456789abcdef' for c in huella)
    # Mayúsculas y espacios no cambian la huella; las tildes sí cuentan.
    assert huella == validar_contenido.huella_respuesta_correcta(4, '  ¿QUÉ   HACES? ', 'parar y contarlo.')
    assert huella != validar_contenido.huella_respuesta_correcta(4, '¿Qué haces?', 'Parar y contarlo sin tilde en qué')


def test_comprobar_examenes_bloque_correcto_y_vf():
    vf = {'mision': 2, 'tipo': 'vf', 'enunciado': 'Es cierto.',
          'huella': validar_contenido.huella_respuesta_correcta(2, 'Es cierto.', 'Verdadero'),
          'explicacion': 'Sí.', 'imagen': ''}
    datos = {'EXAMENES_DE_BLOQUE': {'1': [_pregunta_bloque(), vf]}}
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examenes_bloque(datos, informe)
    assert informe.fallos == []


def test_comprobar_examenes_bloque_rechaza_sin_huella_y_huella_que_no_coincide():
    sin_huella = _pregunta_bloque()
    del sin_huella['huella']
    editada = _pregunta_bloque()
    editada['opciones'][0] = 'texto editado sin recalcular'
    datos = {'EXAMENES_DE_BLOQUE': {'1': [sin_huella, editada]}}
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examenes_bloque(datos, informe)
    assert any('falta «huella» válida' in fallo for fallo in informe.fallos)
    assert any('0 opciones coinciden' in fallo for fallo in informe.fallos)


def test_comprobar_examenes_bloque_rechaza_patron_opciones_0():
    # 20 preguntas con la correcta siempre en la posición 0: patrón fijo.
    preguntas = [_pregunta_bloque(enunciado='¿Pregunta %d?' % i) for i in range(20)]
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examenes_bloque({'EXAMENES_DE_BLOQUE': {'1': preguntas}}, informe)
    assert any('patrón fijo' in fallo for fallo in informe.fallos)


def test_comprobar_examenes_bloque_ignora_no_dict_y_exige_banco():
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examenes_bloque('no-dict', informe)
    assert informe.fallos == []
    validar_contenido.comprobar_examenes_bloque({}, informe)
    assert any('falta EXAMENES_DE_BLOQUE' in fallo for fallo in informe.fallos)


def test_comprobar_examenes_bloque_rechaza_estructuras_invalidas():
    sin_opciones = _pregunta_bloque()
    sin_opciones['opciones'] = 'no-es-lista'
    repetidas = _pregunta_bloque(opciones=('bien', 'BIEN', 'mal', 'peor'))
    datos = {'EXAMENES_DE_BLOQUE': {'1': 'no-es-lista',
                                    '2': ['no-es-objeto', sin_opciones, repetidas]}}
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_examenes_bloque(datos, informe)
    assert any('no es una lista' in fallo for fallo in informe.fallos)
    assert any('no es un objeto' in fallo for fallo in informe.fallos)
    assert any('debe ser una lista de textos' in fallo for fallo in informe.fallos)
    assert any('opciones repetidas' in fallo for fallo in informe.fallos)
