# -*- coding: utf-8 -*-
"""Tests del principal()/línea de comandos de validar_contenido.py con contenido sintético.

Se construye una carpeta contenido/ completa y válida en tmp_path y luego
se rompe una cosa cada vez. Siempre --sin-jsonschema para determinismo.
"""
import json

import pytest

import validar_contenido
from ayudas import ejecutar_como_principal, escribir

BORRADOR = 'https://json-schema.org/draft/2020-12/schema'


def _examen_valido():
    """Examen coherente de 23 preguntas de 1 punto en un solo bloque."""
    return {
        'PREGUNTAS_DEL_EXAMEN': [
            {'numero': i + 1, 'bloque': 'b1', 'puntos': 1} for i in range(23)],
        'BLOQUES_DEL_EXAMEN': [{'id': 'b1'}],
        'DATOS_DEL_EXAMEN': {'puntos': 23},
    }


def crear_contenido(tmp_path, cambios=None, omitir=()):
    """contenido/ sintético completo y válido; `cambios` pisa archivos
    (valor dict/lista -> JSON, str -> texto crudo) y `omitir` los borra."""
    contenido = tmp_path / 'contenido'
    archivos = {}
    for nombre in validar_contenido.ESQUEMAS_ESPERADOS:
        archivos['esquemas/' + nombre] = {'$schema': BORRADOR,
                                          'type': 'object'}
    for relativo in validar_contenido.ESPERADOS:
        if relativo == 'manifiesto.json':
            archivos[relativo] = {'archivos': [
                r for r in validar_contenido.ESPERADOS if r != 'manifiesto.json']}
        elif relativo == 'es/textos.json':
            archivos[relativo] = {'hola': 'Hola'}
        elif relativo == 'ca/traducciones.json':
            archivos[relativo] = {'hola': 'Hola'}
        elif relativo == 'es/examen.json':
            archivos[relativo] = _examen_valido()
        elif relativo == 'es/examenes-bloque.json':
            # Banco válido sin clave en claro: 4 preguntas, correcta en cada posición
            preguntas = []
            for posicion in range(4):
                opciones = ['mal %d' % i for i in range(4)]
                opciones[posicion] = 'bien'
                enunciado = '¿Pregunta %d?' % posicion
                preguntas.append({
                    'mision': 1, 'tipo': 'test', 'enunciado': enunciado,
                    'opciones': opciones,
                    'huella': validar_contenido.huella_respuesta_correcta(1, enunciado, 'bien'),
                    'explicacion': 'Porque sí.', 'imagen': ''})
            archivos[relativo] = {'PREGUNTAS_POR_EXAMEN': 8,
                                  'ACIERTOS_PARA_APROBAR': 6,
                                  'EXAMENES_DE_BLOQUE': {'1': preguntas}}
        else:
            nombre_global = 'GLOBAL_' + relativo.replace('/', '_').replace(
                '.json', '').replace('-', '_').upper()
            archivos[relativo] = {nombre_global: {}}
    archivos.update(cambios or {})
    for relativo, datos in archivos.items():
        if relativo in omitir:
            continue
        texto = datos if isinstance(datos, str) else json.dumps(datos)
        escribir(contenido / relativo, texto)
    return contenido


def ejecutar(contenido, *extra):
    """Ejecuta principal() sobre la carpeta sintética, siempre sin jsonschema."""
    return validar_contenido.principal(['--contenido', str(contenido), '--sin-jsonschema',
                    *extra])


def test_principal_contenido_valido(tmp_path, capsys):
    contenido = crear_contenido(tmp_path)
    assert ejecutar(contenido) == 0
    salida = capsys.readouterr().out
    assert 'RESULTADO: VÁLIDO' in salida
    assert 'FALLOS: 0' in salida
    assert 'cubre 1 de 1 textos' in salida
    assert 'lista los %d archivos esperados' % (len(validar_contenido.ESPERADOS) - 1) in salida


def test_principal_carpeta_inexistente(tmp_path, capsys):
    assert ejecutar(tmp_path / 'no-existe') == 1
    salida = capsys.readouterr().out
    assert 'INCOMPLETO' in salida
    assert 'RESULTADO: NO VÁLIDO' in salida


def test_principal_carpeta_inexistente_permitir_faltantes(tmp_path, capsys):
    assert ejecutar(tmp_path / 'no-existe', '--permitir-faltantes') == 0
    salida = capsys.readouterr().out
    assert 'RESULTADO: INCOMPLETO' in salida
    assert 'no es un PASS completo' in salida


def test_principal_carpeta_vacia(tmp_path):
    contenido = tmp_path / 'contenido'
    contenido.mkdir()
    assert ejecutar(contenido) == 1
    assert ejecutar(contenido, '--permitir-faltantes') == 0


def test_principal_falta_un_archivo_esperado(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, omitir={'es/frases.json'})
    assert ejecutar(contenido) == 1
    assert 'es/frases.json no existe todavía' in capsys.readouterr().out


def test_principal_esquema_con_schema_incorrecto(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'esquemas/textos.schema.json': {'$schema': 'otro', 'type': 'object'}})
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'esquemas/textos.schema.json: $schema no es draft 2020-12' in salida
    # Sin esquema válido, el archivo queda sin validar contra esquema (aviso).
    assert 'es/textos.json no se valida contra esquema' in salida


def test_principal_esquema_json_roto(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'esquemas/textos.schema.json': '{roto'})
    assert ejecutar(contenido) == 1
    assert 'esquemas/textos.schema.json: JSON no válido' in (
        capsys.readouterr().out)


def test_principal_archivo_extra_no_esperado(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'es/extra.json': {'GLOBAL_EXTRA': {}},
        'ca/textos.json': {'hola': 'Hola'},
        'textos.json': {'hola': 'Hola'},
        'fr/examen.json': {},
    })
    assert ejecutar(contenido) == 0
    salida = capsys.readouterr().out
    assert 'es/extra.json no es un archivo esperado' in salida
    assert 'ca/textos.json cumple esquemas/textos.schema.json' in salida
    assert 'fr/examen.json cumple esquemas/examen.schema.json' in salida


def test_principal_mencion_prohibida_en_contenido(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'es/datos.json': {'GLOBAL': 'CLAVES_DEL_EXAMEN'}})
    assert ejecutar(contenido) == 1
    assert 'contiene «CLAVES_DEL_EXAMEN»' in capsys.readouterr().out


def test_principal_clave_prohibida_global_y_de_examen(tmp_path, capsys):
    examen = _examen_valido()
    examen['PREGUNTAS_DEL_EXAMEN'][0]['correcta'] = 'a'
    contenido = crear_contenido(tmp_path, cambios={
        'es/datos.json': {'anidado': {'examen_claves': {}}},
        'es/examen.json': examen,
    })
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'clave docente/prohibida en es/datos.json.anidado.examen_claves' \
        in salida
    assert 'PREGUNTAS_DEL_EXAMEN[0].correcta' in salida


def test_principal_raiz_no_objeto_y_json_roto(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'es/frases.json': [1, 2],
        'es/chat.json': '{roto',
    })
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'es/frases.json: la raíz debe ser un objeto JSON' in salida
    assert 'es/chat.json: JSON no válido' in salida


def test_principal_no_cumple_esquema(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'esquemas/textos.schema.json': {
            '$schema': BORRADOR, 'type': 'object',
            'required': ['imprescindible']},
    })
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'es/textos.json no cumple esquemas/textos.schema.json' in salida
    assert 'imprescindible' in salida


def test_principal_manifiesto_sin_lista_reconocida(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={'manifiesto.json': {}})
    assert ejecutar(contenido) == 0
    assert 'no lista archivos en una forma reconocida' in (
        capsys.readouterr().out)


def test_principal_manifiesto_ruta_fuera_e_inexistente(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'manifiesto.json': {'archivos': ['../fuera.json', 'es/no-esta.json',
                                        'contenido/es/datos.json']}})
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert "lista '../fuera.json', fuera de contenido/" in salida
    assert "lista 'es/no-esta.json' pero no existe" in salida
    # Y avisa de los esperados que no lista.
    assert 'manifiesto.json no lista:' in salida


def test_principal_manifiesto_no_es_objeto(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={'manifiesto.json': [1]})
    assert ejecutar(contenido) == 1
    assert 'manifiesto.json: la raíz debe ser un objeto' in (
        capsys.readouterr().out)


def test_principal_global_duplicado_entre_archivos(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'es/datos.json': {'MISMO_GLOBAL': {}},
        'es/frases.json': {'MISMO_GLOBAL': {}},
    })
    assert ejecutar(contenido) == 0  # es aviso, no fallo
    assert 'el global MISMO_GLOBAL está en es/datos.json y en ' \
           'es/frases.json' in capsys.readouterr().out


def test_principal_textos_vacio_y_texto_vacio(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={'es/textos.json': {}})
    assert ejecutar(contenido) == 0
    assert 'es/textos.json está vacío' in capsys.readouterr().out

    contenido2 = crear_contenido(tmp_path / 'otro', cambios={
        'es/textos.json': {'hola': 'Hola', 'vacio': ''},
        'ca/traducciones.json': {'hola': 'Hola', 'vacio': ''},
    })
    assert ejecutar(contenido2) == 0
    assert '1 textos vacíos (vacio)' in capsys.readouterr().out


def test_principal_cobertura_ca_incompleta_aviso_y_estricto(tmp_path, capsys):
    # Fragmento de markup sin cubrir: aviso clasificado; en estricto, fallo.
    cambios = {'es/textos.json': {'hola': 'Hola', 'markup': '<div class="x">'},
               'ca/traducciones.json': {'Hola': 'Hola'}}  # cubre por valor
    contenido = crear_contenido(tmp_path, cambios=cambios)
    assert ejecutar(contenido) == 0
    salida = capsys.readouterr().out
    assert 'cubre 1 de 2 textos' in salida
    assert 'clasificados como markup/código/fragmento: 1' in salida
    assert ejecutar(contenido, '--estricto-traducciones') == 1


def test_principal_texto_visible_sin_traduccion_ca_es_fallo(tmp_path, capsys):
    cambios = {'es/textos.json': {'saludo': 'Hola a todo el mundo'},
               'ca/traducciones.json': {}}
    contenido = crear_contenido(tmp_path, cambios=cambios)
    assert ejecutar(contenido) == 1
    assert 'textos visibles sin traducción ca: saludo' in capsys.readouterr().out


def test_principal_cobertura_ca_muchos_sin_cubrir(tmp_path, capsys):
    textos = {'clave%02d' % i: 'Texto %d' % i for i in range(15)}
    contenido = crear_contenido(tmp_path, cambios={
        'es/textos.json': textos, 'ca/traducciones.json': {}})
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'cubre 0 de 15 textos' in salida
    assert 'textos visibles sin traducción ca: clave00' in salida


def test_principal_cobertura_no_comprobada_textos_no_planos(tmp_path, capsys):
    contenido = crear_contenido(tmp_path, cambios={
        'es/textos.json': {'anidado': {'a': 1}}})
    assert ejecutar(contenido) == 0
    assert 'cobertura ca no comprobada' in capsys.readouterr().out


def test_principal_cobertura_no_comprobada_sin_traducciones(tmp_path, capsys):
    # El manifiesto tampoco lo lista: si lo listara, sería fallo (lista un
    # archivo inexistente) y no solo faltante permitido.
    manifiesto = {'archivos': [r for r in validar_contenido.ESPERADOS
                               if r not in ('manifiesto.json',
                                            'ca/traducciones.json')]}
    contenido = crear_contenido(
        tmp_path, cambios={'manifiesto.json': manifiesto},
        omitir={'ca/traducciones.json'})
    assert ejecutar(contenido, '--permitir-faltantes') == 0
    assert 'cobertura ca no comprobada' in capsys.readouterr().out


def test_principal_archivo_ilegible_no_rompe(tmp_path, monkeypatch, capsys):
    # leer_json devuelve (None, None) si no puede leer el archivo (permiso,
    # codificación...): principal debe registrarlo y seguir, no explotar. Se
    # simula con un mock porque como root un chmod 000 seguiría legible.
    contenido = crear_contenido(tmp_path)
    leer_json_real = validar_contenido.leer_json

    def leer_json_con_fallo(ruta, informe, etiqueta):
        """Simula un archivo ilegible solo para es/chat.json."""
        if etiqueta == 'es/chat.json':
            informe.fallo('%s: no se puede leer (simulado)' % etiqueta)
            return None, None
        return leer_json_real(ruta, informe, etiqueta)

    monkeypatch.setattr(validar_contenido, 'leer_json', leer_json_con_fallo)
    assert ejecutar(contenido) == 1
    salida = capsys.readouterr().out
    assert 'es/chat.json: no se puede leer (simulado)' in salida
    assert 'RESULTADO: NO VÁLIDO' in salida


def test_principal_examen_incoherente(tmp_path, capsys):
    examen = _examen_valido()
    examen['DATOS_DEL_EXAMEN']['puntos'] = 999
    contenido = crear_contenido(tmp_path, cambios={'es/examen.json': examen})
    assert ejecutar(contenido) == 1
    assert 'las preguntas suman 23 puntos' in capsys.readouterr().out


@pytest.mark.parametrize('faltantes,fallos,esperado,marca', [
    ([], [], 0, 'RESULTADO: VÁLIDO'),
    (['x'], [], 0, 'RESULTADO: INCOMPLETO'),
    ([], ['y'], 1, 'RESULTADO: NO VÁLIDO'),
    (['x'], ['y'], 1, 'RESULTADO: NO VÁLIDO'),
])
def test_resumen(faltantes, fallos, esperado, marca, capsys):
    """Comprueba resumen con casos límite y el resultado esperado."""
    informe = validar_contenido.Informe()
    informe.faltantes = faltantes
    informe.fallos = fallos
    assert validar_contenido._resumen(informe) == esperado
    assert marca in capsys.readouterr().out


def test_como_programa_main_valido_e_invalido(tmp_path, monkeypatch):
    contenido = crear_contenido(tmp_path)
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('validar_contenido', tmp_path,
                           ['validar_contenido.py', '--contenido',
                            str(contenido), '--sin-jsonschema'], monkeypatch)
    assert salida.value.code == 0

    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('validar_contenido', tmp_path,
                           ['validar_contenido.py', '--contenido',
                            str(tmp_path / 'no-existe')], monkeypatch)
    assert salida.value.code == 1


def test_como_programa_argumento_desconocido_sale_con_2(tmp_path, monkeypatch):
    with pytest.raises(SystemExit) as salida:
        ejecutar_como_principal('validar_contenido', tmp_path,
                           ['validar_contenido.py', '--no-existe'],
                           monkeypatch)
    assert salida.value.code == 2
