# -*- coding: utf-8 -*-
"""Pruebas de publicación: lo que no debe subirse a GitHub y lo que no debe filtrarse al alumnado. No necesita navegador."""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RESULTADOS = []


# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion))
    print(('  PASA ' if condicion else '  FALLA'), nombre, ('— ' + str(detalle)[:160]) if (detalle and not condicion) else '')


print('\n1. LA CLAVE DEL DOCENTE NO SE SUBE')
ignorados = [l.strip() for l in (RAIZ / '.gitignore').read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
prueba('`.gitignore` incluye corregir.html', 'corregir.html' in ignorados, ignorados)
prueba('`.gitignore` sigue ignorando las capturas de las pruebas', 'pruebas/salida/' in ignorados, ignorados)
readme = (RAIZ / 'README.md').read_text(encoding='utf-8')
prueba('el README sigue diciendo que corregir.html está en .gitignore (y ahora es verdad)', 'está en `.gitignore`' in readme)

print('\n2. LA CLAVE NO SE FILTRA AL ALUMNADO')
claves = (RAIZ / 'fuente' / 'js' / 'examen_claves.js').read_text(encoding='utf-8')
explicaciones = [e for e in re.findall(r"explicacion:\s*'([^']{40,})'", claves)]
examen = (RAIZ / 'examen.html').read_text(encoding='utf-8')
prueba('hay explicaciones de claves que comprobar', len(explicaciones) >= 10, len(explicaciones))
filtradas = [e[:50] for e in explicaciones if e[:40] in examen]
prueba('examen.html (el del alumnado) no contiene ninguna explicación de las claves', not filtradas, filtradas)
if (RAIZ / 'corregir.html').exists():
    corregir = (RAIZ / 'corregir.html').read_text(encoding='utf-8')
    prueba('corregir.html sí contiene las claves (es el del docente)', sum(e[:40] in corregir for e in explicaciones) >= 10)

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
