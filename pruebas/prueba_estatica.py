# -*- coding: utf-8 -*-
"""Revisión estática del código fuente: nada de lo que escribe la persona llega a innerHTML y no hay APIs peligrosas ni de red. No necesita navegador."""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RESULTADOS = []


# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion))
    print(('  PASA ' if condicion else '  FALLA'), nombre, ('— ' + str(detalle)[:200]) if (detalle and not condicion) else '')


archivos = sorted((RAIZ / 'fuente' / 'js').glob('*.js'))
codigo = {a.name: a.read_text(encoding='utf-8') for a in archivos}
plantillas = ''.join(p.read_text(encoding='utf-8') for p in list((RAIZ / 'fuente').glob('plantilla*.html')) + list((RAIZ / 'fuente' / 'html').glob('*.html')))

print('\n1. NADA DE LO QUE ESCRIBE LA PERSONA LLEGA A innerHTML')
# Lo que escribe la persona o viene de un archivo: valores de campos, nombres de perfil, avatar y datos de la dirección de la página
PELIGROSOS = re.compile(r'\.value\b|perfil\.nombre|estadoJuego\.nombre|almacen\.perfiles|location\.hash|\.files\b|lector\.result')
# El avatar se convierte en dibujo con avatarSvg, que solo acepta códigos de piezas conocidas (lo prueba prueba_avatares.py)
PERMITIDOS = ('avatarSvg(',)
asignaciones = []; sospechosas = []
for nombre, texto in codigo.items():
    for m in re.finditer(r'\.innerHTML\s*=([^;]*);', texto):
        asignaciones.append(nombre)
        derecha = m.group(1)
        if PELIGROSOS.search(derecha) and not any(p in derecha for p in PERMITIDOS):
            sospechosas.append((nombre, derecha.strip()[:80]))
prueba(f'se han revisado {len(asignaciones)} asignaciones a innerHTML', len(asignaciones) >= 40, len(asignaciones))
prueba('ninguna recibe valores de campos, nombres de perfil, archivos ni la dirección de la página', not sospechosas, sospechosas)

print('\n2. SIN APIS PELIGROSAS NI DE RED')
for etiqueta, patron in [('eval o new Function', r'\beval\(|new Function\('), ('document.write', r'document\.write'), ('insertAdjacentHTML', r'insertAdjacentHTML'),
                         ('fetch, XHR, WebSocket, sendBeacon o importScripts', r'\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts'), ('cookies', r'document\.cookie'),
                         ('direcciones javascript:', r'javascript:')]:
    encontrados = [n for n, t in codigo.items() if re.search(patron, t)]
    prueba(f'el código no usa {etiqueta}', not encontrados, encontrados)
prueba('ningún enlace con target="_blank" sin noopener en las plantillas', not re.findall(r'target="_blank"(?![^>]*noopener)', plantillas))
prueba('window.open siempre lleva noopener', all('noopener' in m for m in re.findall(r'window\.open\([^)]*\)', ''.join(codigo.values()))))

print(f'\nRESULTADO: {sum(RESULTADOS)} de {len(RESULTADOS)} comprobaciones superadas')
raise SystemExit(0 if all(RESULTADOS) else 1)
