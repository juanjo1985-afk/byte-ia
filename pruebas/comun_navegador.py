# -*- coding: utf-8 -*-
"""Base de las pruebas en navegador dirigidas por los JSON (misiones y módulo).

Construye ``dist-publico/`` con ``herramientas/construir_dist.py`` y sirve UNA
COPIA de ese artefacto publicado bajo la subruta ``/byte-ia/`` por HTTP en un
puerto libre (como GitHub Pages de proyecto): el QA prueba lo que se publica,
con sus rutas relativas, no dos HTML sueltos de la raíz (hallazgo QA-02).
Lee de ``modulos/ai-criterio/datos/misiones/`` lo que cada misión debe mostrar.
Nada de listas escritas a mano: si se añade o cambia un JSON, las pruebas lo
siguen. Las capturas van a ``pruebas/salida/`` (ignorada por Git).

El jugador automático (``JS_PASO``) localiza las respuestas correctas leyendo
el JSON de contenido (``respuestas_desde_json``), en castellano y en catalán:
la web pública ya no emite marcas ``data-correcta``/``data-error`` en el DOM
(hallazgos QA-04 y SEG-03)."""
import atexit, json, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from comun import RAIZ, prueba, aviso, resumen   # noqa: F401  (se reexportan para las pruebas)
from allowlist import es_red_conocida

DATOS = RAIZ / 'modulos' / 'ai-criterio' / 'datos' / 'misiones'
SALIDA = RAIZ / 'pruebas' / 'salida'
CLAVE = 'chispa-ia-perfiles-v3'


def cargar_misiones():
    """Devuelve la lista de fichas JSON de las misiones, en orden, tal como las enumera indice.json (y comprobando que existen)."""
    indice = json.loads((DATOS / 'indice.json').read_text(encoding='utf-8'))
    return [json.loads((DATOS / m['archivo'].split('/')[-1]).read_text(encoding='utf-8')) for m in indice['misiones']]


def respuestas_desde_json():
    """Respuestas de las actividades leídas del JSON de contenido, en es y ca.

    Devuelve textos de opciones correctas e incorrectas, etiquetas de zonas de
    caza con y sin error, y la categoría de cada tarjeta por su nombre. Es la
    única fuente del jugador automático: la web no marca las respuestas."""
    datos = json.loads((RAIZ / 'contenido' / 'es' / 'datos.json').read_text(encoding='utf-8'))
    ca = json.loads((RAIZ / 'contenido' / 'ca' / 'traducciones.json').read_text(encoding='utf-8'))
    correctas, incorrectas, con_error, sin_error, tarjetas = set(), set(), set(), set(), {}

    def anadir(conjunto, texto):
        """Definición «anadir» de comun navegador: cumple su papel en la suite y se describe en el código que la usa."""
        if texto:
            conjunto.add(texto)
            if texto in ca:
                conjunto.add(ca[texto])

    def recorrer(nodo):
        """Definición «recorrer» de comun navegador: cumple su papel en la suite y se describe en el código que la usa."""
        if isinstance(nodo, dict):
            if nodo.get('correcta') is True:
                anadir(correctas, nodo.get('texto'))
            if nodo.get('correcta') is False:
                anadir(incorrectas, nodo.get('texto'))
            if nodo.get('error') is True:
                anadir(con_error, nodo.get('etiqueta'))
            if nodo.get('error') is False and 'etiqueta' in nodo:
                anadir(sin_error, nodo.get('etiqueta'))
            if 'nombre' in nodo and 'categoria' in nodo:
                tarjetas[nodo['nombre']] = nodo['categoria']
                if nodo['nombre'] in ca:
                    tarjetas[ca[nodo['nombre']]] = nodo['categoria']
            for valor in nodo.values():
                recorrer(valor)
        elif isinstance(nodo, list):
            for valor in nodo:
                recorrer(valor)

    recorrer(datos)
    return {'correctas': sorted(correctas), 'incorrectas': sorted(incorrectas),
            'conError': sorted(con_error), 'sinError': sorted(sin_error),
            'tarjetas': tarjetas}


# Un paso de juego: pulsa la respuesta correcta que haya a la vista según el
# JSON de contenido (argumento [numeroMision, respuestas]), o avanza.
JS_PASO = """([n, R]) => {
  const v = document.querySelector('#vista-mision-' + n);
  const vis = e => e.getClientRects().length > 0 && !e.disabled && !e.closest('[hidden]');
  const pulsar = e => { e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); };
  const norm = s => (s || '').replace(/\\s+/g, ' ').trim();
  const esTexto = (e, lista) => { const t = norm(e.textContent); return lista.some(x => t.includes(norm(x))); };
  // Tarjetas: la categoría correcta de la tarjeta visible sale del JSON.
  const nombreTarjeta = v.querySelector('.nombre-tarjeta');
  if (nombreTarjeta && R.tarjetas[norm(nombreTarjeta.textContent)]) {
    const categoria = R.tarjetas[norm(nombreTarjeta.textContent)];
    const b = [...v.querySelectorAll('[data-valor]')].find(e => vis(e) && e.getAttribute('data-valor') === categoria);
    if (b) { pulsar(b); return 'tarjeta'; }
  }
  let b = [...v.querySelectorAll('button')].find(e => vis(e) && esTexto(e, R.correctas));
  if (b) { pulsar(b); return 'correcta'; }
  b = [...v.querySelectorAll('.zona-caza')].find(e => vis(e) && !e.disabled && e.getAttribute('aria-pressed') !== 'true' && R.conError.includes(e.getAttribute('aria-label')));
  if (b) { pulsar(b); return 'error-cazado'; }
  b = [...v.querySelectorAll('[data-lab-terminar]')].find(vis); if (b) { pulsar(b); return 'lab-terminar'; }
  b = [...v.querySelectorAll('[data-lab-conclusion]')].find(vis); if (b) { pulsar(b); return 'lab-conclusion'; }
  window.__probadas = window.__probadas || {}; const hechas = (window.__probadas[n] = window.__probadas[n] || []);
  b = [...v.querySelectorAll('[data-lab-probar]')].find(vis);
  if (b) { const e = v.querySelector('[data-lab-opcion][aria-pressed="true"]'); if (e) { hechas.push(e.getAttribute('data-lab-opcion')); } pulsar(b); return 'lab-probar'; }
  b = [...v.querySelectorAll('[data-lab-opcion]')].find(e => vis(e) && e.getAttribute('aria-pressed') !== 'true' && !hechas.includes(e.getAttribute('data-lab-opcion'))); if (b) { pulsar(b); return 'lab-opcion'; }
  const hechos9 = (window.__probadas['c' + n] = window.__probadas['c' + n] || []);
  b = [...v.querySelectorAll('#zona-conjuntos button')].find(e => vis(e) && !hechos9.includes(e.textContent)); if (b) { hechos9.push(b.textContent); pulsar(b); return 'conjunto'; }
  const grupos = [...v.querySelectorAll('.grupo-seleccion')];
  if (grupos.length) {
    const sin = grupos.find(g => !g.querySelector('.ficha[aria-pressed="true"]'));
    if (sin) { pulsar(sin.querySelector('.ficha')); return 'taller-ficha'; }
    b = [...v.querySelectorAll('button')].find(e => vis(e) && /Crear resultado|Crear resultat/.test(e.textContent)); if (b) { pulsar(b); return 'taller-crear'; }
  }
  b = [...v.querySelectorAll('button')].find(e => vis(e) && /^(Siguiente|Següent|Continuar|Terminar|Acabar|Seguir|Ver resultado|Veure resultat|Otra ronda|Una altra ronda)/i.test(e.textContent.trim().replace(/^[^\\wÁ-ú]+/, ''))); if (b) { pulsar(b); return 'avanza'; }
  return null; }"""


def _puerto_libre():
    """Definición « puerto libre» de comun navegador: cumple su papel en la suite y se describe en el código que la usa."""
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def arrancar_servidor(catalan_activo=True):
    """Construye dist-publico/ y sirve una copia bajo /byte-ia/; devuelve la URL de index.html.

    El producto lleva el catalán desactivado hasta su revisión (caso 1 de la
    auditoría fases 0-7). Por defecto la copia servida lo reactiva SOLO en la
    copia temporal, para que las suites CA y la matriz 336 sigan probando el
    contenido catalán sin tocar las páginas del repo. Con
    catalan_activo=False se sirve tal cual se publica."""
    resultado = subprocess.run([sys.executable, str(RAIZ / 'herramientas' / 'construir_dist.py')],
                               capture_output=True, text=True)
    if resultado.returncode != 0:
        sys.exit('No se pudo construir dist-publico/ para el QA:\n' + resultado.stdout + resultado.stderr)
    carpeta = tempfile.mkdtemp(prefix='byte-ia-dist-')
    shutil.copytree(RAIZ / 'dist-publico', Path(carpeta) / 'byte-ia')
    if catalan_activo:
        # El diccionario no se publica con CA desactivado; se inyecta solo
        # en esta copia temporal de QA para seguir probando el catalán.
        shutil.copy(RAIZ / 'traducciones-ca.js',
                    Path(carpeta) / 'byte-ia' / 'traducciones-ca.js')
        for pagina in (Path(carpeta) / 'byte-ia').glob('*.html'):
            texto = pagina.read_text(encoding='utf-8')
            pagina.write_text(texto.replace('/*catalan-activo*/false', '/*catalan-activo*/true'),
                              encoding='utf-8')
    puerto = _puerto_libre()
    proceso = subprocess.Popen([sys.executable, '-m', 'http.server', str(puerto), '--bind', '127.0.0.1', '--directory', carpeta], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    atexit.register(lambda: (proceso.terminate(), shutil.rmtree(carpeta, ignore_errors=True)))
    url = 'http://127.0.0.1:%d/byte-ia/index.html' % puerto
    for _ in range(50):
        try:
            urllib.request.urlopen(url); return url
        except Exception:
            time.sleep(0.2)
    raise RuntimeError('El servidor de pruebas no arranca')


def estado_completo(total):
    """Perfil de prueba con todas las misiones hechas y el desbloqueo total (la clave y la forma son las de la web)."""
    return {'version': 4, 'ajustes': {'desbloquearTodo': True}, 'perfiles': [{
        'id': 'p1', 'nombre': 'Lucía', 'avatar': 'capucha.visor.lima.ninguno', 'nivelAvatarVisto': 1,
        'estrellasPorMision': [0] * total, 'completadas': [False] * total}]}


def registrar_errores(pag, errores):
    """Errores de página y consola, estricto también con avisos (caso 3).

    console.error y console.warning cuentan, salvo la allowlist única
    (pruebas/allowlist.py): 404 de imagen/vídeo opcionales del docente."""
    pag.on('pageerror', lambda e: errores.append(str(e)))
    def _consola(m):
        """Apunta error/aviso de consola si no es de la allowlist."""
        if m.type in ('error', 'warning') and not es_red_conocida((m.location or {}).get('url', '')):
            errores.append('consola %s: %s' % (m.type, m.text))
    pag.on('console', _consola)


async def abrir(nav, url, total, ancho=390, alto=844, tema='dark'):
    """Definición «abrir» de comun navegador: cumple su papel en la suite y se describe en el código que la usa."""
    ctx = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme=tema)
    pag = await ctx.new_page(); errores = []; registrar_errores(pag, errores)
    await pag.goto(url)
    await pag.evaluate('(a) => localStorage.setItem(a[0], JSON.stringify(a[1]))', [CLAVE, estado_completo(total)]); await pag.reload()
    await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_selector('#vista-mapa:not([hidden])')
    await pag.evaluate('() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAlMapa(); }'); await pag.wait_for_selector('#vista-mapa:not([hidden])')
    return ctx, pag, errores
