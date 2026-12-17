# -*- coding: utf-8 -*-
"""QA estático: módulo JSON de las 42 misiones + coherencia con el motor."""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import RAIZ, prueba, aviso, resumen

MOD = RAIZ / 'modulos' / 'ai-criterio'
MISIONES_DIR = MOD / 'datos' / 'misiones'
TIPOS_OK = {
    'tarjetas', 'elecciones', 'taller', 'caza', 'laboratorio',
    'custom-mision-10', 'pendiente-migracion'
}


def main():
    """Definición «main» de prueba modulo json misiones: cumple su papel en la suite y se describe en el código que la usa."""
    print('\nJSON DEL MÓDULO ai-criterio')

    prueba('existe modulo.json', (MOD / 'modulo.json').is_file())
    prueba('existe esquema', (MOD / 'esquemas' / 'modulo-conocimiento.schema.json').is_file())
    prueba('existe etapas.json', (MOD / 'datos' / 'etapas.json').is_file())
    prueba('existe indice de misiones', (MISIONES_DIR / 'indice.json').is_file())
    prueba('existe glosario-indice', (MOD / 'datos' / 'glosario-indice.json').is_file())

    modulo = json.loads((MOD / 'modulo.json').read_text(encoding='utf-8'))
    indice = json.loads((MISIONES_DIR / 'indice.json').read_text(encoding='utf-8'))
    etapas = json.loads((MOD / 'datos' / 'etapas.json').read_text(encoding='utf-8'))

    prueba('modulo.id es ai-criterio', modulo.get('id') == 'ai-criterio')
    prueba('totalMisiones es 42', modulo.get('totalMisiones') == 42)
    prueba('índice tiene 42 entradas', len(indice.get('misiones') or []) == 42)
    prueba('etapas tiene 15', len(etapas.get('etapas') or []) == 15)

    print('\nARCHIVOS mision-XX.json')
    faltan = []
    tipos = {}
    sin_teoria = []
    teoria_corta = []
    for n in range(1, 43):
        path = MISIONES_DIR / ('mision-%02d.json' % n)
        if not path.is_file():
            faltan.append(n)
            continue
        datos = json.loads(path.read_text(encoding='utf-8'))
        prueba('mision-%02d.json tiene numero correcto' % n, datos.get('numero') == n, datos.get('numero'))
        prueba('mision-%02d.json tiene titulo' % n, bool(datos.get('titulo')))
        prueba('mision-%02d.json tiene etapa' % n, isinstance(datos.get('etapa'), int) and 1 <= datos['etapa'] <= 15)
        tipo = datos.get('tipoActividad') or 'pendiente-migracion'
        tipos[tipo] = tipos.get(tipo, 0) + 1
        prueba('mision-%02d tipoActividad conocido' % n, tipo in TIPOS_OK, tipo)
        teoria = datos.get('teoria') or {}
        texto = teoria.get('textoPlano') or ''
        if not texto and not teoria.get('bloques'):
            sin_teoria.append(n)
        elif texto and len(texto.split()) < 15:
            teoria_corta.append(n)

    prueba('existen los 42 archivos mision-XX.json', not faltan, faltan)
    if sin_teoria:
        aviso('misiones sin teoría en JSON', sin_teoria)
    if teoria_corta:
        aviso('misiones con teoría muy corta (<15 palabras)', teoria_corta)

    # La imagen de cada ficha debe coincidir con la fuente única
    # (contenido/es/datos.json): al partir la misión 5, su ficha conservó
    # la imagen de la red neuronal, que pasó a la misión 6, y la matriz
    # 336 lo detectó como ilustración sin respaldo.
    fuente = json.loads((RAIZ / 'contenido' / 'es' / 'datos.json').read_text(encoding='utf-8'))
    imagen_fuente = {m['numero']: (m.get('imagen') or {}).get('ruta') for m in fuente['listaMisiones']}
    for n in range(1, 43):
        datos = json.loads((MISIONES_DIR / ('mision-%02d.json' % n)).read_text(encoding='utf-8'))
        prueba('mision-%02d imagen coherente con datos.json' % n,
               (datos.get('imagen') or {}).get('ruta') == imagen_fuente.get(n),
               ((datos.get('imagen') or {}).get('ruta'), imagen_fuente.get(n)))

    # El título compuesto «Misión N: título» debe estar en el diccionario
    # catalán: sin esa entrada, el encabezado queda en castellano aunque
    # el título suelto sí esté traducido (misiones 5 y 6, matriz 336 v5).
    diccionario_ca = json.loads((RAIZ / 'contenido' / 'ca' / 'traducciones.json').read_text(encoding='utf-8'))
    for mision in fuente['listaMisiones']:
        compuesto = 'Misión %d: %s' % (mision['numero'], mision['titulo'])
        prueba('título compuesto CA misión %d' % mision['numero'],
               compuesto in diccionario_ca, compuesto)

    print('\nTipos de actividad:', tipos)
    prueba('hay al menos una misión tarjetas', tipos.get('tarjetas', 0) >= 1)
    prueba('hay al menos una misión elecciones', tipos.get('elecciones', 0) >= 1)

    # Coherencia índice ↔ archivos
    print('\nCOHERENCIA ÍNDICE')
    por_num = {m['numero']: m for m in indice['misiones']}
    for n in range(1, 43):
        path = MISIONES_DIR / ('mision-%02d.json' % n)
        if not path.is_file():
            continue
        datos = json.loads(path.read_text(encoding='utf-8'))
        meta = por_num.get(n) or {}
        prueba('índice y archivo %d mismo título' % n, meta.get('titulo') == datos.get('titulo'), (meta.get('titulo'), datos.get('titulo')))
        if meta.get('tipoActividad') and datos.get('tipoActividad'):
            prueba('índice y archivo %d mismo tipo' % n, meta['tipoActividad'] == datos['tipoActividad'])

    # Motor registra reiniciadores para tipos
    print('\nMOTOR (código)')
    motores = (RAIZ / 'fuente' / 'js' / 'js_motores.js').read_text(encoding='utf-8')
    juegos = (RAIZ / 'fuente' / 'js' / 'js_motores_juegos.js').read_text(encoding='utf-8')
    codigo = motores + juegos
    for tipo, fn in (
        ('tarjetas', 'crearJuegoDeTarjetas'),
        ('elecciones', 'crearJuegoDeElecciones'),
        ('taller', 'crearTallerDeInstrucciones'),
        ('caza', 'crearJuegoDeCaza'),
        ('laboratorio', 'crearLaboratorio'),
    ):
        prueba('código define ' + fn + ' (para tipo ' + tipo + ')', 'function ' + fn in codigo)

    for n in range(1, 43):
        prueba('reiniciadoresMision[%d] referenciado en motores' % n, ('reiniciadoresMision[%d]' % n) in motores)

    ok = resumen('prueba_modulo_json_misiones')
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
