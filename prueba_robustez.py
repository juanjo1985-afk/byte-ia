"""Pruebas de robustez: localStorage bloqueado o corrupto, nombres raros, máximo de perfiles, imágenes y vídeo del docente e impresión."""
import asyncio, json, os, struct, zlib
from playwright.async_api import async_playwright
from comun import *
HALLAZGOS=[]
# Guarda y muestra un hallazgo con su gravedad y su área.
def hallazgo(sev, area, texto): HALLAZGOS.append((sev,area,texto)); print(f'[{sev}] {area}: {texto}')
# Muestra una comprobación correcta.
def ok(area, texto): print(f'   OK  {area}: {texto}')

# Crea en disco un PNG de color liso del tamaño indicado.
def png_pequeno(ruta, ancho=64, alto=32):
    filas = b''.join(b'\x00' + bytes([90, 130, 255]) * ancho for _ in range(alto))
    # Construye un trozo de PNG: longitud, tipo, datos y suma de comprobación CRC.
    def trozo(t, d): c = struct.pack('>I', len(d)) + t + d; return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    open(ruta, 'wb').write(b'\x89PNG\r\n\x1a\n' + trozo(b'IHDR', struct.pack('>IIBBBBB', ancho, alto, 8, 2, 0, 0, 0)) + trozo(b'IDAT', zlib.compress(filas)) + trozo(b'IEND', b''))

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        # ---------- A. Almacenamiento bloqueado (modo privado, política del centro…) ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}); await contexto.add_init_script("""
          const lanzar = () => { throw new DOMException('bloqueado', 'SecurityError'); };
          Object.defineProperty(window, 'localStorage', { get: lanzar });""")
        pag = await contexto.new_page(); errores=[]; pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(URL); await pag.fill('#campo-nuevo-nombre','Eva'); await pag.click('#boton-crear-perfil')
        if await pag.is_visible('#vista-mapa') and not errores: ok('almacenamiento bloqueado', 'la app arranca y crea perfil sin localStorage')
        else: hallazgo('ALTA','almacenamiento bloqueado', f'la app falla: mapa={await pag.is_visible("#vista-mapa")} errores={errores[:2]}')
        await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        await pag.click('#juego-mision-1 [data-valor="animal"]')
        ok('almacenamiento bloqueado', 'se puede jugar'); await contexto.close()

        # ---------- B. Datos guardados corruptos ----------
        for etiqueta, valor in [('JSON roto', '{no es json'), ('tipo equivocado', '[1,2,3]'), ('perfiles no es lista', '{"perfiles":"hola"}'),
                                ('perfil con basura', '{"perfiles":[null, 5, {"nombre":123}, {"nombre":"Ok","estrellasPorMision":"x","completadas":{"a":1},"racha":5}]}')]:
            contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page(); errores=[]; pag.on('pageerror', lambda e: errores.append(str(e)))
            await pag.goto(URL); await pag.evaluate("(v) => localStorage.setItem('chispa-ia-perfiles-v3', v)", valor); await pag.reload()
            visible = await pag.is_visible('#vista-perfiles')
            if visible and not errores: ok('datos corruptos', f'{etiqueta}: arranca bien')
            else: hallazgo('ALTA','datos corruptos', f'{etiqueta}: visible={visible} errores={errores[:2]}')
            await contexto.close()

        # ---------- C. Nombres de perfil raros ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page()
        await pag.goto(URL)
        for nombre in ['A', 'Ana María', 'ÁÉÍÓÚ ñÑ', '😀😀', '<script>alert(1)</script>', 'x'*40, '  espacios  ', 'Juan Pérez López', '12345', 'ana@correo.com']:
            await pag.fill('#campo-nuevo-nombre', nombre); await pag.click('#boton-crear-perfil'); await pag.wait_for_timeout(120)
            en_mapa = await pag.is_visible('#vista-mapa'); aviso = (await pag.inner_text('#aviso-perfiles')).strip()
            guardado = await pag.evaluate("() => { const d = JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')||'{\"perfiles\":[]}'); return d.perfiles.map(p=>p.nombre); }")
            print(f'   nombre {nombre[:22]!r:26} -> {"MAPA " if en_mapa else "bloq. "} {aviso[:60]!r}')
            if en_mapa:
                titulo = await pag.text_content('.heroe-saludo')
                if '<script>' in titulo and await pag.evaluate('window.__x === 1'): hallazgo('ALTA','nombres','se ejecuta código')
                await pag.click('#boton-usuario')
        # ---------- D. Máximo de perfiles ----------
        await pag.evaluate("""() => { const d = JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')); while (d.perfiles.length < 12) d.perfiles.push({id:'x'+d.perfiles.length, nombre:'P'+d.perfiles.length, avatar:'ninja', estrellasPorMision:[], completadas:[]}); localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d)); }""")
        await pag.reload()
        oculto = await pag.evaluate("document.getElementById('zona-nuevo-perfil').hidden")
        (ok if oculto else lambda *a: hallazgo('MEDIA','perfiles','con 12 perfiles sigue visible el formulario para crear más'))('máximo de perfiles', 'el formulario se oculta con 12 perfiles')
        await contexto.close()

        # ---------- E. Botón «atrás» del navegador (muy usado en móvil) ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page()
        await pag.goto('about:blank'); await pag.goto(URL)
        await pag.fill('#campo-nuevo-nombre','Eva'); await pag.click('#boton-crear-perfil')
        await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        await pag.go_back(); await pag.wait_for_timeout(400)
        url_actual = pag.url
        if 'index.html' not in url_actual: hallazgo('ALTA','navegación', f'«Atrás» desde una misión SALE de la app (va a {url_actual}) en vez de volver al mapa')
        else: ok('navegación', f'«Atrás» se queda en la app ({url_actual})')
        await contexto.close()

        # ---------- F. Imágenes del docente y vídeo propio en http ----------
        sitio = CARPETA_SITIO
        png_pequeno(f'{sitio}/imagenes/mision1-comparacion.png')
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page()
        await pag.goto(URL); await pag.fill('#campo-nuevo-nombre','Eva'); await pag.click('#boton-crear-perfil')
        await pag.click('[data-accion="ir-mision"][data-numero="1"]'); await pag.click('#vista-mision-1 summary'); await pag.wait_for_timeout(600)
        datos_imagen = await pag.evaluate("(()=>{const i=document.querySelector('#vista-mision-1 img'); return {src:i.currentSrc||i.src, ancho:i.naturalWidth}})()")
        if 'imagenes/mision1-comparacion.png' in datos_imagen['src'] and datos_imagen['ancho']>0: ok('imagen del docente', 'si subes imagenes/mision1-comparacion.png, la app la usa')
        else: hallazgo('ALTA','imagen del docente', f'no se usa la imagen subida: {datos_imagen}')
        datos_imagen_ausente = await pag.evaluate("(()=>{const i=document.querySelector('#vista-mision-3 img'); return {src:(i.currentSrc||i.src).slice(0,70), ancho:i.naturalWidth}})()")
        print('   imagen que falta (misión 3) muestra:', datos_imagen_ausente)
        await pag.click('#vista-mision-1 [data-accion="abrir-video"]')
        try:
            await pag.wait_for_selector('#historia-animada:not([hidden])', timeout=5000); ok('vídeo', 'sin explicacion.mp4 sale la explicación en diapositivas')
        except Exception:
            hallazgo('ALTA','vídeo','sin explicacion.mp4 no aparece la explicación de respaldo')
        os.remove(f'{sitio}/imagenes/mision1-comparacion.png'); os.rmdir(f'{sitio}/imagenes')
        await contexto.close()

        # ---------- G. Impresión del diploma ----------
        contexto = await nav.new_context(viewport={'width':800,'height':1000}); pag = await contexto.new_page()
        await pag.goto(URL)
        await pag.evaluate("""() => { localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify({version:3, ajustes:{desbloquearTodo:false}, perfiles:[{id:'p1', nombre:'Eva', avatar:'robot', estrellasPorMision:[3,3,3,3,0,0,0,0,0,0,0,0,0,0], completadas:[true,true,true,true,false,false,false,false,false,false,false,false,false,false]}]})); }""")
        await pag.reload(); await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.click('.zona-diploma-mapa [data-accion="ir-diploma"]')
        await pag.emulate_media(media='print'); await pag.wait_for_timeout(300)
        visibles = await pag.evaluate("""() => { const v=[]; document.querySelectorAll('body *').forEach(e => { const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if (cs.visibility==='visible' && r.width>0 && r.height>0 && !e.closest('#diploma-imprimible') && !e.closest('[hidden]') && e.children.length===0 && (e.textContent||'').trim()) v.push(e.tagName+'.'+(e.className||'')+' «'+e.textContent.trim().slice(0,20)+'»'); }); return v.slice(0,8); }""")
        if visibles: hallazgo('MEDIA','impresión', f'al imprimir salen cosas fuera del diploma: {visibles}')
        else: ok('impresión', 'solo se imprime el diploma')
        await contexto.close()
        await nav.close()
asyncio.run(principal())
print('\nTOTAL HALLAZGOS:', len(HALLAZGOS))
