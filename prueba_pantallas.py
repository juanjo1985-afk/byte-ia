"""Revisa desbordes y tamaño de los botones en 7 tamaños de pantalla, de 320 × 568 a 1920 × 1080 y en horizontal."""
import asyncio, json, os, base64
from playwright.async_api import async_playwright
from comun import *
HALLAZGOS=[]
# Guarda y muestra un hallazgo con su gravedad y su área.
def hallazgo(sev, area, texto): HALLAZGOS.append((sev,area,texto)); print(f'[{sev}] {area}: {texto}')

PANTALLAS = [(320,568),(360,640),(390,844),(768,1024),(1280,800),(1920,1080),(844,390)]
JS_DESBORDE = """() => {
  const ancho = document.documentElement.clientWidth; const malos = [];
  document.querySelectorAll('body *').forEach(e => {
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none' || e.closest('[hidden]') || e.closest('svg') || e.closest('.confeti')) return;
    if (e.closest('dialog:not([open])')) return;
    if (r.right > ancho + 1 || r.left < -1) malos.push((e.id ? '#'+e.id : e.tagName.toLowerCase()+'.'+(e.className.baseVal||e.className).toString().split(' ')[0]) + ' ['+Math.round(r.left)+'→'+Math.round(r.right)+']');
  });
  return { scroll: document.documentElement.scrollWidth - ancho, malos: malos.slice(0,6) };
}"""
JS_TARGETS = """() => {
  const malos = [];
  document.querySelectorAll('button, a[href], input:not([type=hidden]):not(.oculto-visualmente), summary, select, textarea, [role=button]').forEach(e => {
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('dialog:not([open])') || e.closest('svg')) return;
    if (e.tagName==='A' && e.closest('p')) return;
    if (Math.min(r.width, r.height) < 44) malos.push((e.id ? '#'+e.id : e.tagName.toLowerCase()+'.'+e.className.toString().split(' ')[0]) + ' ' + Math.round(r.width)+'×'+Math.round(r.height) + ' «' + (e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,22) + '»');
  });
  return malos;
}"""

# Crea un perfil con ese nombre.
async def crear_perfil(pag, nombre='Pablo'):
    await pag.fill('#campo-nuevo-nombre', nombre); await pag.click('#boton-crear-perfil')

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        # ---------- 1. Carga como en GitHub Pages: errores de consola y peticiones fallidas ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}, color_scheme='dark'); pag = await contexto.new_page()
        consola=[]; fallidas=[]
        pag.on('console', lambda m: consola.append(m.text) if m.type=='error' else None)
        pag.on('pageerror', lambda e: consola.append('EXCEPCIÓN '+str(e)))
        pag.on('requestfailed', lambda r: fallidas.append(r.url.split('?')[0][-60:]))
        pag.on('response', lambda r: fallidas.append(f'{r.status} '+r.url.split('?')[0][-60:]) if r.status>=400 else None)
        await pag.goto(URL); await pag.wait_for_timeout(1500)
        print('Peticiones fallidas al cargar:', sorted(set(fallidas)))
        print('Errores de consola:', sorted(set(consola)))
        await contexto.close()

        # ---------- 2. Desbordes y tamaño de botones en cada pantalla y vista ----------
        for ancho, alto in PANTALLAS:
            contexto = await nav.new_context(viewport={'width':ancho,'height':alto}, color_scheme='dark'); pag = await contexto.new_page()
            await pag.goto(URL)
            vistas = []
            # Mide desbordes y botones pequeños en el tamaño actual y los anota como hallazgos (graves si hay desplazamiento horizontal).
            async def medir(nombre):
                d = await pag.evaluate(JS_DESBORDE)
                if d['scroll']>0 or d['malos']: hallazgo('ALTA' if d['scroll']>0 else 'MEDIA', f'{ancho}×{alto}', f'desborde en «{nombre}»: scroll {d["scroll"]}px, {d["malos"]}')
                t = await pag.evaluate(JS_TARGETS)
                if t: vistas.append((nombre,t))
            await medir('perfiles'); await crear_perfil(pag); await pag.wait_for_timeout(300); await medir('mapa')
            await pag.click('[data-accion="ir-mision"][data-numero="1"]'); await pag.wait_for_timeout(300); await medir('misión 1')
            await pag.click('#vista-mision-1 summary'); await medir('misión 1 (teoría abierta)')
            await pag.click('#vista-mision-1 [data-accion="ir-mapa"]')
            await pag.click('[data-accion="ir-reto"]'); await pag.wait_for_timeout(300); await medir('reto')
            await pag.click('#vista-reto [data-accion="ir-mapa"]')
            await pag.click('#heroe-jugador button:has-text("Glosario")'); await pag.wait_for_timeout(300); await medir('glosario'); await pag.keyboard.press('Escape')
            await pag.click('#heroe-jugador button:has-text("Ajustes")'); await pag.wait_for_timeout(300); await medir('ajustes'); await pag.keyboard.press('Escape')
            await pag.click('#heroe-jugador button:has-text("Compartir")'); await pag.wait_for_timeout(300); await medir('compartir'); await pag.keyboard.press('Escape')
            await pag.click('#asistente-orbe', force=True); await pag.wait_for_timeout(500)
            await medir('chat abierto')
            # ¿Se ve entero el campo de escribir y el botón enviar dentro de la pantalla?
            caja = await pag.evaluate("(()=>{const f=document.getElementById('chat-formulario').getBoundingClientRect(); const c=document.getElementById('chat-panel').getBoundingClientRect(); return {abajo:Math.round(f.bottom), alto:window.innerHeight, arriba:Math.round(c.top), formAlto:Math.round(f.height), msgAlto:Math.round(document.getElementById('chat-mensajes').getBoundingClientRect().height)}})()")
            if caja['abajo']>caja['alto'] or caja['arriba']<0 or caja['msgAlto']<80: hallazgo('ALTA', f'{ancho}×{alto}', f'chat mal encajado: {caja}')
            else: print(f'   chat {ancho}×{alto}: OK {caja}')
            # resumen de botones pequeños (una vez por pantalla)
            for nombre,t in vistas:
                if t: print(f'   botones <44px en {ancho}×{alto} «{nombre}»:', t[:5], '…' if len(t)>5 else '')
            await contexto.close()
        await nav.close()
asyncio.run(principal())
print('\nTOTAL HALLAZGOS:', len(HALLAZGOS))
