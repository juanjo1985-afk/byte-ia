# -*- coding: utf-8 -*-
"""Regenera ``teoria.textoPlano`` de las 42 misiones JSON a partir del HTML de ``contenido/es/datos.json`` (fuente única editable; este texto plano es generado, no se edita a mano).

Conserva párrafos, títulos, listas («- ») y el bloque «Quiero saber más», y deja un espacio tras cada etiqueta en negrita.

    python3 herramientas/generar_texto_plano.py              # informe: no escribe nada; sale con 1 si algún JSON difiere
    python3 herramientas/generar_texto_plano.py --escribir   # reescribe los JSON y docs/REVISION_42_MISIONES.md

El resultado NO sustituye la revisión editorial humana (tarea 07): ``teoria=html`` sigue siendo la fuente por defecto.
"""
import argparse, json, re, sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATOS = RAIZ / 'contenido' / 'es' / 'datos.json'
MISIONES = RAIZ / 'modulos' / 'ai-criterio' / 'datos' / 'misiones'
NOTA = 'Generado por herramientas/generar_texto_plano.py desde contenido/es/datos.json (fuente única editable). No editar a mano: regenerar con --escribir.'
BLOQUES = {'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'div', 'details', 'figure', 'table', 'section'}


class _ExtractorTexto(HTMLParser):
    """Acumula el texto visible de un fragmento HTML, con saltos de párrafo y de lista."""

    def __init__(self):
        """Prepara el acumulador de partes y el contador de etiquetas ocultas."""
        super().__init__(convert_charrefs=True); self.partes = []; self.salto_de_resumen = False; self.oculto = 0

    def handle_starttag(self, etiqueta, atributos):
        """Al abrir una etiqueta: oculta las no visibles y marca bloques, listas y saltos."""
        if etiqueta in ('svg', 'style', 'script', 'button'): self.oculto += 1
        if self.oculto: return
        if etiqueta in BLOQUES: self.partes.append('\n\n')
        elif etiqueta == 'li': self.partes.append('\n- ')
        elif etiqueta == 'br': self.partes.append('\n')
        elif etiqueta == 'summary': self.partes.append('\n\n')
    def handle_endtag(self, etiqueta):
        """Al cerrar una etiqueta: deja de ocultar o marca el fin del bloque (y un espacio tras la negrita)."""
        if etiqueta in ('svg', 'style', 'script', 'button'):
            if self.oculto > 0: self.oculto -= 1
            return
        if self.oculto: return
        if etiqueta in BLOQUES or etiqueta == 'summary': self.partes.append('\n\n')
        elif etiqueta == 'strong': self.partes.append(' ')   # «Delegación. Decide»: nunca pegado al texto que sigue
    def handle_data(self, datos):
        """Acumula el texto si no está dentro de una etiqueta oculta."""
        if not self.oculto: self.partes.append(datos)


def a_texto(texto_html):
    """Convierte el HTML de una explicación en texto plano con párrafos y listas."""
    extractor = _ExtractorTexto(); extractor.feed(texto_html)
    texto = ''.join(extractor.partes)
    lineas = [re.sub(r'[ \t]+', ' ', linea).strip() for linea in texto.split('\n')]
    texto = '\n'.join(lineas)
    texto = re.sub(r'\n{3,}', '\n\n', texto).strip()
    texto = re.sub(r'(?<=[\wáéíóúñ\)])\s+([.,:;?!])', r'\1', texto)   # sin espacio antes de la puntuación (tras una negrita)
    texto = re.sub(r'([.:?!])\s+\n', r'\1\n', texto)
    # La mini-pregunta interactiva no tiene texto en el JSON: su título suelto no aporta nada.
    texto = '\n'.join(linea for linea in texto.split('\n') if linea.strip() != 'Prueba rápida (no da estrellas)')
    texto = re.sub(r'\n{3,}', '\n\n', texto).strip()
    return texto


def explicaciones():
    """Devuelve {número de misión: (HTML de la explicación, título)} desde datos.json."""
    datos = json.loads(DATOS.read_text(encoding='utf-8'))
    return {mision['numero']: (mision['explicacion'], mision.get('titulo', '')) for mision in datos['listaMisiones']}


def pegadas(texto):
    """Lista las palabras pegadas tras un signo de puntuación (p. ej. «fin.Siguiente»)."""
    return re.findall(r'[a-záéíóúñ][.:?!][A-ZÁÉÍÓÚ]\w*', texto)


def principal(argumentos=None):
    """Compara el texto plano de cada misión con su HTML; con --escribir lo regenera. Devuelve 1 si difieren y no se escribió. --help no toca nada (TEC-V3-08)."""
    analizador = argparse.ArgumentParser(
        description='Regenera teoria.textoPlano de las 42 misiones desde el '
                    'HTML de contenido/es/datos.json.')
    analizador.add_argument('--escribir', action='store_true',
                            help='reescribe los JSON y docs/REVISION_42_MISIONES.md')
    opciones = analizador.parse_args(argumentos)
    escribir = opciones.escribir
    filas = []; difieren = 0
    for numero, (texto_html, titulo) in sorted(explicaciones().items()):
        ruta = MISIONES / ('mision-%02d.json' % numero)
        datos_mision = json.loads(ruta.read_text(encoding='utf-8'))
        nuevo = a_texto(texto_html); viejo = datos_mision['teoria']['textoPlano']
        html_contable = re.sub(r'<button.*?</button>', ' ', texto_html, flags=re.S).replace('Prueba rápida (no da estrellas)', ' ')
        palabras_html = set(re.findall(r'[\wáéíóúñ]+', re.sub(r'<[^>]+>', ' ', html_contable).lower())); palabras_nuevo = set(re.findall(r'[\wáéíóúñ]+', nuevo.lower()))
        perdidas = sorted(palabras_html - palabras_nuevo)
        visible = texto_html.split('<details')[0]
        filas.append((numero, datos_mision.get('titulo', titulo), len(re.sub(r'<[^>]+>', ' ', visible).split()), len(nuevo.split()), len(pegadas(viejo)), len(pegadas(nuevo)), len(perdidas), nuevo == viejo))
        if nuevo != viejo: difieren += 1
        if escribir and nuevo != viejo:
            datos_mision['teoria']['textoPlano'] = nuevo; datos_mision['teoria']['nota'] = NOTA
            ruta.write_text(json.dumps(datos_mision, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Misiones: %d · JSON distintos del HTML: %d · palabras pegadas (antes → después): %d → %d · palabras del HTML perdidas: %d' % (
        len(filas), difieren, sum(fila[4] for fila in filas), sum(fila[5] for fila in filas), sum(fila[6] for fila in filas)))
    if escribir:
        lineas_revision = ['# Revisión editorial de las 42 misiones (tarea 07)', '',
               'Tabla generada por `herramientas/generar_texto_plano.py --escribir`. Las columnas automáticas comparan el HTML (fuente de verdad) con `teoria.textoPlano` del JSON.',
               'La columna **Revisión editorial** la rellena una persona (editor/a pedagógico/a); hasta que las 42 estén «OK», `teoria=html` sigue siendo la fuente por defecto.', '',
               '| Misión | Título | Palabras visibles (HTML) | Palabras JSON | Pegadas antes | Pegadas ahora | Palabras perdidas | Revisión editorial | Correcciones |', '|---|---|---|---|---|---|---|---|---|']
        for numero, titulo, visibles, totales, pegadas_antes, pegadas_ahora, perdidas, _ in filas:
            lineas_revision.append('| %02d | %s | %d | %d | %d | %d | %d | pendiente | |' % (numero, titulo.replace('|', '/'), visibles, totales, pegadas_antes, pegadas_ahora, perdidas))
        (RAIZ / 'docs' / 'REVISION_42_MISIONES.md').write_text('\n'.join(lineas_revision) + '\n', encoding='utf-8')
    return 1 if (difieren and not escribir) else 0


if __name__ == '__main__':
    sys.exit(principal())
