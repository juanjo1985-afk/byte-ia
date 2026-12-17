"""Revisión de innerHTML (tarea 10): ninguna asignación a innerHTML/insertAdjacentHTML en fuente/js puede mezclar datos que escribe o importa la persona ni interpolaciones de contenido (SEG4-01)
(nombre del perfil, nombre del diploma, campos de formulario, texto del chat, archivos importados) sin pasar por textContent o un escapado.
Es una guarda estática por patrones: no demuestra ausencia de XSS, solo evita que vuelva a aparecer el patrón de riesgo conocido. Ver docs/REVISION_INNERHTML.md."""
import re
from comun import *

DATOS_DE_LA_PERSONA = re.compile(r'perfil\.nombre|nombreDiploma|estadoJuego\.nombre|\.value\b|almacen\.perfiles|textoImportado|datosImportados|mensajeAlumno|entradaChat|campo-[\w-]+')
ESCAPADO = re.compile(r'escaparHtml|escapar\(|textoSeguro|svgSeguroContenido')
# Campos de texto del contenido JSON: si entran en una cadena HTML deben ir escapados.
CAMPO_CONTENIDO = re.compile(r'(?<!escaparHtml\()(?<!svgSeguroContenido\()\b(?:mision|escena|tarjeta|opcion|ronda|personaje|accion|estilo|rol|nivel|formato|hablante|conjunto|configuracion|datos)\.(?:titulo|resumen|consigna|nombre|texto|dibujo|extra|pista|historia|pregunta|explicacion|mensaje|textoResultado|tituloActividad|introduccionActividad|etiquetaTeoria|nombreRonda|clase|valor|icono)\b')

def sin_escapados(sentencia):
    """Quita los tramos ya escapados y las condiciones de ternario (no se pintan)."""
    salida = []; i = 0
    while i < len(sentencia):
        m = re.compile(r'(?:escaparHtml|svgSeguroContenido)\(').match(sentencia, i)
        if m:
            profundidad = 1; i = m.end()
            while i < len(sentencia) and profundidad:
                profundidad += (sentencia[i] == '(') - (sentencia[i] == ')'); i += 1
            continue
        salida.append(sentencia[i]); i += 1
    limpio = re.sub(r'\(\s*[\w.]+\s*\?', '(?', ''.join(salida))
    return re.sub(r'if\s*\([\w.]+\)', 'if ()', limpio)

total = 0; riesgos = []
for archivo in sorted((RAIZ / 'fuente' / 'js').glob('*.js')):
    texto = archivo.read_text(encoding='utf-8')
    for m in re.finditer(r'(innerHTML\s*[+]?=|insertAdjacentHTML\()', texto):
        total += 1
        fin = texto.find(';\n', m.start()); sentencia = texto[m.start(): fin if fin > 0 else m.start() + 800]
        if DATOS_DE_LA_PERSONA.search(sentencia) and not ESCAPADO.search(sentencia):
            riesgos.append(f'{archivo.name}:{texto.count(chr(10), 0, m.start()) + 1}')
        for campo in CAMPO_CONTENIDO.finditer(sin_escapados(sentencia)):
            riesgos.append(f'{archivo.name}:{texto.count(chr(10), 0, m.start()) + 1} {campo.group(0)} sin escapar')
for archivo in sorted((RAIZ / 'fuente' / 'js').glob('*.js')):
    for numero, linea in enumerate(archivo.read_text(encoding='utf-8').splitlines(), 1):
        if re.search(r'\b(?:botonesHtml|html|celdas)\s*\+=', linea):
            for campo in CAMPO_CONTENIDO.finditer(sin_escapados(linea)):
                riesgos.append(f'{archivo.name}:{numero} {campo.group(0)} sin escapar')
prueba(f'se han revisado {total} asignaciones de HTML en fuente/js', total > 0)
prueba('ninguna asignación de HTML mezcla datos de la persona ni contenido sin escapar', not riesgos, riesgos)
import sys; sys.exit(0 if resumen() else 1)
