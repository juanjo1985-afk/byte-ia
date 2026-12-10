"""Pruebas de juego: uso táctil, doble clic, estrellas, salir de una misión, reloj del modo rápido y desbloqueos. Cada problema se muestra como un hallazgo con su gravedad."""
import asyncio, re
from playwright.async_api import async_playwright
from comun import *
# Muestra un hallazgo con su gravedad y su área.
def hallazgo(sev, area, texto): print(f'[{sev}] {area}: {texto}')
# Muestra una comprobación correcta.
def ok(area, texto): print(f'   OK  {area}: {texto}')
# Crea un perfil con ese nombre.
async def crear(pag, n='Eva'):
    await pag.fill('#campo-nuevo-nombre', n); await pag.click('#boton-crear-perfil')
# Texto del contador de estrellas.
async def estrellas(pag): return (await pag.inner_text('#contador-estrellas')).strip()

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        # ---------- 1. Pantalla táctil (móvil real): el orbe, el chat y los botones ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, device_scale_factor=3,
                                    user_agent='Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')
        pag = await contexto.new_page(); errores=[]; pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(URL); await pag.fill('#campo-nuevo-nombre','Eva'); await pag.tap('#boton-crear-perfil')
        await pag.wait_for_timeout(500)
        await pag.tap('#asistente-orbe', force=True)
        abierto = await pag.is_visible('#chat-panel')
        (ok if abierto else lambda *a: hallazgo('ALTA','táctil','tocar el orbe NO abre el chat'))('táctil', 'tocar el orbe abre el chat')
        await pag.tap('.sugerencia-chat >> nth=1'); await pag.wait_for_timeout(700)
        ult = await pag.evaluate("(()=>{const l=document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].textContent.slice(0,60)})()")
        print('   al tocar un chip responde:', repr(ult))
        await pag.fill('#chat-campo','hola'); await pag.tap('#chat-enviar'); await pag.wait_for_timeout(700)
        ult = await pag.evaluate("(()=>{const l=document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].textContent.slice(0,60)})()")
        print('   al tocar «Enviar» responde:', repr(ult))
        await pag.tap('#chat-cerrar'); cerrado = not await pag.is_visible('#chat-panel')
        (ok if cerrado else lambda *a: hallazgo('MEDIA','táctil','la X del chat no lo cierra'))('táctil', 'la X cierra el chat')
        # ¿el orbe tapa algún botón importante al hacer scroll hasta el final del mapa?
        await pag.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        previo = -1
        for _ in range(40):   # el desplazamiento puede ser suave: se espera a que la página deje de moverse (antes bastaba un tiempo fijo y fallaba con páginas más largas)
            await pag.wait_for_timeout(100); actual = await pag.evaluate("Math.round(window.scrollY)")
            if actual == previo: break
            previo = actual
        tapado = await pag.evaluate("""() => { const o=document.getElementById('asistente-orbe').getBoundingClientRect(); const malos=[];
          document.querySelectorAll('main button:not(:disabled), main a[href], main summary').forEach(e => { const r=e.getBoundingClientRect(); if (r.width===0||e.closest('[hidden]')||(e.checkVisibility && !e.checkVisibility())) return;   // lo que está en un desplegable cerrado no se ve, aunque su recuadro quede a medias
            const cx=Math.max(r.left, Math.min(o.left, r.right)), cy=Math.max(r.top, Math.min(o.top, r.bottom));
            if (r.right>o.left && r.left<o.right && r.bottom>o.top && r.top<o.bottom) malos.push((e.textContent||'').trim().slice(0,25)); }); return malos; }""")
        (hallazgo('MEDIA','orbe flotante', f'al final de la pantalla el orbe tapa: {tapado}') if tapado else ok('orbe flotante', 'al llegar al final del mapa el orbe no tapa ningún botón'))
        print('   errores JS en táctil:', errores or 'ninguno'); await contexto.close()

        # ---------- 2. Juego: doble clic, fallos y repeticiones ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page(); await pag.goto(URL); await crear(pag)
        await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        # doble clic rápido en la respuesta correcta
        await pag.dblclick('#juego-mision-1 [data-valor="animal"]')
        cuenta = await pag.inner_text('#juego-mision-1 .contador-tarjeta')
        # doble clic rápido en «Siguiente»: no debe saltarse una tarjeta
        await pag.dblclick('#juego-mision-1 .zona-siguiente button'); await pag.wait_for_timeout(200)
        cuenta2 = await pag.inner_text('#juego-mision-1 .contador-tarjeta')
        (ok if 'Tarjeta 2 de 10' in cuenta2 else lambda *a: hallazgo('ALTA','juego', f'doble clic en «Siguiente» se salta una tarjeta: {cuenta2}'))('juego', 'doble clic en «Siguiente» no se salta tarjetas')
        await contexto.close()

        # Partida completa fallando siempre una vez por tarjeta → 1 estrella, y repetir no resta
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page(); await pag.goto(URL); await crear(pag)
        await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        cats1 = await pag.evaluate('listaTarjetasEntrenamiento.map(c => c.categoria)'); opc1 = await pag.evaluate('opcionesEntrenamiento.map(o => o.valor)')
        for v in cats1:
            malo = next(o for o in opc1 if o != v)
            await pag.click(f'#juego-mision-1 [data-valor="{malo}"]'); await pag.click(f'#juego-mision-1 [data-valor="{v}"]'); await pag.click('#juego-mision-1 .zona-siguiente button')
        e1 = await estrellas(pag); print('   estrellas tras fallar todo a la primera:', e1)
        (ok if e1.startswith('1 /') else lambda *a: hallazgo('ALTA','estrellas', f'fallando todo debería dar 1 estrella y da {e1}'))('estrellas', 'fallar todo da 1 estrella (mínimo)')
        await pag.click('#juego-mision-1 button:has-text("Repetir")')
        for v in cats1:
            await pag.click(f'#juego-mision-1 [data-valor="{v}"]'); await pag.click('#juego-mision-1 .zona-siguiente button')
        e2 = await estrellas(pag)
        # repetir peor no debe quitar estrellas
        await pag.click('#juego-mision-1 [data-accion="ir-mapa"]'); await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        for v in cats1:
            malo = next(o for o in opc1 if o != v)
            await pag.click(f'#juego-mision-1 [data-valor="{malo}"]'); await pag.click(f'#juego-mision-1 [data-valor="{v}"]'); await pag.click('#juego-mision-1 .zona-siguiente button')
        e3 = await estrellas(pag); print('   estrellas: primera', e1, '| repetida bien', e2, '| repetida mal', e3)
        (ok if e3==e2 else lambda *a: hallazgo('ALTA','estrellas', f'repetir peor quita estrellas: {e2} → {e3}'))('estrellas', 'repetir una misión peor no quita estrellas')

        # ---------- 3. Salir de una misión a medias y volver ----------
        await pag.click('#juego-mision-1 [data-accion="ir-mapa"]'); await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        await pag.click('#juego-mision-1 [data-valor="animal"]'); await pag.click('#juego-mision-1 .zona-siguiente button')
        await pag.click('#vista-mision-1 [data-accion="ir-mapa"]'); await pag.click('[data-accion="ir-mision"][data-numero="1"]')
        c = await pag.inner_text('#juego-mision-1 .contador-tarjeta')
        (ok if 'Tarjeta 1 de 10' in c else lambda *a: hallazgo('MEDIA','juego', f'al volver a una misión a medias no empieza de cero: {c}'))('juego', 'al volver a una misión empieza de cero')

        # ---------- 4. Modo rápido: salir a mitad, volver a entrar varias veces (¿se acumulan temporizadores?) ----------
        await pag.click('#vista-mision-1 [data-accion="ir-mapa"]')
        for _ in range(4):
            await pag.click('[data-accion="ir-rapido"]'); await pag.click('#juego-rapido button:has-text("Empezar")'); await pag.wait_for_timeout(250)
            await pag.click('#vista-rapido [data-accion="ir-mapa"]')
        await pag.click('[data-accion="ir-rapido"]'); await pag.click('#juego-rapido button:has-text("Empezar")')
        t0 = int(await pag.inner_text('#tiempo-rapido')); await pag.wait_for_timeout(2200); t1 = int(await pag.inner_text('#tiempo-rapido'))
        print(f'   reloj tras entrar y salir 5 veces: {t0}s → {t1}s en 2,2 s reales')
        (ok if 1 <= t0 - t1 <= 3 else lambda *a: hallazgo('ALTA','modo rápido', f'el reloj va a velocidad rara: {t0}→{t1}'))('modo rápido', 'el reloj avanza a velocidad normal')
        await contexto.close()

        # ---------- 5. Desbloqueo: no se puede entrar a una misión bloqueada saltándose el botón ----------
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page(); await pag.goto(URL); await crear(pag)
        await pag.evaluate("irAMision(9)"); await pag.wait_for_timeout(200)
        visible9 = await pag.is_visible('#vista-mision-9')
        (hallazgo('ALTA','desbloqueo','se puede entrar a la misión 9 sin desbloquearla') if visible9 else ok('desbloqueo', 'una misión bloqueada no se abre'))
        await contexto.close(); await nav.close()
asyncio.run(principal())
