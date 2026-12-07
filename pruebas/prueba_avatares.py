"""Pruebas de los avatares: dibujo y validez de las combinaciones, candados por nivel, elegir/guardar/descartar, etiqueta «Nuevo» y aviso de nivel, creación de perfil, tarjeta para compartir, Byte y accesibilidad."""
import asyncio
from playwright.async_api import async_playwright
from comun import *
RESULTADOS = []
# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion)); print(('  PASA ' if condicion else '  FALLA'), nombre, ('— ' + str(detalle)) if (detalle and not condicion) else '')

# Perfil de prueba con ese total de estrellas, ese avatar y el nivel de piezas ya visto.
def estado(estrellas_total, avatar='capucha.visor.lima.ninguno', visto=1):
    estrellas = []; resto = estrellas_total
    for _ in range(14):
        e = min(3, resto); estrellas.append(e); resto -= e
    completadas = [e > 0 for e in estrellas]
    return {'version': 3, 'ajustes': {'desbloquearTodo': False}, 'perfiles': [{'id': 'p1', 'nombre': 'Lucía', 'avatar': avatar, 'nivelAvatarVisto': visto, 'estrellasPorMision': estrellas, 'completadas': completadas}]}

# Abre una página con el estado dado; devuelve (contexto, página, errores de la página).
async def abrir(nav, datos, ancho=390, alto=844, tema='dark'):
    contexto = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme=tema); pag = await contexto.new_page()
    errores = []; pag.on('pageerror', lambda e: errores.append(str(e)))
    await pag.goto(URL)
    await pag.evaluate("(d) => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d))", datos); await pag.reload()
    await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(250)
    return contexto, pag, errores
# Abre la ventana «Tu avatar» desde la tarjeta del jugador.
async def abrir_editor(pag):
    await pag.click('#heroe-jugador button:has-text("Mi avatar")'); await pag.wait_for_selector('#ventana-avatar[open]')
# Lista las opciones con candado (bloqueadas) del editor de avatar.
async def bloqueadas(pag, selector='#editor-avatar-dialogo'):
    return await pag.evaluate("(s) => [...document.querySelectorAll(s + ' .opcion-bloqueada')].map(b => b.getAttribute('aria-label').split('.')[0])", selector)

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. DIBUJO Y VALIDEZ')
        contexto = await nav.new_context(); pag = await contexto.new_page(); await pag.goto(URL)
        r = await pag.evaluate("""() => { let total = 0, malos = []; const parser = new DOMParser(); const lienzo = document.createElement('canvas').getContext('2d');
          for (const cb of cabezasAvatar) for (const ca of carasAvatar) for (const co of coloresAvatar) for (const ef of efectosAvatar) {
            const id = [cb.id, ca.id, co.id, ef.id].join('.'); total++;
            try { const doc = parser.parseFromString(avatarSvg(id), 'image/svg+xml'); if (doc.querySelector('parsererror') || !figurasDeAvatar(id).length) malos.push(id); dibujarAvatarEnLienzo(lienzo, id, 0, 0, 64); } catch (e) { malos.push(id + ' ' + e.message); } }
          return { total, malos: malos.slice(0, 3) }; }""")
        prueba(f'las {r["total"]} combinaciones se dibujan bien en SVG y en lienzo', r['total'] == 600 and not r['malos'], r)
        r = await pag.evaluate("""() => ({ a: resolverIdentificadorAvatar('ninja'), b: resolverIdentificadorAvatar('🦊'), c: resolverIdentificadorAvatar('x.y.z.w'), d: resolverIdentificadorAvatar('__proto__'),
          e: resolverIdentificadorAvatar('constructor'), f: resolverIdentificadorAvatar(null), g: resolverIdentificadorAvatar({}), h: resolverIdentificadorAvatar('corona.visor.oro.aura'), i: resolverIdentificadorAvatar('capucha.visor.lima'),
          j: resolverIdentificadorAvatar('<img src=x onerror=alert(1)>') })""")
        ini = 'capucha.visor.lima.ninguno'
        prueba('los valores raros o peligrosos se convierten en el avatar inicial', r['c'] == r['d'] == r['e'] == r['f'] == r['g'] == r['i'] == r['j'] == ini and r['a'] == ini and r['b'] == ini and r['h'] == 'corona.visor.oro.aura', r)
        r = await pag.evaluate("() => ({ niveles: aspectosAvatar.map(s => nivelNecesarioDeAvatar(s.avatar)), nombres: [1,2,3,4,5].map(nombreDeNivel) })")
        prueba('cada skin pide el nivel de su pieza más difícil (1,1,2,3,4,5)', r['niveles'] == [1, 1, 2, 3, 4, 5], r)
        prueba('los niveles se llaman NPC, Aprendiz, Pro, Crack y Leyenda', r['nombres'] == ['NPC', 'Aprendiz', 'Pro', 'Crack', 'Leyenda'], r)
        n = await pag.evaluate("() => ({ total: listaNivelesJugador.length, nombres: listaNivelesJugador.map(x => x.nombre), minimos: listaNivelesJugador.map(x => x.minimo), "
                               "en41: nivelDelJugador(41).actual.nombre, en60: nivelDelJugador(60).actual.nombre, en111: nivelDelJugador(111).actual.nombre, sigueDe111: nivelDelJugador(111).siguiente, "
                               "sigueDe41: nivelDelJugador(41).siguiente && nivelDelJugador(41).siguiente.nombre, ultimoMenorQueTotal: listaNivelesJugador[listaNivelesJugador.length - 1].minimo < TOTAL_ESTRELLAS })")
        prueba('hay 8 niveles y los cinco de siempre conservan sus umbrales (nadie baja de nivel)', n['total'] == 8 and n['minimos'][:5] == [0, 7, 16, 28, 40] and n['nombres'][:5] == ['NPC', 'Aprendiz', 'Pro', 'Crack', 'Leyenda'], n)
        prueba('los tres niveles nuevos son Maestro, Sabio y Mito y el último se alcanza antes de las 111 estrellas', n['nombres'][5:] == ['Maestro', 'Sabio', 'Mito'] and n['ultimoMenorQueTotal'], n)
        prueba('con 41 estrellas ya no es el nivel máximo: sigue siendo Leyenda y falta Maestro', n['en41'] == 'Leyenda' and n['sigueDe41'] == 'Maestro' and n['en60'] == 'Maestro', n)
        prueba('con las 111 estrellas se llega a Mito y no hay siguiente nivel', n['en111'] == 'Mito' and n['sigueDe111'] is None, n)
        await contexto.close()

        print('\n2. CANDADOS SEGÚN EL NIVEL (7, 16, 28 y 40 estrellas)')
        for estrellas, nivel, esperadas in [(0, 1, 17), (7, 2, 13), (16, 3, 8), (28, 4, 4), (40, 5, 0)]:
            contexto, pag, errores = await abrir(nav, estado(estrellas, visto=nivel)); await abrir_editor(pag)
            n = await pag.locator('#editor-avatar-dialogo .opcion-bloqueada').count()
            pista = await pag.inner_text('#editor-avatar-dialogo .editor-pista')
            prueba(f'con {estrellas} estrellas (nivel {nivel}) quedan {esperadas} opciones con candado', n == esperadas and f'nivel {nivel}' in pista, (n, pista[:50]))
            if nivel == 5:
                await pag.locator('#editor-avatar-dialogo .aspecto-opcion').nth(5).click()
                prueba('en nivel 5 se puede elegir la skin legendaria «Rey»', await pag.inner_text('#editor-avatar-dialogo .editor-nombre') == 'Rey')
            await contexto.close()

        print('\n3. ELEGIR, GUARDAR Y DESCARTAR')
        contexto, pag, errores = await abrir(nav, estado(7, visto=2)); await abrir_editor(pag)
        antes = await pag.inner_html('#avatar-usuario')
        await pag.locator('#editor-avatar-dialogo .aspecto-opcion').nth(2).click()
        prueba('elegir la skin Fénix la marca y muestra su nombre', await pag.inner_text('#editor-avatar-dialogo .editor-nombre') == 'Fénix' and await pag.get_attribute('#editor-avatar-dialogo .aspecto-opcion >> nth=2', 'aria-pressed') == 'true')
        await pag.get_by_text('Personalizar piezas').click() if not await pag.is_visible('#editor-avatar-dialogo .pieza-opcion >> nth=0') else None
        await pag.locator('#editor-avatar-dialogo [aria-label="Color Cian"]').click()
        prueba('cambiar una pieza deja un avatar «Personalizado»', await pag.inner_text('#editor-avatar-dialogo .editor-nombre') == 'Personalizado')
        await pag.click('[data-accion="cerrar-avatar"]'); await pag.wait_for_timeout(150)
        prueba('cerrar sin guardar no cambia el avatar', await pag.inner_html('#avatar-usuario') == antes)
        await abrir_editor(pag)
        prueba('al volver a abrir, el editor parte del avatar guardado', await pag.inner_text('#editor-avatar-dialogo .editor-nombre') == 'Glitch')
        await pag.locator('#editor-avatar-dialogo .aspecto-opcion').nth(2).click(); await pag.click('[data-accion="guardar-avatar"]'); await pag.wait_for_timeout(250)
        guardado = await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].avatar")
        prueba('guardar actualiza el perfil', guardado == 'cresta.mascara.magenta.ninguno', guardado)
        iguales = await pag.evaluate("() => { const n = s => s.replace(/avatar-recorte-\\d+/g, 'x'); return n(document.getElementById('avatar-usuario').innerHTML) === n(document.querySelector('#heroe-jugador .avatar-perfil').innerHTML); }")
        prueba('guardar actualiza el avatar de la cabecera y del héroe (y cambia respecto al anterior)', iguales and await pag.inner_html('#avatar-usuario') != antes)
        await pag.wait_for_function("document.getElementById('asistente-texto').textContent.includes('look')", timeout=3000)
        prueba('el diálogo se cierra y Byte lo celebra', not await pag.is_visible('#ventana-avatar') and 'look' in await pag.inner_text('#asistente-texto'))
        await pag.reload(); await pag.click('.tarjeta-perfil button:has-text("Jugar")')
        prueba('el avatar guardado sigue ahí tras recargar', await pag.evaluate("estadoJuego.avatar") == 'cresta.mascara.magenta.ninguno')
        prueba('sin errores de JavaScript', not errores, errores)
        await contexto.close()

        print('\n4. ETIQUETA «NUEVO» Y AVISO AL SUBIR DE NIVEL')
        contexto, pag, errores = await abrir(nav, estado(16, visto=1))
        prueba('con piezas sin ver, «Mi avatar» lleva la etiqueta «Nuevo»', await pag.locator('[data-accion="abrir-avatar"] .insignia-nuevo').count() == 1)
        await abrir_editor(pag)
        prueba('al abrir el editor la etiqueta desaparece', await pag.locator('[data-accion="abrir-avatar"] .insignia-nuevo').count() == 0)
        visto = await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].nivelAvatarVisto")
        prueba('y se recuerda que ya las ha visto', visto == 3, visto)
        await pag.click('[data-accion="cerrar-avatar"]'); await pag.reload(); await pag.click('.tarjeta-perfil button:has-text("Jugar")')
        prueba('tras recargar la etiqueta no vuelve', await pag.locator('[data-accion="abrir-avatar"] .insignia-nuevo').count() == 0)
        await contexto.close()
        contexto, pag, errores = await abrir(nav, estado(5, visto=1))
        prueba('un perfil nuevo no tiene etiqueta «Nuevo»', await pag.locator('[data-accion="abrir-avatar"] .insignia-nuevo').count() == 0)
        await pag.evaluate("completarMision(14, 3)"); await pag.wait_for_function("document.getElementById('asistente-texto').textContent.includes('Subes al nivel')", timeout=3000)
        texto = await pag.inner_text('#asistente-texto')
        prueba('al subir de nivel Byte avisa de las piezas nuevas', 'Subes al nivel 2: Aprendiz' in texto and 'piezas nuevas' in texto, texto)
        await pag.evaluate("pintarHeroe()")
        prueba('y aparece la etiqueta «Nuevo»', await pag.locator('[data-accion="abrir-avatar"] .insignia-nuevo').count() == 1)
        await pag.evaluate("completarMision(13, 1)"); await pag.wait_for_function("(previo) => document.getElementById('asistente-texto').textContent !== previo", arg=texto, timeout=3000)
        prueba('si no se sube de nivel, no se repite el aviso', 'Subes al nivel' not in await pag.inner_text('#asistente-texto'))
        await contexto.close()

        print('\n5. CREAR PERFIL, IMAGEN PARA COMPARTIR Y BYTE')
        contexto = await nav.new_context(viewport={'width': 390, 'height': 844}); pag = await contexto.new_page(); await pag.goto(URL)
        n = await pag.locator('#avatares-perfil .opcion-bloqueada').count()
        prueba('al crear perfil solo hay disponibles las piezas del nivel 1 (17 con candado)', n == 17, n)
        await pag.fill('#campo-nuevo-nombre', 'Eva'); await pag.locator('#avatares-perfil .aspecto-opcion').nth(1).click(); await pag.click('#boton-crear-perfil')
        prueba('el avatar elegido al crear el perfil se guarda', await pag.evaluate("estadoJuego.avatar") == 'casco.gafas.cian.ninguno')
        await pag.click('#asistente-orbe', force=True)
        for q in ['cómo desbloqueo las skins', 'cómo cambio mi avatar']:
            await pag.fill('#chat-campo', q); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(600)
            r = await pag.evaluate("(()=>{const l=document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].textContent})()")
            prueba(f'Byte responde a «{q}»', 'Mi avatar' in r and '7' in r and '16' in r and '28' in r and '40' in r, r[:90])
        await contexto.close()
        contexto = await nav.new_context(); pag = await contexto.new_page(); await pag.goto(URL)
        px = await pag.evaluate("""() => { const c = document.createElement('canvas'); c.width = 100; c.height = 100; const x = c.getContext('2d');
          dibujarAvatarEnLienzo(x, 'corona.visor.oro.aura', 0, 0, 100); const d = x.getImageData(50, 92, 1, 1).data; const f = x.getImageData(2, 2, 1, 1).data;
          return { hombros: [d[0], d[1], d[2]], esquina: f[3] }; }""")
        prueba('el avatar se dibuja en el lienzo de compartir con su color (oro) y recortado en círculo', abs(px['hombros'][0] - 255) < 12 and abs(px['hombros'][1] - 170) < 12 and px['esquina'] == 0, px)
        await contexto.close()

        print('\n6. ACCESIBILIDAD Y MAQUETACIÓN')
        for ancho, alto in [(320, 568), (390, 844), (1280, 800)]:
            contexto, pag, errores = await abrir(nav, estado(16, visto=3), ancho, alto); await abrir_editor(pag)
            d = await pag.evaluate("""() => { const dlg = document.getElementById('ventana-avatar'); const a = dlg.clientWidth; const malos = [];
              dlg.querySelectorAll('button, summary').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && Math.min(r.width, r.height) < 47.5) malos.push(e.textContent.trim().slice(0, 18) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
              const sinNombre = [...dlg.querySelectorAll('button')].filter(b => !(b.getAttribute('aria-label') || b.textContent).trim()).length;
              const ids = {}; document.querySelectorAll('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1);
              return { desborde: dlg.scrollWidth - dlg.clientWidth, pequenos: malos.slice(0, 4), sinNombre, repetidos: Object.entries(ids).filter(([k, v]) => v > 1).map(([k]) => k) }; }""")
            prueba(f'{ancho}×{alto}: sin desborde, botones de al menos 48 px, con nombre y sin ids repetidos', d['desborde'] <= 0 and not d['pequenos'] and d['sinNombre'] == 0 and not d['repetidos'], d)
            await contexto.close()
        contexto, pag, errores = await abrir(nav, estado(0)); await abrir_editor(pag)
        await pag.get_by_text('Personalizar piezas').click() if not await pag.is_visible('#editor-avatar-dialogo .pieza-opcion >> nth=0') else None
        await pag.focus('#editor-avatar-dialogo [aria-label^="Cabeza Orejas"]'); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(100)
        aviso = await pag.inner_text('#editor-avatar-dialogo .editor-aviso')
        prueba('con teclado, una pieza bloqueada explica qué nivel pide', 'nivel 3' in aviso and 'Pro' in aviso, aviso)
        await pag.keyboard.press('Escape'); await pag.wait_for_timeout(150)
        prueba('Esc cierra la ventana del avatar', not await pag.is_visible('#ventana-avatar'))
        await contexto.close()
        await nav.close()
asyncio.run(principal())
print(f'\nRESULTADO: {sum(RESULTADOS)} de {len(RESULTADOS)} comprobaciones superadas')
