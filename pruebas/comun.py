# -*- coding: utf-8 -*-
"""Utilidades comunes de las pruebas de Byte IA.

Al importar este módulo (``from comun import *``) ocurre esto:

1. Se crea una carpeta temporal con una copia **recién hecha** de ``index.html``.
2. Se levanta un servidor HTTP local, en un puerto libre, que sirve esa carpeta.

Así las pruebas siempre se ejecutan sobre el ``index.html`` actual y por HTTP (como en GitHub Pages),
sin copias manuales y sin escribir nada dentro del proyecto salvo en ``pruebas/salida``.
"""
import asyncio
import atexit
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.async_api import async_playwright

# Carpeta raíz del proyecto y carpeta donde las pruebas dejan capturas y archivos temporales
RAIZ = Path(__file__).resolve().parent.parent


# Cifras del curso leídas del código fuente, para que las pruebas no lleven números fijos que haya que editar al ampliar la web.
def _leer_cifras():
    import re
    datos = (RAIZ / 'fuente' / 'js' / 'js_datos.js').read_text(encoding='utf-8')
    examenes = (RAIZ / 'fuente' / 'js' / 'js_datos_examenes.js').read_text(encoding='utf-8')
    misiones = int(re.search(r'const TOTAL_MISIONES = (\d+);', datos).group(1))
    etapas = len(re.findall(r"\{ numero: \d+, nombre: 'Etapa", datos))
    return {'misiones': misiones, 'etapas': etapas, 'estrellas': misiones * 3,
            'terminos': len(re.findall(r"\{ termino: '", datos)),
            'banco': len(re.findall(r'^ {8}pregunta(?:DeTest|VerdaderoFalso)\(\d+,', examenes, re.M))}


CIFRAS = _leer_cifras()
SALIDA = RAIZ / 'pruebas' / 'salida'
SALIDA.mkdir(parents=True, exist_ok=True)


def _puerto_libre():
    """Pide al sistema un puerto TCP libre para el servidor de pruebas."""
    with socket.socket() as conector:
        conector.bind(('127.0.0.1', 0))
        return conector.getsockname()[1]


def arrancar_servidor():
    """Sirve una copia de ``index.html`` y devuelve ``(carpeta, url)``; se apaga y se borra sola al terminar."""
    origen = RAIZ / 'index.html'
    if not origen.exists():
        sys.exit('No existe index.html: ejecuta antes  python3 herramientas/ensamblar.py')
    carpeta = tempfile.mkdtemp(prefix='byte-ia-pruebas-')
    # Se sirven las tres páginas del proyecto (la web, el examen y la corrección)
    for nombre in ('index.html', 'examen.html'):
        if (RAIZ / nombre).exists():
            shutil.copy(RAIZ / nombre, Path(carpeta) / nombre)
    if (RAIZ / 'docente' / 'corregir.html').exists():   # la corrección es privada (docente/); en la prueba se sirve como corregir.html
        shutil.copy(RAIZ / 'docente' / 'corregir.html', Path(carpeta) / 'corregir.html')
    # Y las tipografías reducidas, para que las pruebas vean lo mismo que verá quien abra la web publicada
    (Path(carpeta) / 'tipografias').mkdir()
    for fuente in (RAIZ / 'tipografias').glob('*.woff'):
        shutil.copy(fuente, Path(carpeta) / 'tipografias' / fuente.name)
    puerto = _puerto_libre()
    proceso = subprocess.Popen([sys.executable, '-m', 'http.server', str(puerto), '--bind', '127.0.0.1', '--directory', carpeta],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Cierra el servidor de pruebas y borra la carpeta temporal al terminar.
    def apagar():
        proceso.terminate()
        shutil.rmtree(carpeta, ignore_errors=True)
    atexit.register(apagar)

    url = 'http://127.0.0.1:' + str(puerto) + '/index.html'
    for _ in range(50):  # espera hasta 10 segundos a que el servidor responda
        try:
            urllib.request.urlopen(url)
            return carpeta, url
        except Exception:
            time.sleep(0.2)
    raise RuntimeError('El servidor de pruebas no arranca')


CARPETA_SITIO, URL = arrancar_servidor()
ORIGEN = URL.rsplit('/', 1)[0]  # por ejemplo  http://127.0.0.1:43353  (sirve para distinguir lo propio de lo ajeno)
# Direcciones de las páginas del examen (alumnado y docente)
URL_EXAMEN = ORIGEN + '/examen.html'
URL_CORRECCION = ORIGEN + '/corregir.html'
RESULTADOS = []

# Medidor de contraste de texto (WCAG): se ejecuta dentro de la página y devuelve los elementos con contraste insuficiente
JS_CONTRASTE = """() => {
  function rgba(c){ const m=c.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p=m[1].split(',').map(x=>parseFloat(x)); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
  function fondo(e){ let n=e; let acumulado={r:0,g:0,b:0,a:0}; const capas=[]; while(n && n.nodeType===1){ const bg=rgba(getComputedStyle(n).backgroundColor); if(bg && bg.a>0){ capas.push(bg); if(bg.a>=0.99) break; } n=n.parentElement; }
    let base={r:255,g:255,b:255}; for(let i=capas.length-1;i>=0;i--){ const c=capas[i]; base={r:c.r*c.a+base.r*(1-c.a), g:c.g*c.a+base.g*(1-c.a), b:c.b*c.a+base.b*(1-c.a)}; } return base; }
  function lum(c){ const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
  const malos={}; document.querySelectorAll('body *').forEach(e => {
    if (e.children.length>0 && ![...e.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())) return;
    const txt=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim(); if(!txt) return;
    const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(r.width===0||r.height===0||cs.visibility==='hidden'||e.closest('[hidden]')||e.closest('svg')||e.closest('dialog:not([open])')||e.closest('[aria-hidden="true"]')) return;
    if (e.matches(':disabled')) return;
    const fg=rgba(cs.color); const bg=fondo(e); if(!fg) return; const L1=lum({r:fg.r*fg.a+bg.r*(1-fg.a),g:fg.g*fg.a+bg.g*(1-fg.a),b:fg.b*fg.a+bg.b*(1-fg.a)}), L2=lum(bg);
    const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); const grande = parseFloat(cs.fontSize)>=24 || (parseFloat(cs.fontSize)>=18.66 && parseInt(cs.fontWeight)>=700);
    if (ratio < (grande?3:4.5)) { const k=(e.className||e.tagName).toString().split(' ')[0]+' '+ratio.toFixed(2); malos[k]=(malos[k]||0)+1; }
  }); return malos; }"""


# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion))
    print(('  PASA ' if condicion else '  FALLA'), nombre, ('— ' + str(detalle)[:160]) if (detalle and not condicion) else '')

# Muestra cuántas comprobaciones se han superado y termina con código de salida 1 si alguna ha fallado.
def resumen():
    print(f'\nRESULTADO: {sum(RESULTADOS)} de {len(RESULTADOS)} comprobaciones superadas')
    if not all(RESULTADOS):
        sys.exit(1)

# Crea el estado de localStorage de un perfil de prueba con ese total de estrellas repartido de 3 en 3 por las 14 misiones.
def estado(estrellas_total=16, reto=False):
    est = []; resto = estrellas_total
    for _ in range(14):
        e = min(3, resto); est.append(e); resto -= e
    return {'version': 3, 'ajustes': {'desbloquearTodo': False}, 'perfiles': [{'id': 'p1', 'nombre': 'Lucía', 'avatar': 'capucha.visor.lima.ninguno', 'nivelAvatarVisto': 5,
            'sonido': True, 'vibracion': False, 'voz': False, 'estrellasPorMision': est, 'completadas': [e > 0 for e in est]}]}

# Abre una página nueva del navegador con el estado dado guardado de antemano, el tamaño y el tema indicados; devuelve (contexto, página, errores de la página).
async def abrir(nav, datos=None, ancho=390, alto=844, tema='dark', permisos=None):
    contexto = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme=tema, permissions=permisos or [])
    pag = await contexto.new_page()
    errores = []; pag.on('pageerror', lambda e: errores.append(str(e)))
    await pag.goto(URL)
    if datos is not None:
        await pag.evaluate("(d) => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d))", datos); await pag.reload()
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(250)
    return contexto, pag, errores

# Abre el panel del chat de Byte pulsando el orbe y espera a que se vea.
async def abrir_chat(pag):
    await pag.click('#asistente-orbe', force=True); await pag.wait_for_selector('#chat-panel:not([hidden])')

# Escribe una pregunta en el chat de Byte, la envía con Intro y espera a que aparezca la respuesta.
async def preguntar(pag, pregunta):
    antes = await pag.evaluate("document.querySelectorAll('#chat-mensajes li').length")
    await pag.fill('#chat-campo', pregunta); await pag.keyboard.press('Enter')
    await pag.wait_for_function("(n) => { const l = document.querySelectorAll('#chat-mensajes li'); return l.length >= n + 2 && !l[l.length-1].classList.contains('mensaje-escribiendo'); }", arg=antes, timeout=5000)
    return await pag.evaluate("() => { const l = document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].childNodes[0].textContent; }")

# Devuelve el identificador de la regla de Byte que contestaría a esa pregunta, sin pasar por el chat.
async def regla_de(pag, pregunta):
    return await pag.evaluate("(q) => elegirRespuesta(q).regla.id", pregunta)


# Contesta el examen de bloque que está abierto: acierta las primeras «aciertos» preguntas y falla las demás. Termina en la pantalla de resultado.
async def hacer_examen(pag, aciertos):
    total = await pag.evaluate("examenActual.preguntas.length")
    for i in range(total):
        posicion = await pag.evaluate("([i, acertar]) => { const it = examenActual.preguntas[i]; return it.opciones.findIndex(o => (o.original === it.pregunta.correcta) === acertar); }", [i, i < aciertos])
        await pag.locator('.examen-opcion').nth(posicion).click()
        await pag.click('#boton-examen-siguiente')
    await pag.wait_for_selector('.examen-resultado')


# Aprueba el examen de una etapa desde el mapa (con todas las preguntas bien) y vuelve al mapa
async def aprobar_examen(pag, etapa):
    await pag.click(f'[data-examen-etapa="{etapa}"] button[data-accion="ir-examen"]')
    await pag.wait_for_selector('#contenido-examen-bloque fieldset')
    await hacer_examen(pag, 8)
    await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
    await pag.wait_for_selector('#vista-mapa:not([hidden])')


# Simula que ha pasado un día: los exámenes de bloque ya hechos y el examen a medias pasan a ser de una fecha antigua (solo se puede hacer un examen al día)
async def pasar_un_dia(pag):
    await pag.evaluate("() => { Object.keys(estadoJuego.examenes).forEach(k => { estadoJuego.examenes[k].ultimoDia = '2000-01-01'; }); if (estadoJuego.examenEnCurso) { estadoJuego.examenEnCurso.dia = '2000-01-01'; } guardarProgreso(); pintarMapa(); }")

