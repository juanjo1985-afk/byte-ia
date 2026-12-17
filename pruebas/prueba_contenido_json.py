# -*- coding: utf-8 -*-
"""QA estático del contenido JSON (contenido/) y de su validador.

Comprueba, sin navegador:

1. Que existen los cinco esquemas de contenido/esquemas/ y son JSON Schema
   draft 2020-12 válidos.
2. Que herramientas/validar_contenido.py acepta un contenido sintético
   completo y rechaza (salida != 0) cada corrupción: falta un archivo,
   aparece CLAVES_DEL_EXAMEN, una pregunta del examen lleva «correcta», un
   texto es no está cubierto por el diccionario ca (con
   --estricto-traducciones; por defecto es aviso) y un JSON está roto.
   También que funciona con el validador interno mínimo (--sin-jsonschema).
3. El contenido real: el validador debe salir con 0 y la estructura mínima
   debe cumplirse (42 misiones en es/datos.json listaMisiones, 24 preguntas
   en es/examen.json, diccionario ca con más de 5000 claves). Si contenido/
   aún no existe o está incompleto, estas pruebas FALLAN diciendo qué falta:
   no hay PASS ficticio sobre una migración a medias.

Uso: python3 pruebas/prueba_contenido_json.py
"""
import copy
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import RAIZ, prueba, aviso, resumen

CONTENIDO = RAIZ / 'contenido'
VALIDADOR = RAIZ / 'herramientas' / 'validar_contenido.py'
ESQUEMAS = ['manifiesto.schema.json', 'datos-globales.schema.json',
            'textos.schema.json', 'traducciones-ca.schema.json',
            'examen.schema.json']


def ejecutar_validador(contenido=None, *opciones):
    """Definición «ejecutar validador» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    comando = [sys.executable, str(VALIDADOR)]
    if contenido is not None:
        comando += ['--contenido', str(contenido)]
    comando += list(opciones)
    resultado = subprocess.run(comando, capture_output=True, text=True)
    return resultado.returncode, resultado.stdout + resultado.stderr


def leer_json_real(relativo):
    """Definición «leer json real» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    ruta = CONTENIDO / relativo
    if not ruta.is_file():
        return None
    try:
        return json.loads(ruta.read_text(encoding='utf-8-sig'))
    except (OSError, json.JSONDecodeError):
        return None


def diccionario_plano(datos):
    """Plano o envuelto en su global ({\"BYTE_IA_CA\": {...}}) -> dict o None."""
    if not isinstance(datos, dict):
        return None
    if all(isinstance(v, str) for v in datos.values()):
        return datos
    if len(datos) == 1:
        unico = next(iter(datos.values()))
        if isinstance(unico, dict) and all(isinstance(v, str) for v in unico.values()):
            return unico
    return None


# ---------------------------------------------------------------------------
# Contenido sintético completo y mínimo para probar el validador
# ---------------------------------------------------------------------------

def contenido_sintetico(base):
    """Crea en base/ un contenido/ completo y válido (copia los esquemas
    reales) y devuelve el dict {ruta relativa: datos} para poder corromperlo."""
    (base / 'es').mkdir(parents=True)
    (base / 'ca').mkdir(parents=True)
    shutil.copytree(CONTENIDO / 'esquemas', base / 'esquemas')
    examen = {
        'DATOS_DEL_EXAMEN': {'titulo': 'Examen de prueba', 'minutos': 45,
                             'puntos': 1, 'formato': 'byte-ia-examen',
                             'version': 2},
        'MAXIMO_TEXTO': 4000,
        'BLOQUES_DEL_EXAMEN': [
            {'id': 1, 'titulo': 'Bloque 1', 'misiones': 'Misiones 1 a 4'}],
        'PREGUNTAS_DEL_EXAMEN': [
            {'numero': 1, 'bloque': 1, 'tipo': 'test', 'puntos': 0.5,
             'enunciado': '¿Pregunta de prueba?',
             'opciones': ['Una', 'Otra']},
            {'numero': 2, 'bloque': 1, 'tipo': 'escrita', 'puntos': 0.5,
             'enunciado': 'Explica algo.',
             'campos': [{'id': 'r', 'etiqueta': 'Tu respuesta'}]},
        ],
    }
    archivos = {
        'manifiesto.json': {
            'version': 1, 'idiomaBase': 'es', 'idiomas': ['es', 'ca'],
            'archivos': [
                {'ruta': 'es/datos.json', 'idioma': 'es', 'tipo': 'datos',
                 'globales': ['listaMisiones']},
                'es/examenes-bloque.json', 'es/examen.json', 'es/frases.json',
                'es/chat.json', 'es/herramientas.json',
                'es/modulo-ai-herramientas.json', 'es/imagenes-video.json',
                'es/motores.json', 'es/textos.json', 'ca/traducciones.json',
            ],
        },
        'es/datos.json': {'listaMisiones': [{'numero': 1, 'titulo': 'Prueba'}],
                          'TOTAL_MISIONES': 42},
        'es/examenes-bloque.json': {'EXAMENES_DE_BLOQUE': {}},
        'es/examen.json': examen,
        'es/frases.json': {'frasesDeByte': ['Hola']},
        'es/chat.json': {'PANTALLAS_DE_BYTE': []},
        'es/herramientas.json': {'PESTANAS_DE_HERRAMIENTAS': []},
        'es/modulo-ai-herramientas.json': {'MODULO_AI_HERRAMIENTAS': {}},
        'es/imagenes-video.json': {'COLORES_DE_ILUSTRACION': {}},
        'es/motores.json': {'TEXTOS_PERMISO_IA': {}},
        'es/textos.json': {'saludo': 'Hola, Byte', 'despedida': 'Hasta luego'},
        'ca/traducciones.json': {'Hola, Byte': 'Hola, Byte',
                                 'Hasta luego': 'Fins després'},
    }
    for relativo, datos in archivos.items():
        escribir(base, relativo, datos)
    return archivos


def escribir(base, relativo, datos):
    """Definición «escribir» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    ruta = base / relativo
    ruta.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(datos, str):
        ruta.write_text(datos, encoding='utf-8')
    else:
        ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2),
                        encoding='utf-8')


def probar_validador_con_sintetico():
    """Probar validador con sintetico."""
    print('\nVALIDADOR CON CONTENIDO SINTÉTICO')
    if not (CONTENIDO / 'esquemas').is_dir():
        prueba('existe contenido/esquemas/ para copiar al sintético', False,
               'falta contenido/esquemas/')
        return
    with tempfile.TemporaryDirectory(prefix='byte-ia-contenido-') as temporal:
        base = Path(temporal) / 'contenido'
        archivos = contenido_sintetico(base)

        codigo, salida = ejecutar_validador(base)
        prueba('contenido sintético completo: validador sale con 0',
               codigo == 0, salida[-500:])
        prueba('contenido sintético completo: resultado VÁLIDO',
               'RESULTADO: VÁLIDO' in salida, salida[-300:])

        codigo, salida = ejecutar_validador(base, '--sin-jsonschema')
        prueba('fallback sin jsonschema: sale con 0 y lo anuncia',
               codigo == 0 and 'validador interno mínimo' in salida,
               salida[-500:])

        # Falta un archivo: debe decirlo y salir != 0 (no PASS ficticio)
        (base / 'es' / 'frases.json').unlink()
        codigo, salida = ejecutar_validador(base)
        prueba('falta es/frases.json: sale != 0 y dice FALTA/INCOMPLETO',
               codigo != 0 and 'FALTA' in salida and 'INCOMPLETO' in salida,
               salida[-500:])
        escribir(base, 'es/frases.json', archivos['es/frases.json'])

        # Clave docente en un archivo de datos
        corrupto = copy.deepcopy(archivos['es/datos.json'])
        corrupto['CLAVES_DEL_EXAMEN'] = {'1': {'correcta': 0}}
        escribir(base, 'es/datos.json', corrupto)
        codigo, salida = ejecutar_validador(base)
        prueba('CLAVES_DEL_EXAMEN en es/datos.json: sale != 0',
               codigo != 0 and 'CLAVES_DEL_EXAMEN' in salida, salida[-500:])
        escribir(base, 'es/datos.json', archivos['es/datos.json'])

        # Respuesta correcta dentro de una pregunta del examen
        corrupto = copy.deepcopy(archivos['es/examen.json'])
        corrupto['PREGUNTAS_DEL_EXAMEN'][0]['correcta'] = 0
        escribir(base, 'es/examen.json', corrupto)
        codigo, salida = ejecutar_validador(base)
        prueba('«correcta» en una pregunta de es/examen.json: sale != 0',
               codigo != 0 and 'correcta' in salida, salida[-500:])
        codigo, salida = ejecutar_validador(base, '--sin-jsonschema')
        prueba('«correcta» en el examen también cae con el fallback',
               codigo != 0, salida[-500:])
        escribir(base, 'es/examen.json', archivos['es/examen.json'])

        # Texto es sin traducción ca: aviso por defecto (textos.json real
        # lleva fragmentos HTML/SVG que no van al diccionario ca), fallo
        # con --estricto-traducciones
        corrupto = dict(archivos['es/textos.json'])
        corrupto['nuevo'] = 'Texto sin traducir'
        escribir(base, 'es/textos.json', corrupto)
        codigo, salida = ejecutar_validador(base)
        # Texto visible sin traducción ca: fallo siempre (QA-03), no aviso.
        prueba('texto visible es sin cubrir en ca: fallo, sale != 0',
               codigo != 0 and 'textos visibles sin traducción ca' in salida, salida[-500:])
        codigo, salida = ejecutar_validador(base, '--estricto-traducciones')
        prueba('texto visible es sin cubrir con --estricto-traducciones: sale != 0',
               codigo != 0 and 'sin traducción ca' in salida, salida[-500:])
        escribir(base, 'es/textos.json', archivos['es/textos.json'])

        # JSON roto
        escribir(base, 'es/chat.json', '{"PANTALLAS_DE_BYTE": [}')
        codigo, salida = ejecutar_validador(base)
        prueba('JSON roto en es/chat.json: sale != 0',
               codigo != 0 and 'JSON no válido' in salida, salida[-500:])
        escribir(base, 'es/chat.json', archivos['es/chat.json'])

        # Manifiesto que apunta a un archivo inexistente
        corrupto = copy.deepcopy(archivos['manifiesto.json'])
        corrupto['archivos'].append('es/no-existe.json')
        escribir(base, 'manifiesto.json', corrupto)
        codigo, salida = ejecutar_validador(base)
        prueba('manifiesto con ruta inexistente: sale != 0',
               codigo != 0 and 'no-existe.json' in salida, salida[-500:])
        escribir(base, 'manifiesto.json', archivos['manifiesto.json'])

        # Y tras restaurar todo, vuelve a pasar
        codigo, salida = ejecutar_validador(base)
        prueba('contenido sintético restaurado: vuelve a salir con 0',
               codigo == 0, salida[-500:])


# ---------------------------------------------------------------------------
# Contenido real
# ---------------------------------------------------------------------------

def probar_esquemas():
    """Definición «probar esquemas» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    print('\nESQUEMAS')
    try:
        import jsonschema
    except ImportError:
        jsonschema = None
        aviso('jsonschema no está instalado: los esquemas se comprueban '
              'solo como JSON draft 2020-12')
    for nombre in ESQUEMAS:
        ruta = CONTENIDO / 'esquemas' / nombre
        prueba('existe contenido/esquemas/' + nombre, ruta.is_file(),
               'falta ' + str(ruta))
        if not ruta.is_file():
            continue
        try:
            esquema = json.loads(ruta.read_text(encoding='utf-8-sig'))
        except (OSError, json.JSONDecodeError) as error:
            prueba(nombre + ' es JSON válido', False, error)
            continue
        prueba(nombre + ' declara draft 2020-12',
               esquema.get('$schema')
               == 'https://json-schema.org/draft/2020-12/schema',
               esquema.get('$schema'))
        if jsonschema is not None:
            try:
                jsonschema.Draft202012Validator.check_schema(esquema)
                prueba(nombre + ' es un esquema válido (check_schema)', True)
            except Exception as error:
                prueba(nombre + ' es un esquema válido (check_schema)',
                       False, error)


def probar_contenido_real():
    """Definición «probar contenido real» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    print('\nCONTENIDO REAL (contenido/)')
    prueba('existe la carpeta contenido/', CONTENIDO.is_dir(),
           'la migración a JSON aún no ha creado contenido/')
    prueba('existe herramientas/validar_contenido.py', VALIDADOR.is_file())

    if VALIDADOR.is_file():
        codigo, salida = ejecutar_validador()
        print('\n'.join('  | ' + linea for linea in salida.splitlines()))
        prueba('el validador sobre contenido/ real sale con 0',
               codigo == 0,
               'código %d; ver la salida del validador arriba' % codigo)

    datos = leer_json_real('es/datos.json')
    if datos is None:
        prueba('es/datos.json existe y es JSON válido', False,
               'falta contenido/es/datos.json o no se puede leer: no se '
               'pueden comprobar las 42 misiones')
    else:
        misiones = datos.get('listaMisiones') if isinstance(datos, dict) else None
        prueba('es/datos.json tiene listaMisiones con 42 misiones',
               isinstance(misiones, list) and len(misiones) == 42,
               'listaMisiones: %s' % (
                   len(misiones) if isinstance(misiones, list)
                   else type(misiones).__name__))

    examen = leer_json_real('es/examen.json')
    if examen is None:
        prueba('es/examen.json existe y es JSON válido', False,
               'falta contenido/es/examen.json o no se puede leer: no se '
               'pueden comprobar las 24 preguntas')
    else:
        preguntas = (examen.get('PREGUNTAS_DEL_EXAMEN')
                     if isinstance(examen, dict) else None)
        prueba('es/examen.json tiene 24 preguntas (PREGUNTAS_DEL_EXAMEN)',
               isinstance(preguntas, list) and len(preguntas) == 24,
               'preguntas: %s' % (
                   len(preguntas) if isinstance(preguntas, list)
                   else type(preguntas).__name__))
        if isinstance(preguntas, list):
            numeros = [p.get('numero') for p in preguntas
                       if isinstance(p, dict)]
            prueba('los números de pregunta son únicos y van de 1 a 24',
                   sorted(numeros) == list(range(1, 25)), numeros)
            prueba('el examen final cubre las misiones 1 a 15',
                   {p.get('mision') for p in preguntas if isinstance(p, dict)} >= set(range(1, 16)),
                   sorted({p.get('mision') for p in preguntas if isinstance(p, dict)}))
            prueba('ninguna pregunta lleva campos de clave docente',
                   not any(clave in pregunta for pregunta in preguntas
                           if isinstance(pregunta, dict)
                           for clave in ('correcta', 'criterios', 'modelo',
                                         'respuestaCorrecta')))

    bloque = leer_json_real('es/examenes-bloque.json')
    banco = bloque.get('EXAMENES_DE_BLOQUE') if isinstance(bloque, dict) else None
    if not isinstance(banco, dict):
        prueba('es/examenes-bloque.json tiene EXAMENES_DE_BLOQUE', False, type(banco).__name__)
    else:
        preguntas_bloque = [p for lista in banco.values() if isinstance(lista, list)
                            for p in lista if isinstance(p, dict)]
        prueba('el banco de bloque no lleva «correcta» en claro y toda pregunta lleva huella',
               bool(preguntas_bloque)
               and not any('correcta' in p for p in preguntas_bloque)
               and all(isinstance(p.get('huella'), str) and len(p['huella']) == 16
                       for p in preguntas_bloque),
               '%d preguntas' % len(preguntas_bloque))

    traducciones = diccionario_plano(leer_json_real('ca/traducciones.json'))
    if traducciones is None:
        prueba('ca/traducciones.json existe y es un diccionario es->ca',
               False,
               'falta contenido/ca/traducciones.json o no es un diccionario '
               'texto es -> texto ca')
    else:
        prueba('el diccionario ca tiene más de 5000 claves',
               len(traducciones) > 5000, len(traducciones))

    textos = diccionario_plano(leer_json_real('es/textos.json'))
    if textos is not None and not textos:
        aviso('es/textos.json está vacío ({}): cobertura ca vacua hasta que '
              'se extraigan los textos')


def main():
    """Definición «main» de prueba contenido json: cumple su papel en la suite y se describe en el código que la usa."""
    print('\nCONTENIDO JSON DE BYTE IA')
    probar_esquemas()
    probar_validador_con_sintetico()
    probar_contenido_real()
    return 0 if resumen('CONTENIDO JSON') else 1


if __name__ == '__main__':
    sys.exit(main())
