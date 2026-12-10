# -*- coding: utf-8 -*-
"""Pruebas de publicación: lo que no debe subirse a GitHub y lo que no debe filtrarse al alumnado. No necesita navegador."""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RESULTADOS = []


# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion))
    print(('  PASA ' if condicion else '  FALLA'), nombre, ('— ' + str(detalle)[:160]) if (detalle and not condicion) else '')


print('\n1. LO PRIVADO DEL DOCENTE NO SE SUBE')
import subprocess
ignorados = [l.strip() for l in (RAIZ / '.gitignore').read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
for patron in ('docente/', 'corregir.html', 'examen_claves.js', 'pruebas/salida/'):
    prueba(f'`.gitignore` incluye {patron}', patron in ignorados, ignorados)
readme = (RAIZ / 'README.md').read_text(encoding='utf-8')
prueba('el README explica que docente/ es privada y no se sube', 'docente/' in readme and 'no se sube' in readme.lower())
prueba('las claves ya no están dentro de fuente/ (que sí se publica)', not list((RAIZ / 'fuente').rglob('examen_claves.js')) and not list((RAIZ / 'fuente').rglob('corregir*.html')))
prueba('no hay corregir.html suelto en la raíz', not (RAIZ / 'corregir.html').exists())

# Lista de archivos permitidos en la raíz: si aparece algo nuevo, esta prueba obliga a decidir si se publica
PERMITIDOS = {'index.html', 'examen.html', 'qa-completo.html', 'README.md', 'LICENSE', 'AVISO_LEGAL.md', 'requisitos.txt', 'CAMBIOS_Y_PENDIENTES.md', 'INFORME_QA_CHROME.txt', 'PRUEBAS_EJECUTADAS.txt',
              '.nojekyll', '.gitignore', '.git', '.github', 'fuente', 'herramientas', 'pruebas', 'docs', 'tipografias', 'datos', 'docente', 'dist-publico', '__pycache__'}
sobran = sorted(x.name for x in RAIZ.iterdir() if x.name not in PERMITIDOS)
prueba('en la raíz del proyecto solo hay archivos de la lista de permitidos', not sobran, sobran)

# Si esto es un repositorio de Git: nada privado puede estar versionado ni haberlo estado
if (RAIZ / '.git').exists():
    versionados = subprocess.run(['git', 'ls-files'], cwd=RAIZ, capture_output=True, text=True).stdout.splitlines()
    privados = [f for f in versionados if f.startswith('docente/') or f.endswith('corregir.html') or f.endswith('examen_claves.js')]
    prueba('Git no tiene versionado ningún archivo privado del docente', not privados, privados)
    historial = subprocess.run(['git', 'log', '--all', '--name-only', '--pretty=format:', '--', '*corregir.html', '*examen_claves.js', 'docente'], cwd=RAIZ, capture_output=True, text=True).stdout.split()
    prueba('el historial de Git no contiene archivos privados del docente (si falla, hay que limpiar el historial y renovar el examen)', not historial, sorted(set(historial))[:4])
else:
    print('  (no es un repositorio de Git: no se puede comprobar lo versionado ni el historial; esa parte se comprueba en tu copia del repositorio)')

print('\n2. LA CLAVE NO SE FILTRA AL ALUMNADO')
paginas_publicas = {n: (RAIZ / n).read_text(encoding='utf-8') for n in ('index.html', 'examen.html', 'qa-completo.html')}
prueba('ninguna página pública contiene la estructura de claves (CLAVES_DEL_EXAMEN)', not [n for n, t in paginas_publicas.items() if 'CLAVES_DEL_EXAMEN' in t], [n for n, t in paginas_publicas.items() if 'CLAVES_DEL_EXAMEN' in t])
archivo_claves = RAIZ / 'docente' / 'claves' / 'examen_claves.js'
if archivo_claves.exists():
    claves = archivo_claves.read_text(encoding='utf-8')
    explicaciones = [e for e in re.findall(r"explicacion:\s*'([^']{40,})'", claves)]
    prueba('hay explicaciones de claves que comprobar', len(explicaciones) >= 10, len(explicaciones))
    filtradas = [(n, e[:50]) for n, t in paginas_publicas.items() for e in explicaciones if e[:40] in t]
    # Desde el examen renovado (versión 2) no debe haber ninguna coincidencia: el alumnado no puede ver la respuesta de una pregunta del examen en la web
    CONOCIDAS = ()
    nuevas = [f for f in filtradas if not any(f[1].startswith(c[:40]) for c in CONOCIDAS)]
    prueba('ninguna página pública (web, examen del alumnado y QA) contiene explicaciones de las claves', not nuevas, nuevas[:3])
    if (RAIZ / 'docente' / 'corregir.html').exists():
        corregir = (RAIZ / 'docente' / 'corregir.html').read_text(encoding='utf-8')
        prueba('docente/corregir.html sí contiene las claves (es el del docente)', sum(e[:40] in corregir for e in explicaciones) >= 10)
else:
    print('  (falta docente/claves/examen_claves.js: se omiten las comprobaciones de contenido de las claves)')

print('\n2b. NINGÚN ARCHIVO PÚBLICO LLEVA LAS RESPUESTAS')
if archivo_claves.exists():
    privadas = set(re.findall(r"explicacion:\s*'([^']{40,})'", claves)) | set(re.findall(r"modelo:\s*'([^']{40,})'", claves))
    EXCLUIDOS = {'prueba_publicacion.py'}   # contiene los comienzos de las dos coincidencias conocidas
    coincidencias = []
    for f in RAIZ.rglob('*'):
        if not f.is_file() or 'docente' in f.relative_to(RAIZ).parts or '.git' in f.relative_to(RAIZ).parts or f.suffix in ('.woff', '.png', '.jpg', '.zip', '.pyc') or f.name in EXCLUIDOS: continue
        try: texto = f.read_text(encoding='utf-8')
        except Exception: continue
        for c in privadas:
            if c[:40] in texto and not any(c.startswith(k[:40]) for k in CONOCIDAS): coincidencias.append((str(f.relative_to(RAIZ)), c[:40]))
    prueba('ningún archivo público (documentos, pruebas, código…) contiene respuestas modelo o explicaciones de las claves', not coincidencias, coincidencias[:4])
publicos_py = [f for f in (RAIZ / 'pruebas').glob('*.py') if re.search(r'\bCORRECTAS\b|\bESCRITAS_MODELO\b', f.read_text(encoding='utf-8'))]
prueba('ninguna prueba pública lleva las respuestas del examen escritas dentro', not publicos_py, [f.name for f in publicos_py])

print('\n2d. LA LICENCIA ES COHERENTE CON LO QUE SE PUBLICA')
lic_raiz = RAIZ / 'LICENSE'; lic_privada = RAIZ / 'docente' / 'licencia' / 'LICENSE'
readme = (RAIZ / 'README.md').read_text(encoding='utf-8')
if not lic_raiz.exists():
    prueba('mientras el LICENSE no esté publicado, el README avisa de que todos los derechos están reservados', 'todos los derechos están reservados' in readme)
origen = lic_raiz if lic_raiz.exists() else (lic_privada if lic_privada.exists() else None)
if origen is not None:
    licencia = origen.read_text(encoding='utf-8')
    prueba('el LICENSE es definitivo: sin marca de borrador ni notas internas', 'BORRADOR' not in licencia and 'NOTA INTERNA' not in licencia)
    prueba('el LICENSE no cita corregir.html entre lo licenciado y dice que lo del docente es privado y queda fuera', 'corregir.html' not in licencia.split('4) MATERIAL PRIVADO')[0] and 'docente/' in licencia and 'no forma parte del repositorio público' in licencia)
    prueba('el LICENSE incluye el material adaptado de terceros (misión 18) con la cláusula de compartir igual, el titular, las marcas y la MIT completa', 'MATERIAL ADAPTADO DE TERCEROS' in licencia and 'CC BY-NC-SA 4.0' in licencia and 'compartir igual' in licencia and 'Juanjo GG' in licencia and 'MARCAS DE TERCEROS' in licencia and 'NO INFRACCIÓN' in licencia and '[TITULAR' not in licencia)
    aviso_origen = RAIZ / 'AVISO_LEGAL.md' if (RAIZ / 'AVISO_LEGAL.md').exists() else (RAIZ / 'docente' / 'licencia' / 'AVISO_LEGAL.md')
    if aviso_origen.exists():
        aviso = aviso_origen.read_text(encoding='utf-8')
        prueba('el LICENSE lleva el aviso corto sobre el uso educativo y remite a AVISO_LEGAL.md', '7) AVISO SOBRE EL USO EDUCATIVO' in licencia and 'AVISO_LEGAL.md' in licencia and 'no sustituye' in licencia)
        prueba('AVISO_LEGAL.md tiene exclusión de garantías, limitación de responsabilidad, uso educativo, independencia y cómo atribuir, sin notas internas', all(x in aviso for x in ('Exclusión de garantías', 'Limitación de responsabilidad', 'Uso educativo y responsabilidad', 'Independencia y marcas', 'Cómo atribuir')) and 'NOTA INTERNA' not in aviso and 'BORRADOR' not in aviso)
else:
    print('   (este paquete no lleva LICENSE ni la carpeta privada: solo se comprueba el aviso del README)')
prueba('los documentos internos de verificación de la atribución no están en la carpeta pública docs/', not (RAIZ / 'docs' / 'HOJA_PARA_EL_REVISOR.md').exists() and not (RAIZ / 'docs' / 'ATRIBUCIONES_PARA_REVISION.md').exists())

print('\n2e. LAS TIPOGRAFÍAS LLEVAN EL TEXTO DE SU LICENCIA')
lic_fuentes = RAIZ / 'tipografias' / 'LICENCIAS.txt'
prueba('tipografias/LICENCIAS.txt existe y trae el texto de la SIL Open Font License 1.1 y nombra las tres fuentes', lic_fuentes.exists() and all(x in lic_fuentes.read_text(encoding='utf-8') for x in ('SIL OPEN FONT LICENSE Version 1.1', 'PERMISSION & CONDITIONS', 'DISCLAIMER', 'Unbounded', 'Inter', 'JetBrains Mono')))
if lic_fuentes.exists() and '[PENDIENTE' in lic_fuentes.read_text(encoding='utf-8'):
    print('   AVISO (no falla): faltan las líneas de copyright de las tres fuentes en tipografias/LICENCIAS.txt; la licencia las exige en cada copia.')

print('\n2c. LA CARPETA PÚBLICA SOLO LLEVA LO PERMITIDO')
import shutil
resultado = subprocess.run([sys.executable, str(RAIZ / 'herramientas' / 'construir_dist.py')], capture_output=True, text=True)
prueba('construir_dist.py genera dist-publico/ sin problemas', resultado.returncode == 0, (resultado.stdout + resultado.stderr)[-200:])
dist = RAIZ / 'dist-publico'
publicados = sorted(a.relative_to(dist).as_posix() for a in dist.rglob('*') if a.is_file()) if dist.exists() else []
prueba('dist-publico/ tiene index.html y examen.html y ningún archivo docente', 'index.html' in publicados and 'examen.html' in publicados and not [f for f in publicados if any(x in f.lower() for x in ('corregir', 'claves', 'docente', 'rubrica'))], publicados)
prueba('el ejemplo de flujo de GitHub Actions publica dist-publico y no la raíz', 'path: dist-publico' in (RAIZ / '.github' / 'workflows' / 'publicar.yml.ejemplo').read_text(encoding='utf-8'))
if dist.exists(): shutil.rmtree(dist)

print('\n3. LAS CIFRAS DEL README COINCIDEN CON EL CÓDIGO')
datos = (RAIZ / 'fuente' / 'js' / 'js_datos.js').read_text(encoding='utf-8')
total = int(re.search(r'const TOTAL_MISIONES = (\d+);', datos).group(1))
etapas = len(re.findall(r"\{ numero: \d+, nombre: 'Etapa", datos))
estrellas = total * int(re.search(r'const ESTRELLAS_POR_MISION = (\d+);', datos).group(1))
prueba(f'el README dice {total} misiones en {etapas} etapas y {estrellas} estrellas', f'{total} misiones en {etapas} etapas' in readme and f'{estrellas} en total' in readme, (total, etapas, estrellas))
pruebas = len(list((RAIZ / 'pruebas').glob('prueba_*.py')))
prueba(f'el README dice que hay {pruebas} pruebas', f'{pruebas} pruebas con Playwright' in readme, pruebas)

print(f'\nRESULTADO: {sum(RESULTADOS)} de {len(RESULTADOS)} comprobaciones superadas')
raise SystemExit(0 if all(RESULTADOS) else 1)
