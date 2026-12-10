# -*- coding: utf-8 -*-
"""Ejecuta las pruebas de Byte IA una tras otra y muestra un veredicto por cada una.

Uso (desde cualquier carpeta):

    python3 pruebas/ejecutar_todas.py              # todas
    python3 pruebas/ejecutar_todas.py byte avatares  # solo las que se nombren

Antes hay que ensamblar la web:  python3 herramientas/ensamblar.py
AVISO: las pruebas se ejecutan UNA A UNA. No admiten ejecución en paralelo (19 de las 28 fallan si se lanzan a la vez porque
comparten recursos del navegador y de los puertos). Que fallen en paralelo no indica ningún fallo de la web.
Termina con código de salida 0 si todas pasan y 1 si alguna falla.
"""
import re
import subprocess
import sys
from pathlib import Path

CARPETA = Path(__file__).resolve().parent
SEGUNDOS_MAXIMOS = 280  # tiempo máximo de cada prueba


def veredicto_resultado(salida, codigo):
    """Pruebas que acaban con «RESULTADO: X de Y»: pasan si X es igual a Y y el código de salida es 0."""
    encontrado = re.search(r'RESULTADO: (\d+) de (\d+)', salida)
    if not encontrado:
        return False, 'no muestra resultado'
    superadas, total = int(encontrado.group(1)), int(encontrado.group(2))
    return superadas == total and codigo == 0, f'{superadas} de {total}'


def veredicto_texto(esperado):
    """Crea un veredicto que exige que la salida contenga un texto concreto."""
    return lambda salida, codigo: (esperado in salida and codigo == 0, esperado)


def veredicto_sin_hallazgos(gravedades):
    """Crea un veredicto que falla si aparece algún hallazgo de las gravedades indicadas, por ejemplo [ALTA]."""
    # Falla si la salida tiene algún hallazgo de las gravedades pedidas; cuenta también los avisos de otras gravedades
    def comprobar(salida, codigo):
        graves = [linea for linea in salida.split('\n') if any(linea.startswith('[' + g + ']') for g in gravedades)]
        avisos = [linea for linea in salida.split('\n') if linea.startswith('[')]
        return not graves and codigo == 0, f'{len(graves)} graves, {len(avisos)} avisos en total'
    return comprobar


# nombre corto → (veredicto)
PRUEBAS = {
    'agentes': veredicto_resultado, 'publicacion': veredicto_resultado, 'laboratorios': veredicto_resultado, 'criterio': veredicto_resultado, 'estatica': veredicto_resultado, 'auditoria': veredicto_resultado, 'academias': veredicto_resultado, 'colabora': veredicto_resultado, 'comparar': veredicto_resultado, 'completa': veredicto_texto('PRUEBA COMPLETA SUPERADA'),
    'seguridad_chat': veredicto_resultado, 'opciones': veredicto_resultado, 'reanudar': veredicto_resultado, 'lecciones': veredicto_resultado, 'lote1': veredicto_resultado, 'lote3': veredicto_resultado, 'lote4': veredicto_resultado, 'lote5': veredicto_resultado, 'lote6': veredicto_resultado, 'lote7': veredicto_resultado, 'lote8': veredicto_resultado, 'csp': veredicto_resultado,
    'regresion': veredicto_resultado, 'avatares': veredicto_resultado, 'byte': veredicto_resultado,
    'herramientas_logica': veredicto_resultado, 'herramientas_pantalla': veredicto_resultado,
    'transparencia': veredicto_resultado, 'comodidad': veredicto_resultado, 'escuchar': veredicto_resultado, 'probador': veredicto_resultado, 'examen': veredicto_resultado, 'mision': veredicto_resultado, 'examenes_bloque': veredicto_resultado,
    'robustez': veredicto_texto('TOTAL HALLAZGOS: 0'),
    'juego': veredicto_sin_hallazgos(['ALTA', 'MEDIA', 'BAJA']),
    'textos': veredicto_texto('Total de avisos de texto: 0'),
    'contraste': veredicto_texto('Elementos con contraste insuficiente: 0'),
    'maquetacion': veredicto_texto('TOTAL con desborde: 0'),
    'pantallas': veredicto_sin_hallazgos(['ALTA']),  # los avisos MEDIA de la fila deslizable del chat son esperados
}


def ejecutar(nombres):
    """Lanza cada prueba en un proceso aparte y devuelve cuántas han fallado."""
    fallos = 0
    for nombre in nombres:
        script = CARPETA / ('prueba_' + nombre + '.py')
        if not script.exists() and nombre == 'examen':   # la prueba del examen lleva las respuestas: vive en la carpeta privada docente/
            script = CARPETA.parent / 'docente' / 'prueba_examen.py'
            if not script.exists():
                print(f'  OMITIDA  {nombre:<22} (falta docente/prueba_examen.py: es privada)')
                continue
        try:
            proceso = subprocess.run([sys.executable, str(script)], capture_output=True, text=True, timeout=SEGUNDOS_MAXIMOS)
            pasa, detalle = PRUEBAS[nombre](proceso.stdout + proceso.stderr, proceso.returncode)
            if not pasa:   # se guarda la salida completa para poder ver qué comprobación ha fallado (por ejemplo, en una prueba intermitente)
                carpeta_salida = CARPETA / 'salida'; carpeta_salida.mkdir(exist_ok=True)
                (carpeta_salida / ('fallo_' + nombre + '.txt')).write_text(proceso.stdout + proceso.stderr, encoding='utf-8')
        except subprocess.TimeoutExpired:
            pasa, detalle = False, 'se pasó del tiempo máximo'
        print(('  PASA  ' if pasa else '  FALLA ') + nombre.ljust(24) + detalle)
        fallos += 0 if pasa else 1
    return fallos


if __name__ == '__main__':
    pedidas = sys.argv[1:] or list(PRUEBAS)
    desconocidas = [n for n in pedidas if n not in PRUEBAS]
    if desconocidas:
        sys.exit('Pruebas desconocidas: ' + ', '.join(desconocidas) + '. Disponibles: ' + ', '.join(PRUEBAS))
    fallos = ejecutar(pedidas)
    print('\n' + ('TODAS LAS PRUEBAS PASAN' if fallos == 0 else str(fallos) + ' PRUEBA(S) FALLAN'))
    sys.exit(1 if fallos else 0)
