# -*- coding: utf-8 -*-
"""Genera ``dist-publico/``: SOLO los archivos exactos que se publican.

Uso: ``python3 herramientas/construir_dist.py``. Publica el contenido de
``dist-publico/`` (no la raíz): un archivo interno no se publica por accidente.

Lista exacta (SEG-04/TEC-05): páginas ensambladas (index, examen y una por
materia), ``.nojekyll``, las tipografías presentes, los JSON listados en
``contenido/manifiesto.json`` más los de cada materia, y los JSON/MD de
``modulos/`` ya existentes. Un JSON nuevo en ``contenido/`` que no esté en el
manifiesto NO se copia; un archivo extra plantado en ``dist-publico/`` hace
fallar ``comprobar()``; los enlaces simbólicos se rechazan. Escaneo de
contenido: claves del examen, ``correcta`` fuera de los bancos conocidos,
correos/teléfonos que no sean ejemplos inventados documentados.
No necesita la carpeta ``docente/``.
"""
import json
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ensamblar  # noqa: E402

RAIZ = ensamblar.RAIZ
DESTINO = RAIZ / 'dist-publico'

# El diccionario catalán solo se publica con el catalán activo: mientras
# CATALAN_ACTIVO sea False se conserva en el repo, pero no viaja a la web.
ARCHIVOS_PERMITIDOS = ['index.html', 'examen.html', '.nojekyll']
ARCHIVOS_OPCIONALES = ['LICENSE', 'NOTICE', 'AVISO_LEGAL.md']
CARPETAS_PERMITIDAS = {
    'tipografias': ('*.woff', '*.woff2', '*.txt', '*.md'),
    'modulos': ('*.json', '*.md'),
    'contenido': ('*.json',),
}
PROHIBIDO_EN_NOMBRE = ('corregir', 'examen_claves', 'docente', 'rubrica', 'soluciones', 'respuestas', 'claves')
CARPETAS_PROHIBIDAS = {'docente', 'privado', 'privada', '__pycache__', 'esquemas'}
PROHIBIDO_EN_CONTENIDO = ('CLAVES_DEL_EXAMEN',)
# Bancos donde «correcta» es el diseño actual documentado (SEG-03, decisión de
# Juanjo pendiente); fuera de ellos, una clave correcta en público es fuga.
BANCOS_CON_CORRECTA = ('contenido/es/datos.json', 'contenido/es/examenes-bloque.json')
PATRON_CORREO = re.compile(r'[\w.+-]+@[\w-]+\.[\w.]+')
CORREOS_EJEMPLO = {'lucia.perez@correo.com'}  # dato inventado de la misión 8 (EDU-19)
PATRON_TELEFONO = re.compile(r'\b[6789]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b')
# Teléfonos de ayuda reales que el contenido cita a propósito (SEG4-02):
# ANAR 900 20 20 10; el 112 y el 024 no casan con el patrón.
TELEFONOS_PERMITIDOS = {'900202010',  # ANAR, ayuda a la infancia
                        '900018018',  # teléfono de apoyo citado en el chat
                        '612345678'}  # móvil inventado del ejemplo de datos


def licencia_publicada():
    """True si contenido/es/datos.json tiene LICENCIA_PUBLICADA = true."""
    datos = json.loads((RAIZ / 'contenido' / 'es' / 'datos.json').read_text(encoding='utf-8'))
    return datos.get('LICENCIA_PUBLICADA') is True


def archivos_exactos():
    """Conjunto exacto de rutas relativas que pueden ir en dist-publico/."""
    exactos = set(ARCHIVOS_PERMITIDOS)
    if ensamblar.CATALAN_ACTIVO:
        exactos.add('traducciones-ca.js')
    for materia in ensamblar.descubrir_materias():
        exactos.add('materia-' + materia['id'] + '.html')
        exactos.add('contenido/materias/' + materia['id'] + '/manifiesto.json')
        exactos.add('contenido/materias/' + materia['id'] + '/' +
                    materia['manifiesto'].get('archivoDatos', 'datos.json'))
    manifiesto = json.loads((RAIZ / 'contenido' / 'manifiesto.json').read_text(encoding='utf-8'))
    for relativo in manifiesto.get('archivos', {}):
        exactos.add('contenido/' + relativo)
    exactos.add('contenido/manifiesto.json')
    carpeta_tipografias = RAIZ / 'tipografias'
    if carpeta_tipografias.is_dir():
        for archivo in carpeta_tipografias.iterdir():
            if archivo.is_file() and archivo.suffix in ('.woff', '.woff2', '.txt', '.md'):
                exactos.add('tipografias/' + archivo.name)
    carpeta_modulos = RAIZ / 'modulos'
    if carpeta_modulos.is_dir():
        for archivo in carpeta_modulos.rglob('*'):
            if archivo.is_file() and archivo.suffix in ('.json', '.md'):
                relativo = archivo.relative_to(RAIZ)
                if any(parte.lower() in CARPETAS_PROHIBIDAS for parte in relativo.parts[:-1]):
                    continue
                if any(prohibido in archivo.name.lower() for prohibido in PROHIBIDO_EN_NOMBRE):
                    continue
                if archivo.name == 'README.md':
                    continue  # LIC4-03: README internos no se publican
                exactos.add(relativo.as_posix())
    carpeta_imagenes = RAIZ / 'imagenes'
    if carpeta_imagenes.is_dir():
        for archivo in carpeta_imagenes.iterdir():
            if archivo.is_file() and archivo.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp', '.svg'):
                exactos.add('imagenes/' + archivo.name)
    if licencia_publicada():
        exactos |= set(ARCHIVOS_OPCIONALES)
    return exactos


def construir():
    """Ensambla las páginas públicas y copia a dist-publico/ solo la lista exacta."""
    ensamblar.ensamblar(solo_publico=True)
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    DESTINO.mkdir()
    for relativo in sorted(archivos_exactos()):
        origen = RAIZ / relativo
        if origen.is_symlink():
            sys.exit('Enlace simbólico en la lista de publicación, no se copia: ' + relativo)
        if not origen.is_file():
            if relativo in ARCHIVOS_OPCIONALES:
                continue
            sys.exit('Falta un archivo que debe publicarse: ' + relativo)
        destino_archivo = DESTINO / relativo
        destino_archivo.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(origen, destino_archivo)


def escanear_contenido(relativo, texto):
    """Problemas de secretos/PII en un archivo publicado (SEG-04)."""
    problemas = ['contiene «' + prohibido + '»: ' + relativo
                 for prohibido in PROHIBIDO_EN_CONTENIDO if prohibido in texto]
    if relativo.endswith('.json') and relativo not in BANCOS_CON_CORRECTA \
            and not relativo.startswith('contenido/materias/'):
        if re.search(r'"correcta"\s*:', texto):
            problemas.append('clave «correcta» fuera de los bancos conocidos: ' + relativo)
    for correo in (c.rstrip('.') for c in PATRON_CORREO.findall(texto)):
        if correo.lower() not in CORREOS_EJEMPLO and not correo.endswith(('.example', '@example.com')):
            problemas.append('correo no documentado como ejemplo en ' + relativo + ': ' + correo)
    for telefono in PATRON_TELEFONO.findall(texto):
        if re.sub(r'[\s-]', '', telefono) not in TELEFONOS_PERMITIDOS:
            problemas.append('teléfono no documentado en ' + relativo + ': ' + telefono)
    return problemas


def comprobar():
    """Devuelve la lista de problemas (vacía si todo está bien)."""
    problemas = []
    exactos = archivos_exactos()
    for archivo in sorted(DESTINO.rglob('*')):
        if archivo.is_symlink():
            problemas.append('enlace simbólico en dist-publico/: ' +
                             archivo.relative_to(DESTINO).as_posix())
            continue
        if not archivo.is_file():
            continue
        relativo = archivo.relative_to(DESTINO).as_posix()
        if relativo not in exactos:
            problemas.append('archivo que no está en la lista exacta de permitidos: ' + relativo)
        if any(parte.lower() in CARPETAS_PROHIBIDAS for parte in Path(relativo).parts[:-1]):
            problemas.append('carpeta prohibida: ' + relativo)
        if any(prohibido in archivo.name.lower() for prohibido in PROHIBIDO_EN_NOMBRE):
            problemas.append('nombre prohibido: ' + relativo)
        if archivo.suffix in ('.html', '.js', '.css', '.txt', '.md', '.json'):
            texto = archivo.read_text(encoding='utf-8', errors='ignore')
            problemas += escanear_contenido(relativo, texto)
    requeridos = ['index.html', 'examen.html']
    if ensamblar.CATALAN_ACTIVO:
        requeridos.append('traducciones-ca.js')
    for requerido in requeridos:
        if not (DESTINO / requerido).is_file():
            problemas.append('falta ' + requerido)
    return problemas


def principal(argumentos=None):
    """Punto de entrada: --help no construye nada (TEC-V3-08)."""
    import argparse
    analizador = argparse.ArgumentParser(
        description='Genera dist-publico/ con solo los archivos exactos '
                    'que se publican (sin publicar nada fuera).')
    analizador.parse_args(argumentos)
    construir()
    problemas = comprobar()
    archivos = sorted(a.relative_to(DESTINO).as_posix()
                      for a in DESTINO.rglob('*') if a.is_file())
    print('dist-publico/ contiene ' + str(len(archivos)) + ' archivos: '
          + ', '.join(archivos))
    if problemas:
        print('PROBLEMAS:\n - ' + '\n - '.join(problemas))
        return 1
    print('Comprobado: solo hay archivos de la lista exacta de permitidos '
          'y nada privado.')
    return 0


if __name__ == '__main__':
    sys.exit(principal())
