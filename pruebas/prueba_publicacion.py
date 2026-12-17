"""Publicación segura: construye dist-publico/, comprueba la lista de permitidos, que no haya nada privado y que el estado legal sea coherente.
Uso:  python3 pruebas/prueba_publicacion.py [--exigir-revision-legal]
Con --exigir-revision-legal (lo usa el flujo de publicación en main) falla si la aprobación legal registrada no consta (nombre histórico de la opción)."""
import re, subprocess, sys
from comun import *

sys.path.insert(0, str(RAIZ / 'herramientas'))
import construir_dist as cd  # noqa: E402

EXIGIR = '--exigir-revision-legal' in sys.argv
PRIVADO = ('docente/', 'corregir.html', 'examen_claves', 'qa-completo.html')

cd.construir()
problemas = cd.comprobar()
prueba('dist-publico/ solo contiene archivos de la lista de permitidos y nada privado', not problemas, problemas)
archivos = sorted(a.relative_to(cd.DESTINO).as_posix() for a in cd.DESTINO.rglob('*') if a.is_file())
prueba('dist-publico/ incluye index.html y examen.html', 'index.html' in archivos and 'examen.html' in archivos)
prueba('dist-publico/ no incluye docente/, claves, corregir ni qa-completo.html', not [a for a in archivos if any(p in a for p in PRIVADO)], archivos)
for nombre in ('index.html', 'examen.html'):
    texto = (cd.DESTINO / nombre).read_text(encoding='utf-8')
    prueba(nombre + ' publicado no contiene las claves del examen', 'CLAVES_DEL_EXAMEN' not in texto)
    prueba(nombre + ' publicado no contiene patrones de clave docente (QA-12)',
           not re.search(r'(CLAVES_DEL_EXAMEN|clavesDelExamen|RESPUESTAS_DEL_EXAMEN)\s*=', texto))
    prueba(nombre + ' publicado declara la política CSP', 'http-equiv="Content-Security-Policy"' in texto)

# Estado legal coherente
publicada = cd.licencia_publicada()
registro = (RAIZ / 'docs' / 'REGISTRO_REVISION_LEGAL.md')
registro_txt = registro.read_text(encoding='utf-8') if registro.exists() else ''
aprobada = re.search(r'^Estado: APROBADA\s*$', registro_txt, re.M) is not None
avisos = ((RAIZ / 'NOTICE').read_text(encoding='utf-8') + (RAIZ / 'AVISO_LEGAL.md').read_text(encoding='utf-8'))
dice_borrador = 'BORRADOR' in avisos
prueba('existe docs/REGISTRO_REVISION_LEGAL.md', registro.exists())
prueba('LICENCIA_PUBLICADA y los avisos cuentan lo mismo (true ⇒ sin «BORRADOR» y con revisión APROBADA; false ⇒ avisos en borrador)',
       (publicada and aprobada and not dice_borrador) or (not publicada and dice_borrador and not aprobada), (publicada, aprobada, dice_borrador))
prueba('NOTICE y AVISO_LEGAL.md llevan versión y fecha', 'Versión' in (RAIZ / 'NOTICE').read_text(encoding='utf-8') and '**Versión:**' in (RAIZ / 'AVISO_LEGAL.md').read_text(encoding='utf-8'))
prueba('si la licencia no estuviera publicada, LICENSE/NOTICE/AVISO_LEGAL no irían a dist-publico/', publicada or not any(a in archivos for a in cd.ARCHIVOS_OPCIONALES), archivos)
if EXIGIR:
    prueba('APROBACIÓN LEGAL REGISTRADA (se exige para desplegar; no implica revisión jurídica externa)', publicada and aprobada, 'pendiente: ver docs/REGISTRO_REVISION_LEGAL.md')
elif not publicada:
    aviso('Publicación bloqueada por la aprobación legal no registrada (docs/REGISTRO_REVISION_LEGAL.md)')

gi = (RAIZ / '.gitignore').read_text(encoding='utf-8') if (RAIZ / '.gitignore').exists() else ''
prueba('.gitignore excluye docente/, corregir.html, examen_claves.js, dist-publico/ y __pycache__/', all(x in gi for x in ('docente/', 'corregir.html', 'examen_claves.js', 'dist-publico/', '__pycache__/')))

# Git: nada privado versionado
if not (RAIZ / '.git').exists():
    aviso('Sin carpeta .git: la comprobación de archivos privados versionados se OMITE (no es un PASS); en CI con Git sí se ejecuta (QA-12)')
if (RAIZ / '.git').exists():
    versionados = subprocess.run(['git', '-C', str(RAIZ), 'ls-files'], capture_output=True, text=True).stdout.splitlines()
    prueba('ningún archivo privado está versionado en Git', not [f for f in versionados if any(p in f for p in PRIVADO)])
sys.exit(0 if resumen() else 1)
