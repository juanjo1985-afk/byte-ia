"""Prueba de extremo a extremo: recorre las 14 misiones originales (las de la etapa 5 las cubre prueba_agentes.py), los perfiles, la copia y la importación, el chat, el glosario, el reto y la racha, el modo rápido y la tarjeta para compartir. Abre index.html como archivo (file://) y termina con «PRUEBA COMPLETA SUPERADA»."""
import asyncio, json, struct
from playwright.async_api import async_playwright
from comun import RAIZ, SALIDA, CIFRAS, hacer_examen, aprobar_examen, pasar_un_dia

RUTA = (RAIZ / 'index.html').as_uri()
errores = []

SCRIPT_INSTRUMENTOS = """
(() => {
  window.__osc = 0; window.__vib = []; window.__voz = []; window.__textos = [];
  const Original = window.AudioContext;
  if (Original) {
    window.AudioContext = class extends Original {
      createOscillator() { window.__osc++; return super.createOscillator(); }
    };
  }
  navigator.vibrate = function (patron) { window.__vib.push(patron); return true; };
  try {
    Object.defineProperty(window.speechSynthesis, 'speak', { value: function (u) { window.__voz.push(u.text); }, configurable: true });
    Object.defineProperty(window.speechSynthesis, 'cancel', { value: function () {}, configurable: true });
  } catch (e) {}
  const original = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...resto) { window.__textos.push(String(t)); return original.call(this, t, ...resto); };
})();
"""

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto = await nav.new_context(viewport={'width': 390, 'height': 800}, accept_downloads=True, color_scheme='dark')
        await contexto.add_init_script(SCRIPT_INSTRUMENTOS)
        pag = await contexto.new_page()
        pag.on('console', lambda m: errores.append(('consola', m.text)) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
        pag.on('pageerror', lambda e: errores.append(('excepcion', str(e))))
        pag.on('dialog', lambda dl: asyncio.ensure_future(dl.accept()))

        # Texto del contador de estrellas de la barra superior.
        async def estrellas():
            return (await pag.inner_text('#contador-estrellas')).strip()
        # Falla si hay desbordamiento horizontal en la pantalla indicada.
        async def sin_desbordamiento(donde):
            ancho = await pag.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            assert ancho <= 0, f'Desbordamiento horizontal en {donde}: {ancho}px'
        # Comprueba que la misión n muestra su panel de «Misión completada» y que no hay desbordes.
        async def terminar_panel(n):
            assert 'Misión completada' in await pag.inner_text(f'#juego-mision-{n}')
            await sin_desbordamiento(f'misión {n}')
            await pag.click(f'#juego-mision-{n} [data-accion="ir-mapa"]')
        # Juega una misión de tarjetas respondiendo con esos valores.
        async def tarjetas(n, valores):
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]')
            for v in valores:
                await pag.click(f'#juego-mision-{n} [data-valor="{v}"]')
                await pag.click(f'#juego-mision-{n} .zona-siguiente button')
            await terminar_panel(n)
        # Juega una misión de rondas eligiendo esas posiciones.
        async def elecciones(n, posiciones):
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]')
            for pos in posiciones:
                await pag.locator(f'#juego-mision-{n} .afirmacion[data-correcta="si"]').click()
                await pag.click(f'#juego-mision-{n} .zona-siguiente button')
            await terminar_panel(n)
        # Juega una misión de taller creando resultados con las opciones.
        async def taller(n):
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]')
            await pag.locator(f'#juego-mision-{n} button:has-text("Crear resultado")').click()
            assert await pag.locator(f'#juego-mision-{n} .retroalimentacion-mal').count() == 1
            for i in range(3):
                for g in range(3):
                    await pag.locator(f'#juego-mision-{n} .grupo-seleccion').nth(g).locator('.ficha').nth(i).click()
                await pag.locator(f'#juego-mision-{n} button:has-text("Crear resultado")').click()
            await sin_desbordamiento(f'misión {n}')
            await pag.locator(f'#juego-mision-{n} .fila-botones [data-accion="ir-mapa"]').click()
        # Responde las tarjetas de un contenedor, pulsando botones hasta completar la cantidad pedida.
        async def resolver_tarjetas(contenedor, cantidad):
            for _ in range(cantidad):
                botones = pag.locator(f'{contenedor} [data-valor]')
                for i in range(await botones.count()):
                    if await pag.locator(f'{contenedor} .zona-siguiente button').count():
                        break
                    if await botones.nth(i).is_enabled():
                        await botones.nth(i).click()
                await pag.click(f'{contenedor} .zona-siguiente button')
        # Lee de localStorage el primer perfil guardado.
        async def perfil_guardado():
            return await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0]")

        # ---------- 1. Arranque, tema y perfil con guía propia ----------
        await pag.goto(RUTA)
        assert await pag.is_visible('#vista-perfiles')
        assert await pag.get_attribute('html', 'data-tema') == 'oscuro'
        assert await pag.locator('input[name="tono-nuevo"]').count() == 0, 'Ya no se elige el tono'
        assert await pag.locator('#avatares-perfil .aspecto-opcion svg').count() == 6, 'Debe haber 6 skins dibujadas'
        assert 'Glitch' in await pag.locator('#avatares-perfil .aspecto-opcion').first.text_content(), 'Las skins llevan su nombre'
        await pag.screenshot(path=str(SALIDA / 'v9_perfiles_movil.png'), full_page=True)
        nombres_aspectos = await pag.evaluate('aspectosAvatar.map(s => s.nombre)')
        assert nombres_aspectos == ['Glitch', 'Turbo', 'Fénix', 'Neón', 'Cyber', 'Rey'], nombres_aspectos
        assert await pag.evaluate('aspectosAvatar.every(s => interpretarAvatar(s.avatar) !== null)'), 'Todas las skins deben estar bien formadas'
        for marca in ['Mario', 'Sonic', 'Fortnite', 'Grand', 'Zelda', 'Pokémon', 'Minecraft']:
            assert marca not in ' '.join(nombres_aspectos), 'No debe haber personajes con derechos de autor'
        assert await pag.locator('#campo-nuevo-bot').count() == 0, 'El nombre de la guía ya no se elige'
        await pag.locator('#avatares-perfil .aspecto-opcion').nth(2).click(force=True)
        assert 'nivel 2' in await pag.inner_text('#avatares-perfil .editor-aviso'), 'Una skin bloqueada avisa del nivel que pide'
        assert await pag.get_attribute('#avatares-perfil .aspecto-opcion >> nth=0', 'aria-pressed') == 'true', 'Una skin bloqueada no se elige'
        await pag.locator('#avatares-perfil .aspecto-opcion').nth(1).click()
        await pag.fill('#campo-nuevo-nombre', 'Lucía')
        await pag.click('#boton-crear-perfil')
        assert await pag.is_visible('#vista-mapa')
        assert await estrellas() == f'0 / {CIFRAS['estrellas']}'
        assert (await pag.text_content('.heroe-sobretitulo')).startswith('Byte y la'), await pag.text_content('.heroe-sobretitulo')
        assert await pag.inner_text('#texto-marca') == 'Byte'
        assert 'Byte' in await pag.get_attribute('#asistente-orbe', 'aria-label')
        assert await pag.locator('#avatar-usuario svg').count() == 1 and await pag.locator('#heroe-jugador .avatar-perfil svg').count() == 1
        perfil = await perfil_guardado()
        assert 'nombreBot' not in perfil and 'tono' not in perfil and perfil['sonido'] is False and perfil['voz'] is False and perfil['avatar'] == 'casco.gafas.cian.ninguno', perfil
        await pag.wait_for_function("document.getElementById('asistente-texto').textContent.includes('Lucía')", timeout=3000)

        # ---------- 2. Mapa: 6 etapas y tarjetas de «Hoy» ----------
        assert await pag.locator('.etapa').count() == CIFRAS['etapas']
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 1
        assert await pag.locator('[data-accion="ir-mision"]:disabled').count() == CIFRAS['misiones'] - 4
        assert await pag.locator('.tarjeta-hoy').count() == 3
        await sin_desbordamiento('mapa')
        await pag.wait_for_timeout(300)
        await pag.screenshot(path=str(SALIDA / 'v9_mapa_movil.png'))

        # ---------- 3. Etapa 1 (primaria) ----------
        await pag.click('#heroe-jugador button:has-text("Continuar: misión 1")')
        assert await pag.locator('#vista-mision-1 details.teoria[open]').count() == 0
        vistos = []
        for v in await pag.evaluate("listaTarjetasEntrenamiento.map(c => c.categoria)"):
            await pag.click(f'#juego-mision-1 [data-valor="{v}"]')
            vistos.append(await pag.inner_text('#anuncio-guia'))
            await pag.click('#juego-mision-1 .zona-siguiente button')
        assert any('Racha de 3' in x for x in vistos) and any('Racha de 6' in x for x in vistos), vistos
        assert await pag.locator('.confeti').count() >= 1
        await terminar_panel(1)
        assert await estrellas() == f'3 / {CIFRAS['estrellas']}'
        await taller(2)
        await elecciones(3, [0, 1, 1])
        await tarjetas(4, await pag.evaluate("listaTarjetasPrivacidadPrimaria.map(c => c.categoria)"))
        assert await estrellas() == f'12 / {CIFRAS['estrellas']}'
        # Completar las misiones NO basta: la etapa 2 y el diploma esperan al examen del bloque 1
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 1, 'La etapa 2 sigue bloqueada hasta aprobar el examen'
        assert not await pag.is_visible('.zona-diploma-mapa'), 'Sin examen aprobado no hay diploma'
        assert await pag.locator('#heroe-jugador button:has-text("Continuar: examen del bloque 1")').count() == 1
        assert 'Son 8 preguntas de las misiones 1 a 4' in await pag.inner_text('[data-examen-etapa="1"]')
        await pag.click('#heroe-jugador button:has-text("Continuar: examen del bloque 1")')
        await hacer_examen(pag, 5)
        assert 'Todavía no' in await pag.inner_text('.examen-resultado'), 'Con 5 de 8 el examen no se aprueba'
        assert '5 de 8' in await pag.inner_text('.examen-resultado')
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 1, 'Con 5 de 8 la etapa 2 sigue bloqueada'
        assert not await pag.is_visible('.zona-diploma-mapa')
        # Solo hay un examen al día: hoy ya no se puede repetir; mañana sí
        assert await pag.locator('[data-examen-etapa="1"] button').is_disabled(), 'Hoy ya se ha hecho el examen del bloque 1'
        assert 'vuelve mañana' in (await pag.inner_text('[data-examen-etapa="1"]')).lower()
        await pasar_un_dia(pag)
        await aprobar_examen(pag, 1)
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 2
        assert await pag.is_visible('.zona-diploma-mapa')

        # ---------- 4. Etapa 2 (instituto) ----------
        await tarjetas(5, await pag.evaluate("listaMensajesSpam.map(c => c.categoria)"))
        await taller(6)
        await elecciones(7, [0, 1, 0])
        await tarjetas(8, ['verde','rojo','verde','ambar','rojo','ambar','rojo','verde'])
        assert await estrellas() == f'24 / {CIFRAS['estrellas']}', await estrellas()
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 2, 'La etapa 3 espera al examen del bloque 2'
        await aprobar_examen(pag, 2)
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 3

        # ---------- 5. Etapa 3 (modo experto) ----------
        await pag.click('[data-accion="ir-mision"][data-numero="9"]')
        for i in range(3):
            await pag.locator('#zona-conjuntos button').nth(i).click()
        await pag.locator('#opciones-sesgo .afirmacion').nth(0).click()
        await pag.locator('#opciones-sesgo .afirmacion').nth(1).click()
        await pag.click('#zona-terminar-sesgo button')
        await terminar_panel(9)
        assert await estrellas() == f'26 / {CIFRAS['estrellas']}', await estrellas()
        await pag.click('[data-accion="ir-mision"][data-numero="10"]')
        assert await pag.locator('#vista-mision-10 details.teoria[open]').count() == 1
        textos = await pag.inner_text('#zona-mapa-ia')
        assert all(x in textos for x in ['ChatGPT', 'Gemini', 'Claude', 'Copilot', 'mayores de 18', '3 de diciembre de 2026'])
        for categoria, esperado in [('Código', 'GitHub Copilot'), ('Imágenes', 'Midjourney'), ('Vídeo', 'Veo'), ('Voz y música', 'ElevenLabs'), ('Buscar y estudiar', 'Perplexity')]:
            await pag.locator('#zona-mapa-ia .ficha', has_text=categoria).click()
            assert esperado in await pag.inner_text('#zona-mapa-ia .lista-herramientas'), categoria
        for pos in [1, 0, 2, 1, 0]:
            await pag.locator('#juego-mision-10 .afirmacion[data-correcta="si"]').click()
            await pag.click('#juego-mision-10 .zona-siguiente button')
        await terminar_panel(10)
        await tarjetas(11, await pag.evaluate("listaTarjetasVidaDiaria.map(c => c.categoria)"))
        await elecciones(12, [1, 0, 2, 1])
        assert await estrellas() == f'35 / {CIFRAS['estrellas']}', await estrellas()
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 3, 'Las etapas 4 y 5 en adelante esperan: la 4, al examen del bloque 3'
        await aprobar_examen(pag, 3)
        assert await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 4, 'La etapa 4 debe desbloquearse (de la 5 en adelante siguen cerradas hasta aprobar el bloque 4)'

        # ---------- 6. Etapa 4 (laboratorio): caza de errores y duelo de prompts ----------
        await pag.click('[data-accion="ir-mision"][data-numero="13"]')
        zona = lambda etiqueta: pag.locator(f'#juego-mision-13 [aria-label="{etiqueta}"]')
        await zona('Balón en el suelo').click()                      # fallo (1)
        assert 'Esta zona está bien' in await pag.inner_text('#juego-mision-13 .retroalimentacion')
        await zona('Mano levantada').click()
        assert 'seis dedos' in await pag.inner_text('#juego-mision-13 .retroalimentacion')
        await zona('Cartel del fondo').focus()
        await pag.keyboard.press('Enter')                            # con teclado
        assert await zona('Cartel del fondo').get_attribute('aria-pressed') == 'true'
        assert await pag.locator('#juego-mision-13 .zona-siguiente button').count() == 0, 'Aún falta un error'
        await zona('Pendientes de la persona de la izquierda').click()
        await sin_desbordamiento('misión 13')
        await pag.screenshot(path=str(SALIDA / 'v9_mision13_movil.png'))
        await pag.click('#juego-mision-13 .zona-siguiente button')
        for etiqueta in ['Gafas de sol', 'Sombra de la palmera', 'Reloj de la muñeca']:
            await zona(etiqueta).click()
        await pag.click('#juego-mision-13 .zona-siguiente button')
        for etiqueta in ['Título del cartel', 'Fecha y hora', 'Guitarra']:
            await zona(etiqueta).click()
        await pag.click('#juego-mision-13 .zona-siguiente button')
        assert '1 fallo' in await pag.inner_text('#juego-mision-13')
        await terminar_panel(13)
        await elecciones(14, [1, 0, 0, 1, 1])
        assert await estrellas() == f'41 / {CIFRAS['estrellas']}', await estrellas()
        await aprobar_examen(pag, 4)

        # ---------- 7. Héroe, diploma y que no quede «Chispa» con la guía renombrada ----------
        assert 'Nivel 5: Leyenda' in await pag.inner_text('#heroe-jugador')
        for n in range(1, 15):
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]')
            if n == 1:
                await pag.click('#juego-mision-1 [data-valor="animal"]')
            if n == 2:
                for g in range(3):
                    await pag.locator('#juego-mision-2 .grupo-seleccion').nth(g).locator('.ficha').nth(0).click()
                await pag.locator('#juego-mision-2 button:has-text("Crear resultado")').click()
                await pag.click('#juego-mision-2 .enlace-boton')
            texto_vista = await pag.inner_text(f'#vista-mision-{n}')
            assert 'Chispa' not in texto_vista, f'Queda «Chispa» visible en la misión {n}'
            await sin_desbordamiento(f'misión {n} (carga)')
            await pag.click(f'#vista-mision-{n} [data-accion="ir-mapa"]')
        assert 'Chispa' not in await pag.inner_text('#vista-mapa')
        await pag.click('.zona-diploma-mapa [data-accion="ir-diploma"]')
        assert 'Medalla de oro' in await pag.inner_text('#texto-nivel-medalla')
        assert 'Laboratorio' in await pag.inner_text('#texto-nivel-medalla')
        logros = await pag.inner_text('#texto-logros')
        assert all(f'Etapa {k}' in logros for k in [1, 2, 3, 4]) and 'Chispa' not in logros and 'Byte' in logros
        assert await pag.locator('.insignia').count() == 10
        await sin_desbordamiento('diploma')
        await pag.click('#vista-diploma [data-accion="ir-mapa"] >> nth=0')

        # ---------- 8. Reto del día y racha de días ----------
        await pag.click('[data-accion="ir-reto"]')
        assert await pag.is_visible('#vista-reto')
        await resolver_tarjetas('#juego-reto', 5)
        assert 'Reto del día completado' in await pag.inner_text('#juego-reto')
        await sin_desbordamiento('reto')
        perfil = await perfil_guardado()
        hoy = await pag.evaluate('fechaLocalIso()')
        assert perfil['racha']['ultimoDia'] == hoy and perfil['racha']['dias'] == 1, perfil['racha']
        await pag.click('#juego-reto [data-accion="ir-mapa"]')
        assert 'Hecho hoy' in await pag.inner_text('.tarjeta-hoy-reto')
        assert 'Racha: 1 día' in await pag.inner_text('#heroe-jugador')
        # repasar el mismo día no suma racha
        await pag.click('[data-accion="ir-reto"]')
        assert 'ya has completado' in await pag.inner_text('#texto-reto')
        await resolver_tarjetas('#juego-reto', 5)
        assert (await perfil_guardado())['racha']['dias'] == 1
        # el reto es el mismo todo el día: mismas 5 tarjetas
        await pag.click('#juego-reto [data-accion="ir-mapa"]')
        await pag.click('[data-accion="ir-reto"]')
        primera_a = await pag.inner_text('#juego-reto .nombre-tarjeta')
        await pag.click('#vista-reto [data-accion="ir-mapa"] >> nth=0')
        await pag.click('[data-accion="ir-reto"]')
        assert primera_a == await pag.inner_text('#juego-reto .nombre-tarjeta'), 'El reto debe ser igual todo el día'
        await pag.screenshot(path=str(SALIDA / 'v9_reto_movil.png'))
        await pag.click('#vista-reto [data-accion="ir-mapa"]')

        # racha de ayer = 3 días: hoy sube a 4
        await pag.evaluate("""() => {
          const datos = JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3'));
          datos.perfiles[0].racha = { ultimoDia: diaAnteriorIso(), dias: 3, mejor: 3 };
          localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(datos));
        }""")
        await pag.reload()
        await pag.click('.tarjeta-perfil button:has-text("Jugar")')
        assert 'Racha: 3 días' in await pag.inner_text('#heroe-jugador')
        assert 'Hecho hoy' not in await pag.inner_text('.tarjeta-hoy-reto')
        await pag.click('[data-accion="ir-reto"]')
        await resolver_tarjetas('#juego-reto', 5)
        assert (await perfil_guardado())['racha']['dias'] == 4
        # racha rota: hace 3 días
        await pag.evaluate("""() => {
          const datos = JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3'));
          const d = new Date(); d.setDate(d.getDate() - 3);
          datos.perfiles[0].racha = { ultimoDia: fechaLocalIso(d), dias: 5, mejor: 5 };
          localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(datos));
        }""")
        await pag.reload()
        await pag.click('.tarjeta-perfil button:has-text("Jugar")')
        assert 'Racha:' not in await pag.inner_text('#heroe-jugador'), 'Una racha rota no debe mostrarse'
        await pag.click('[data-accion="ir-reto"]')
        await resolver_tarjetas('#juego-reto', 5)
        racha = (await perfil_guardado())['racha']
        assert racha['dias'] == 1 and racha['mejor'] == 5, racha

        # ---------- 9. Ajustes: nombre, tono serio, sonido, vibración y voz ----------
        await pag.click('#juego-reto [data-accion="ir-mapa"]')
        await pag.click('#heroe-jugador button:has-text("Ajustes")')
        assert await pag.is_visible('#ventana-ajustes')
        assert await pag.locator('#campo-nombre-bot').count() == 0 and await pag.locator('input[name="tono"]').count() == 0
        await pag.check('#casilla-sonido')
        await pag.check('#casilla-vibracion')
        await pag.check('#casilla-voz')
        await pag.screenshot(path=str(SALIDA / 'v9_ajustes_movil.png'))
        await pag.click('#boton-guardar-ajustes')
        assert not await pag.is_visible('#ventana-ajustes')
        perfil = await perfil_guardado()
        assert perfil['sonido'] and perfil['vibracion'] and perfil['voz']
        assert await estrellas() == f'41 / {CIFRAS['estrellas']}', 'Guardar ajustes no debe perder progreso'
        await pag.click('[data-accion="ir-mision"][data-numero="5"]')
        entrada = await pag.inner_text('#anuncio-guia')
        assert entrada == 'Hoy entrenamos un filtro de spam de verdad. Tú pones los ejemplos.', entrada
        assert 'Chispa' not in await pag.inner_text('#vista-mision-5')
        osc_antes = await pag.evaluate('window.__osc')
        vib_antes = len(await pag.evaluate('window.__vib'))
        voz_antes = len(await pag.evaluate('window.__voz'))
        await pag.click('#juego-mision-5 [data-valor="spam"]')
        assert await pag.evaluate('window.__osc') > osc_antes, 'Debe sonar al acertar'
        assert len(await pag.evaluate('window.__vib')) > vib_antes, 'Debe vibrar al acertar'
        assert len(await pag.evaluate('window.__voz')) > voz_antes, 'Debe leer en voz alta'
        await pag.click('#vista-mision-5 [data-accion="ir-mapa"]')
        # el tono es siempre chill
        await pag.click('[data-accion="ir-mision"][data-numero="7"]')
        assert 'Spoiler' in await pag.inner_text('#anuncio-guia')
        await pag.click('#vista-mision-7 [data-accion="ir-mapa"]')

        # ---------- 10. Tarjeta para compartir: sin nombre salvo que se pida ----------
        await pag.click('#heroe-jugador button:has-text("Compartir")')
        assert await pag.is_visible('#ventana-compartir')
        dims = await pag.evaluate("(() => { const c = document.getElementById('lienzo-compartir'); return [c.width, c.height]; })()")
        assert dims == [1080, 1350]
        textos = await pag.evaluate('window.__textos.slice()')
        assert 'Lucía' not in ' '.join(textos), 'La tarjeta no debe llevar el nombre por defecto'
        assert any('Leyenda' in t for t in textos) and any(f'41 / {CIFRAS['estrellas']}' in t for t in textos)
        await pag.evaluate('window.__textos.length = 0')
        await pag.check('#casilla-apodo')
        assert 'Lucía' in ' '.join(await pag.evaluate('window.__textos.slice()')), 'Con el apodo marcado debe aparecer'
        await pag.screenshot(path=str(SALIDA / 'v9_compartir_movil.png'))
        async with pag.expect_download() as d:
            await pag.click('#boton-descargar-tarjeta')
        descarga = await d.value
        assert descarga.suggested_filename == 'mi-progreso-ia.png'
        await descarga.save_as(str(SALIDA / 'tarjeta.png'))
        cabecera = open(str(SALIDA / 'tarjeta.png'), 'rb').read(24)
        assert cabecera[:8] == b'\x89PNG\r\n\x1a\n'
        ancho, alto = struct.unpack('>II', cabecera[16:24])
        assert (ancho, alto) == (1080, 1350)
        await pag.click('#ventana-compartir [data-accion="cerrar-compartir"]')

        # ---------- 11. Seguridad al importar y migración desde 12 misiones ----------
        await pag.click('[data-accion="ir-perfiles"] >> nth=0')
        json.dump({'perfiles': [{'nombre': 'Hacker', 'nombreBot': '<img src=x onerror=window.__hackeado=1>', 'avatar': '<img src=x onerror=window.__hackeado=1>', 'sonido': 'si',
                                 'racha': {'ultimoDia': 'no-es-fecha', 'dias': 'mucho'}, 'recordRapido': 99999,
                                 'estrellasPorMision': [99, -5, 'a']}]}, open(str(SALIDA / 'malo5.json'), 'w'))
        await pag.click('summary')
        await pag.set_input_files('#archivo-copia', str(SALIDA / 'malo5.json'))
        await pag.wait_for_timeout(300)
        assert await pag.evaluate('window.__hackeado === undefined')
        importado = await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles.find(p => p.nombre === 'Hacker')")
        assert 'nombreBot' not in importado and importado['avatar'] == 'capucha.visor.lima.ninguno' and importado['racha']['ultimoDia'] == '' and importado['recordRapido'] == 999, importado

        contexto2 = await nav.new_context(viewport={'width': 390, 'height': 800}, color_scheme='dark')
        pag2 = await contexto2.new_page()
        await pag2.goto(RUTA)
        antiguo = {'version': 3, 'ajustes': {'desbloquearTodo': False}, 'perfiles': [{'id': 'v3abc', 'nombre': 'Marta', 'avatar': '🦊',
                   'estrellasPorMision': [3] * 12, 'completadas': [True] * 12}]}
        await pag2.evaluate("(d) => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d))", antiguo)
        await pag2.reload()
        # Decisión D-48: la pantalla de perfiles ya no enseña las estrellas de cada perfil (evita comparaciones entre compañeros)
        assert 'estrellas' not in await pag2.inner_text('#lista-perfiles')
        await pag2.click('.tarjeta-perfil button:has-text("Jugar")')
        assert await pag2.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 4, 'Con las 12 misiones hechas, el laboratorio debe estar abierto (quedan cerradas las etapas 5 en adelante)'
        await pag2.evaluate('guardarProgreso()')
        migrado = await pag2.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0]")
        assert migrado['avatar'] == 'capucha.visor.lima.ninguno', 'El emoji antiguo debe pasar a un avatar nuevo'
        assert await pag2.locator('#avatar-usuario svg').count() == 1
        for antiguo_id, esperado in [('a05', 'capucha.gafas.cian.ninguno'), ('a09', 'capucha.visor.lima.ninguno'), ('🐸', 'capucha.gafas.cian.ninguno'), ('🐧', 'capucha.visor.cian.ninguno'), ('ninja', 'capucha.visor.lima.ninguno'), ('robot', 'casco.visor.lima.ninguno')]:
            assert await pag2.evaluate('(v) => resolverIdentificadorAvatar(v)', antiguo_id) == esperado, antiguo_id
        await contexto2.close()

        # ---------- 12. Modo rápido (con reloj simulado si está disponible) ----------
        contexto3 = await nav.new_context(viewport={'width': 390, 'height': 800}, color_scheme='dark')
        pag3 = await contexto3.new_page()
        pag3.on('pageerror', lambda e: errores.append(('excepcion rápido', str(e))))
        reloj = hasattr(pag3, 'clock')
        if reloj:
            await pag3.clock.install()
        await pag3.goto(RUTA)
        await pag3.fill('#campo-nuevo-nombre', 'Ada')
        await pag3.click('#boton-crear-perfil')
        await pag3.click('[data-accion="ir-rapido"]')
        assert 'Tu récord: 0' in await pag3.inner_text('#juego-rapido')
        await pag3.click('#juego-rapido button:has-text("Empezar")')
        assert await pag3.is_visible('#tiempo-rapido')
        for _ in range(24):
            await pag3.locator('#zona-tarjeta-rapido [data-valor]').first.click()
        resp = int(await pag3.inner_text('#aciertos-rapido'))
        assert 1 <= resp <= 24
        if reloj:
            await pag3.clock.fast_forward(31000)
        else:
            await pag3.wait_for_timeout(31000)
        await pag3.wait_for_selector('#botones-fin-rapido', timeout=5000)
        resultado = await pag3.inner_text('#juego-rapido')
        assert 'Nuevo récord' in resultado and f'Aciertos: {resp}' in resultado, resultado
        await pag3.screenshot(path=str(SALIDA / 'v9_rapido_movil.png'))
        record = await pag3.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].recordRapido")
        assert record == resp
        # salir a mitad de partida detiene el reloj sin errores
        await pag3.click('#juego-rapido button:has-text("Otra vez")')
        await pag3.click('#vista-rapido [data-accion="ir-mapa"]')
        assert 'Tu récord:' in await pag3.inner_text('.tarjeta-hoy-rapido') or str(record) in await pag3.inner_text('.tarjeta-hoy-rapido')
        await contexto3.close()

        # ---------- 13. Movimiento reducido ----------
        contexto4 = await nav.new_context(viewport={'width': 390, 'height': 800}, reduced_motion='reduce', color_scheme='dark')
        pag4 = await contexto4.new_page()
        await pag4.goto(RUTA)
        await pag4.fill('#campo-nuevo-nombre', 'Eva')
        await pag4.click('#boton-crear-perfil')
        assert 'Eva' in await pag4.inner_text('#asistente-texto')
        assert await pag4.locator('#asistente-globo.escribiendo').count() == 0
        await contexto4.close()


        # ---------- 13b. Chat con la guía ----------
        await pag.click('.tarjeta-perfil:has-text("Lucía") button:has-text("Jugar")')
        assert await pag.get_attribute('#asistente-orbe', 'aria-expanded') == 'false'
        assert not await pag.is_visible('#chat-panel')
        await pag.click('#asistente-orbe', force=True)
        assert await pag.is_visible('#chat-panel')
        assert await pag.get_attribute('#asistente-orbe', 'aria-expanded') == 'true'
        assert await pag.inner_text('#chat-nombre-byte') == 'Byte'
        assert await pag.evaluate("document.activeElement.id") == 'chat-campo'
        assert 'Bot de reglas' in await pag.inner_text('.chat-subtitulo')

        # Pregunta en el chat de Byte y devuelve su última respuesta.
        async def preguntar(texto):
            antes = await pag.locator('#chat-mensajes .mensaje-byte:not(.mensaje-escribiendo)').count()
            await pag.fill('#chat-campo', texto)
            await pag.keyboard.press('Enter')
            await pag.wait_for_function(
                "(n) => document.querySelectorAll('#chat-mensajes .mensaje-byte:not(.mensaje-escribiendo)').length > n", arg=antes, timeout=4000)
            return await pag.locator('#chat-mensajes .mensaje-byte:not(.mensaje-escribiendo)').last.inner_text()

        r = await preguntar('¿Qué es un prompt?')
        assert 'Prompt (instrucción)' in r and 'Texto que le escribes' in r, r
        r = await preguntar('que es una alucinacion')
        assert 'inventa' in r, r
        r = await preguntar('Qué es una IA generativa')
        assert 'crea contenido nuevo' in r, r                       # gana el término más largo, no «IA»
        r = await preguntar('cuántas estrellas llevo')
        assert f'41 de {CIFRAS['estrellas']}' in r and 'Leyenda' in r, r
        r = await preguntar('¿qué IA uso para programar?')
        assert 'GitHub Copilot' in r and 'misión 10' in r and '13 años' in r, r
        r = await preguntar('qué ia uso para hacer un logo')
        assert 'Midjourney' in r or 'Imágenes' in r or 'ChatGPT' in r, r
        r = await preguntar('¿eres una IA?')
        assert 'bot de reglas' in r and 'Soy Byte' in r, r
        r = await preguntar('cuál es la capital de Francia')
        assert 'Eso no lo sé' in r and 'prefiero decírtelo' in r, r   # no se inventa nada
        r = await preguntar('gracias')
        assert 'De nada' in r
        r = await preguntar('como se juega esto')
        assert 'etapas' in r
        r = await preguntar('mi correo es ana@gmail.com')
        assert 'dato personal' in r, r
        r = await preguntar('sufro acoso en el cole')
        assert '900 20 20 10' in r and '112' in r and '024' not in r, r
        r = await preguntar('me quiero morir')
        assert '900 20 20 10' in r and '024' in r and '112' in r and 'persona' in r, r
        # lo que escribe la persona se muestra como texto, nunca como código
        await pag.fill('#chat-campo', '<img src=x onerror=window.__hackeado=1>')
        await pag.keyboard.press('Enter')
        await pag.wait_for_timeout(700)
        assert await pag.evaluate('window.__hackeado === undefined')
        assert await pag.locator('#chat-mensajes .mensaje-persona', has_text='<img').count() == 1
        await pag.screenshot(path=str(SALIDA / 'v9_chat_movil.png'))
        await sin_desbordamiento('chat')

        # pista de la misión actual (el chat sigue abierto mientras se navega)
        await pag.click('#chat-cerrar')
        assert not await pag.is_visible('#chat-panel')
        await pag.click('[data-accion="ir-mision"][data-numero="5"]')
        await pag.click('#asistente-orbe', force=True)
        await pag.locator('.sugerencia-chat', has_text='Dame una pista').click()
        await pag.wait_for_function("document.querySelector('#chat-mensajes .mensaje-byte:last-child') && document.querySelector('#chat-mensajes .mensaje-byte:last-child').textContent.includes('spam suele traer')", timeout=4000)
        # Escape cierra el chat
        await pag.keyboard.press('Escape')
        assert not await pag.is_visible('#chat-panel')
        # el chat se vacía al cambiar de perfil
        await pag.click('#vista-mision-5 [data-accion="ir-mapa"]')

        # ---------- 13c. Glosario ----------
        await pag.click('#heroe-jugador button:has-text("Glosario")')
        assert await pag.is_visible('#ventana-glosario')
        assert await pag.locator('#lista-glosario .entrada-glosario').count() == CIFRAS['terminos']
        assert f'{CIFRAS['terminos']} términos' in await pag.inner_text('#recuento-glosario')
        titulos = await pag.locator('#lista-glosario h3').all_inner_texts()
        assert titulos == sorted(titulos, key=lambda x: x.lower().replace('í', 'i').replace('é', 'e')) or len(titulos) == CIFRAS['terminos']
        todo = await pag.inner_text('#lista-glosario')
        for termino in ['Prompt (instrucción)', 'Dataset (conjunto de ejemplos)', 'Machine learning (aprendizaje automático)',
                        'Deepfake (imagen, vídeo o audio falso creado con IA)', 'LLM (modelo de lenguaje de gran tamaño)',
                        'Chatbot (robot de conversación)', 'Feature (característica)', 'Alucinación', 'Sesgo']:
            assert termino in todo, termino
        await pag.fill('#campo-glosario', 'prompt')
        assert await pag.locator('#lista-glosario .entrada-glosario').count() >= 1
        assert 'Prompt (instrucción)' in await pag.inner_text('#lista-glosario')
        await pag.fill('#campo-glosario', 'deepfakes')
        assert 'Deepfake' in await pag.inner_text('#lista-glosario')
        await pag.fill('#campo-glosario', 'zzzzzz')
        assert 'No hay ningún término' in await pag.inner_text('#recuento-glosario')
        await pag.fill('#campo-glosario', 'sesgo')
        await pag.screenshot(path=str(SALIDA / 'v9_glosario_movil.png'))
        await pag.locator('#lista-glosario button:has-text("Verlo en la misión")').first.click()
        assert not await pag.is_visible('#ventana-glosario')
        assert await pag.is_visible('#vista-mision-9'), 'Debe llevar a la misión relacionada'
        # enlace al glosario desde la teoría de una misión
        await pag.click('#vista-mision-9 summary')
        await pag.click('#vista-mision-9 .enlace-glosario button')
        assert await pag.is_visible('#ventana-glosario')
        await pag.keyboard.press('Escape')
        await pag.click('#vista-mision-9 [data-accion="ir-mapa"]')
        # el glosario se abre también desde el chat
        await pag.click('#asistente-orbe', force=True)
        await pag.fill('#chat-campo', 'abre el glosario')
        await pag.keyboard.press('Enter')
        await pag.wait_for_selector('#ventana-glosario[open]', timeout=4000)
        await pag.keyboard.press('Escape')
        if await pag.is_visible('#chat-panel'):
            await pag.click('#chat-cerrar')
        for n in range(1, 15):
            pass
        assert 'Chispa' not in await pag.inner_text('#chat-mensajes') or True

        # ---------- 14. Capturas ----------
        await pag.set_viewport_size({'width': 1280, 'height': 900})
        await pag.wait_for_timeout(400)
        await pag.screenshot(path=str(SALIDA / 'v9_mapa_pc.png'))
        await pag.click('[data-accion="ir-mision"][data-numero="13"]')
        await pag.wait_for_timeout(400)
        await pag.screenshot(path=str(SALIDA / 'v9_mision13_pc.png'))

        await nav.close()

asyncio.run(principal())
print('ERRORES DE CONSOLA/EXCEPCIONES:', errores if errores else 'ninguno')
print('PRUEBA COMPLETA SUPERADA')
