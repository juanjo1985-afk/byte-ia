# -*- coding: utf-8 -*-
"""Pruebas de «Escuchar el temario» (lectura en voz alta de la teoría de cada misión).

Se sustituye speechSynthesis por una voz falsa que anota todo lo que se le pide (y que se puede «acabar» a mano, trozo a trozo), así la prueba
no depende de que el ordenador tenga voces ni altavoz. Se comprueba: las barras de las 14 misiones, el texto que se lee (sin etiquetas, emoticonos
ni enlaces, en trozos cortos), pausa, seguir y parar, velocidad guardada, parada al cambiar de pantalla o si otra voz interrumpe, aviso si el
navegador no sabe leer en voz alta, y que los controles caben y se pueden pulsar desde 320 px de ancho.
"""
from comun import *

# Voz falsa: guarda lo que se pide leer y cuenta las cancelaciones, pausas y reanudaciones. «__acabarTrozo()» hace como si la voz acabara de leer el trozo actual.
VOZ_FALSA_BASE = """
(() => {
  window.__voz = { habladas: [], cancelaciones: 0, pausas: 0, reanudaciones: 0 };
  class Locucion { constructor(texto) { this.text = texto; this.lang = ''; this.rate = 1; this.voice = null; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Locucion, configurable: true, writable: true });
  const voces = %VOCES%;
  const falsa = {
    speaking: false, paused: false, _actual: null,
    getVoices() { return window.__vocesActuales || voces; },
    speak(l) { __voz.habladas.push({ texto: l.text, lang: l.lang, ritmo: l.rate, voz: l.voice && l.voice.name }); this._actual = l; this.speaking = true; },
    cancel() { __voz.cancelaciones++; const l = this._actual; this._actual = null; this.speaking = false; if (l && l.onerror) { setTimeout(() => l.onerror({ error: 'interrupted' }), 0); } },
    pause() { __voz.pausas++; this.paused = true; }, resume() { __voz.reanudaciones++; this.paused = false; },
    addEventListener(t, f) { if (t === 'voiceschanged') { window.__manejadorVoces = f; } }
  };
  // speechSynthesis es de solo lectura: hay que redefinir la propiedad para sustituirla
  Object.defineProperty(window, 'speechSynthesis', { value: falsa, configurable: true });
  window.__acabarTrozo = () => { const l = speechSynthesis._actual; if (!l) { return false; } speechSynthesis._actual = null; speechSynthesis.speaking = false; l.onend && l.onend({}); return true; };
})();
"""
# Voces que ofrece cada navegador (imitando lo que se ha visto en Edge, Safari y Chrome). V(nombre, idioma, ¿del dispositivo?)
V_JS = "const V = (name, lang, local) => ({ name, lang, localService: local });"
VOCES_POR_DEFECTO = """[{ lang: 'en-US', name: 'Inglesa', localService: true }, { lang: 'es_MX', name: 'Mexicana en línea', localService: false }, { lang: 'es-ES', name: 'España local', localService: true }]"""
# Edge: una voz robótica local, una natural por internet, y dos entradas rotas como las del fallo de Edge 150
VOCES_EDGE = "(() => { " + V_JS + " return [V('Microsoft Helena - Spanish (Spain)', 'es-ES', true), V('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES', false), V('Microsoft undefined Online (Natural) - undefined', 'es-ES', false), V('', '', true), V('Microsoft David - English (United States)', 'en-US', true)]; })()"
# Safari: voces del dispositivo, una de ellas mejorada, y una Siri de México
VOCES_SAFARI = "(() => { " + V_JS + " return [V('Mónica', 'es-ES', true), V('Mónica (mejorada)', 'es-ES', true), V('Paulina', 'es-MX', true), V('Samantha', 'en-US', true), V('Siri Voz 1', 'es_MX', true)]; })()"
# Chrome en Linux o Chromebook: solo voces de Google por internet
VOCES_CHROME = "(() => { " + V_JS + " return [V('Google español', 'es-ES', false), V('Google español de Estados Unidos', 'es-US', false), V('Google English', 'en-US', false)]; })()"
# Chrome en Windows: la voz robótica del equipo y las de Google por internet, que son las que debe preferir
VOCES_CHROME_WINDOWS = "(() => { " + V_JS + " return [V('Microsoft Helena - Spanish (Spain)', 'es-ES', true), V('Google español de Estados Unidos', 'es-US', false), V('Google español', 'es-ES', false), V('Google English', 'en-US', false)]; })()"
# Chrome en Mac: una voz mejorada de Apple y las de Google; se ha elegido «Google español»
VOCES_CHROME_MAC = "(() => { " + V_JS + " return [V('Mónica (mejorada)', 'es-ES', true), V('Google español', 'es-ES', false)]; })()"
# Un dispositivo sin ninguna voz en español
VOCES_SIN_ESPANOL = "(() => { " + V_JS + " return [V('Samantha', 'en-US', true)]; })()"


# Crea el guion de la voz falsa con la lista de voces dada. «retraso» hace que las voces lleguen 300 ms después (avisando con voiceschanged), como en Chrome,
# y «falla_internet» hace que cualquier voz que no sea del dispositivo falle al hablar (como sin conexión)
def voz_falsa(voces=None, retraso=False, falla_internet=False):
    guion = VOZ_FALSA_BASE.replace('%VOCES%', voces or VOCES_POR_DEFECTO)
    if retraso:
        guion = guion.replace("  window.__acabarTrozo =", "  window.__vocesActuales = [];\n  setTimeout(() => { window.__vocesActuales = voces; window.__manejadorVoces && window.__manejadorVoces({}); }, 300);\n  window.__acabarTrozo =")
    if falla_internet:
        guion = guion.replace("this._actual = l; this.speaking = true; }", "if (l.voice && !l.voice.localService) { setTimeout(() => l.onerror && l.onerror({ error: 'synthesis-failed' }), 0); } else { this._actual = l; this.speaking = true; } }")
    return guion


VOZ_FALSA = voz_falsa()
# Una voz que siempre falla al empezar a leer (como un dispositivo sin voces instaladas)
VOZ_QUE_FALLA = VOZ_FALSA.replace("this._actual = l; this.speaking = true; }", "setTimeout(() => l.onerror && l.onerror({ error: 'synthesis-failed' }), 0); }")
# Un navegador sin voz: se quitan las dos piezas de la API
SIN_VOZ = "(() => { delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; })();"


# Abre la web con el perfil de prueba (todas las misiones desbloqueadas); la voz falsa o la ausencia de voz se instalan antes de que cargue la página.
async def abrir_con(nav, guion, ancho=390, alto=844, comodo=False):
    contexto = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme='dark')
    await contexto.add_init_script(guion)
    pag = await contexto.new_page()
    errores = []; pag.on('pageerror', lambda e: errores.append(str(e)))
    await pag.goto(URL)
    datos = estado(42)
    await pag.evaluate("(d) => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify(d))", datos)
    if comodo: await pag.evaluate("() => localStorage.setItem('chispa-ia-comodidad', JSON.stringify({texto: true, movimiento: false}))")
    await pag.reload()
    await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(200)
    return contexto, pag, errores


# Lo que la voz falsa tiene anotado hasta ahora
async def voz(pag):
    return await pag.evaluate("() => ({ n: __voz.habladas.length, ultima: __voz.habladas[__voz.habladas.length - 1] || null, cancel: __voz.cancelaciones, pausas: __voz.pausas, reanuda: __voz.reanudaciones })")


# Texto del botón principal, del estado y del progreso de la barra de una misión
async def barra(pag, n):
    return await pag.evaluate("(n) => { const b = document.querySelector(`#vista-mision-${n} .barra-escucha`); return { principal: b.querySelector('.escucha-principal').textContent, estado: b.querySelector('.escucha-estado').textContent, progreso: b.querySelector('.escucha-progreso').textContent, pararInactivo: b.querySelector('.escucha-parar').disabled }; }", n)


# Hace como si la voz acabara de leer trozos hasta que no quede ninguno; devuelve cuántos ha habido
async def acabar_todo(pag):
    veces = 0
    while await pag.evaluate("() => __acabarTrozo()") and veces < 300: veces += 1
    return veces


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores_pagina = await abrir_con(nav, VOZ_FALSA)

        print('\n1. LAS BARRAS Y SUS CONTROLES')
        barras = await pag.evaluate("""() => [...Array(14).keys()].map(i => { const b = document.querySelector(`#vista-mision-${i + 1} .barra-escucha`);
            return b ? { grupo: b.getAttribute('role') === 'group' && Boolean(b.getAttribute('aria-label')), principal: Boolean(b.querySelector('button.escucha-principal')), parar: Boolean(b.querySelector('button.escucha-parar')),
                         selector: Boolean(b.querySelector('select.escucha-velocidad')) && Boolean(b.querySelector('select.escucha-voz')), etiqueta: [...b.querySelectorAll('select')].every(s => Boolean(document.querySelector(`label[for="${s.id}"]`))), estado: b.querySelector('.escucha-estado').getAttribute('role') } : null; })""")
        prueba('hay una barra de escucha en cada una de las 14 misiones', all(barras), [i + 1 for i, b in enumerate(barras) if not b])
        prueba('cada barra tiene botón principal, parar, selectores de velocidad y de voz con su etiqueta y zona de estado accesible',
               all(b and b['principal'] and b['parar'] and b['selector'] and b['etiqueta'] and b['estado'] == 'status' and b['grupo'] for b in barras))
        await pag.evaluate("irAMision(2)"); await pag.wait_for_timeout(150)
        b = await barra(pag, 2)
        prueba('al principio: «Escuchar la teoría», sin estado y con «Parar» desactivado', 'Escuchar la teoría' in b['principal'] and b['estado'] == '' and b['pararInactivo'], b)

        print('\n2. EMPEZAR A LEER (misión 2)')
        await pag.evaluate("document.querySelector('#vista-mision-2 details.teoria').open = false")
        await pag.click('#vista-mision-2 .escucha-principal'); await pag.wait_for_timeout(150)
        v = await voz(pag); b = await barra(pag, 2)
        prueba('lee primero el título de la misión', v['ultima'] and v['ultima']['texto'].startswith('Misión 2:'), v['ultima'])
        prueba('elige la voz en español de España del propio dispositivo (no la inglesa ni la «en línea»)', v['ultima']['voz'] == 'España local' and v['ultima']['lang'] == 'es-ES', v['ultima'])
        prueba('ritmo normal por defecto', v['ultima']['ritmo'] == 1, v['ultima'])
        prueba('despliega la teoría para poder seguir el texto', await pag.evaluate("document.querySelector('#vista-mision-2 details.teoria').open"))
        prueba('el botón pasa a «Pausar», aparece «Leyendo…» y el progreso', '⏸' in b['principal'] and b['estado'] == 'Leyendo…' and b['progreso'].startswith('1 de ') and not b['pararInactivo'], b)

        print('\n3. LEER HASTA EL FINAL')
        total = await acabar_todo(pag)   # cada vez que se acaba un trozo, la voz pide el siguiente; el número de veces es el de trozos
        v = await voz(pag); b = await barra(pag, 2)
        textos = await pag.evaluate("() => __voz.habladas.map(h => h.texto)")
        prueba('lee todos los trozos, uno detrás de otro', v['n'] == total and total >= 3, (v['n'], total))
        prueba('ningún trozo tiene etiquetas HTML ni emoticonos', not any('<' in t or '>' in t for t in textos) and not await pag.evaluate("() => __voz.habladas.some(h => /\\p{Extended_Pictographic}/u.test(h.texto))"))
        prueba('todos los trozos miden 180 caracteres o menos (así el navegador no los corta)', max(len(t) for t in textos) <= 180, max(len(t) for t in textos))
        prueba('al terminar vuelve a «Escuchar la teoría» con el mensaje «Lectura terminada.»', 'Escuchar la teoría' in b['principal'] and b['estado'] == 'Lectura terminada.' and b['pararInactivo'], b)
        prueba('no queda nada sonando', not await pag.evaluate("speechSynthesis.speaking"))

        print('\n4. PAUSAR, SEGUIR Y PARAR')
        await pag.click('#vista-mision-2 .escucha-principal'); await pag.wait_for_timeout(100)
        antes = await voz(pag)
        await pag.click('#vista-mision-2 .escucha-principal'); b = await barra(pag, 2); v = await voz(pag)
        prueba('«Pausar» pausa la voz y el botón pasa a «Seguir»', v['pausas'] == 1 and '▶' in b['principal'] and b['estado'] == 'En pausa.', (v, b))
        await pag.click('#vista-mision-2 .escucha-principal'); b = await barra(pag, 2); v = await voz(pag)
        prueba('«Seguir» la reanuda y vuelve a «Pausar»', v['reanuda'] == 1 and '⏸' in b['principal'] and b['estado'] == 'Leyendo…', (v, b))
        await pag.click('#vista-mision-2 .escucha-principal')   # pausa otra vez
        previo = await voz(pag)
        await pag.click('#vista-mision-2 .escucha-parar'); await pag.wait_for_timeout(80); v = await voz(pag); b = await barra(pag, 2)
        prueba('«Parar» cancela la voz y deja la barra como al principio', v['cancel'] == previo['cancel'] + 1 and 'Escuchar la teoría' in b['principal'] and b['estado'] == '' and b['pararInactivo'], (v, b))
        prueba('si se para estando en pausa, antes se reanuda la voz para que la siguiente lectura suene', v['reanuda'] == previo['reanuda'] + 1, (v, previo))
        prueba('tras parar no se vuelve a leer nada', not await pag.evaluate("() => __acabarTrozo()") and (await voz(pag))['n'] == v['n'])

        print('\n5. VELOCIDAD')
        await pag.click('#vista-mision-2 .escucha-principal'); await pag.wait_for_timeout(80)
        antes = await voz(pag)
        await pag.select_option('#vista-mision-2 .escucha-velocidad', 'rapida'); await pag.wait_for_timeout(100)
        v = await voz(pag)
        prueba('al cambiar a «Rápida» se vuelve a leer el trozo con ritmo 1,2', v['n'] == antes['n'] + 1 and v['ultima']['ritmo'] == 1.2 and v['ultima']['texto'] == antes['ultima']['texto'], (antes, v))
        prueba('la velocidad se guarda en este dispositivo', await pag.evaluate("localStorage.getItem('byte-ia-escucha')") == 'rapida')
        prueba('la velocidad se ve igual en las demás misiones', await pag.evaluate("document.querySelector('#vista-mision-5 .escucha-velocidad').value") == 'rapida')
        await pag.select_option('#vista-mision-2 .escucha-velocidad', 'lenta'); await pag.wait_for_timeout(80)
        prueba('«Lenta» usa ritmo 0,8', (await voz(pag))['ultima']['ritmo'] == 0.8)
        await pag.click('#vista-mision-2 .escucha-parar')
        await pag.reload(); await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(200)
        await pag.evaluate("irAMision(3)"); await pag.wait_for_timeout(100)
        prueba('tras recargar, la velocidad elegida se mantiene', await pag.evaluate("document.querySelector('#vista-mision-3 .escucha-velocidad').value") == 'lenta')

        print('\n6. SE CALLA SOLA')
        await pag.click('#vista-mision-3 .escucha-principal'); await pag.wait_for_timeout(80)
        previo = await voz(pag)
        await pag.evaluate("irAlMapa()"); await pag.wait_for_timeout(80)
        v = await voz(pag)
        prueba('al cambiar de pantalla la lectura se para', v['cancel'] == previo['cancel'] + 1 and not await pag.evaluate("() => __acabarTrozo()") and 'Escuchar la teoría' in (await barra(pag, 3))['principal'])
        await pag.evaluate("irAMision(3)"); await pag.click('#vista-mision-3 .escucha-principal'); await pag.wait_for_timeout(80)
        previo = await voz(pag)
        await pag.evaluate("speechSynthesis.cancel()"); await pag.wait_for_timeout(120)   # como haría Byte al empezar a hablar
        v = await voz(pag); b = await barra(pag, 3)
        prueba('si otra voz la interrumpe (Byte), la lectura se para', 'Escuchar la teoría' in b['principal'] and b['pararInactivo'], b)
        prueba('...y no vuelve a cancelar la voz del otro (solo cuenta la cancelación de quien interrumpió)', v['cancel'] == previo['cancel'] + 1, (previo, v))
        await pag.click('#vista-mision-3 .escucha-principal'); await pag.wait_for_timeout(80)
        await pag.evaluate("irAMision(4)"); await pag.click('#vista-mision-4 .escucha-principal'); await pag.wait_for_timeout(100)
        v = await voz(pag)
        prueba('empezar en otra misión cambia la lectura a la nueva', v['ultima']['texto'].startswith('Misión 4:'), v['ultima'])
        await pag.click('#vista-mision-4 .escucha-parar')

        print('\n7. EL TEXTO QUE SE LEE EN LAS 14 MISIONES')
        resultados = await pag.evaluate("""() => [...Array(14).keys()].map(i => { const b = bloquesDeTeoria(i + 1); const t = dividirEnTrozos(b);
            return { n: i + 1, bloques: b.length, empieza: b[0].startsWith('Misión ' + (i + 1) + ':'), repetidos: b.filter((x, k) => k && x === b[k - 1]).length,
                     raros: b.filter(x => /[<>]|\\p{Extended_Pictographic}/u.test(x)).length, largo: Math.max(...t.map(x => x.length)), vacios: t.filter(x => !x.trim()).length }; })""")
        prueba('las 14 teorías tienen texto que leer y empiezan por su título', all(r['bloques'] >= 2 and r['empieza'] for r in resultados), [r['n'] for r in resultados if r['bloques'] < 2 or not r['empieza']])
        prueba('ningún bloque se repite seguido (los párrafos dentro de listas no se leen dos veces)', all(r['repetidos'] == 0 for r in resultados))
        prueba('ningún bloque lleva etiquetas ni emoticonos y ningún trozo pasa de 180 caracteres ni está vacío', all(r['raros'] == 0 and r['largo'] <= 180 and r['vacios'] == 0 for r in resultados), resultados)
        todo = await pag.evaluate("() => [...Array(14).keys()].map(i => dividirEnTrozos(bloquesDeTeoria(i + 1)).join(' ')).join(' ')")
        prueba('se leen los rótulos «Sí puede» y «No puede» de la misión 1', 'Sí puede' in todo and 'No puede' in todo)
        prueba('no se leen botones ni enlaces (glosario, vídeo, filtros del mapa, recursos externos)', not any(x in todo for x in ['Abre el glosario', 'Mira el glosario de esta misión', 'Ver explicación animada', 'Conversar y escribir', 'Teachable Machine', 'Learning Corner']), None)
        prueba('las siglas se deletrean («I A», «E S O») y «6.º» se lee «sexto»', 'I A' in todo and not await pag.evaluate("(t) => /\\bIA\\b/.test(t)", todo) and '.º' not in todo)

        print('\n8. TECLADO Y ERRORES')
        await pag.evaluate("irAMision(6)"); await pag.focus('#vista-mision-6 .escucha-principal'); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(80)
        prueba('se puede empezar con el teclado (Intro sobre el botón)', (await barra(pag, 6))['estado'] == 'Leyendo…')
        await pag.keyboard.press('Space'); await pag.wait_for_timeout(60)
        prueba('...y pausar con la barra espaciadora', (await barra(pag, 6))['estado'] == 'En pausa.')
        await pag.click('#vista-mision-6 .escucha-parar')
        prueba('no hay errores en la página', not errores_pagina, errores_pagina)
        await contexto.close()

        print('\n9. UN NAVEGADOR SIN VOZ')
        contexto, pag, errores_sin = await abrir_con(nav, SIN_VOZ)
        await pag.evaluate("irAMision(2)"); await pag.wait_for_timeout(120)
        datos = await pag.evaluate("() => { const b = document.querySelector('#vista-mision-2 .barra-escucha'); return { botones: b.querySelectorAll('button, select').length, nota: (b.querySelector('.nota-escucha') || {}).textContent || '' }; }")
        prueba('sin voz, la barra no muestra botones y explica el motivo', datos['botones'] == 0 and 'no puede leer en voz alta' in datos['nota'], datos)
        prueba('sin voz tampoco hay errores y el resto de la misión funciona', not errores_sin and await pag.is_visible('#juego-mision-2'), errores_sin)
        await contexto.close()

        print('\n9b. UNA VOZ QUE FALLA')
        contexto, pag, errores_falla = await abrir_con(nav, VOZ_QUE_FALLA)
        await pag.evaluate("irAMision(2)"); await pag.click('#vista-mision-2 .escucha-principal'); await pag.wait_for_timeout(150)
        b = await barra(pag, 2)
        prueba('si la voz falla, la lectura se para y se avisa en la barra (no se queda callada sin decir nada)', 'Escuchar la teoría' in b['principal'] and 'No se ha podido leer en voz alta' in b['estado'], b)
        prueba('...sin errores en la página', not errores_falla, errores_falla)
        await contexto.close()

        print('\n9c. QUÉ VOZ ELIGE EN CADA NAVEGADOR')
        # Abre la web con esas voces, empieza a leer la misión 2 y devuelve (contexto, página, lo que ha pedido leer la voz, textos del selector de voz)
        async def primera_voz(guion, mision=2):
            ctx_voz, pag_voz, errores_voz = await abrir_con(nav, guion)
            await pag_voz.evaluate(f"irAMision({mision})"); await pag_voz.click(f'#vista-mision-{mision} .escucha-principal'); await pag_voz.wait_for_timeout(120)
            opciones = await pag_voz.evaluate("(m) => [...document.querySelectorAll(`#vista-mision-${m} .escucha-voz option`)].map(o => o.textContent)", mision)
            return ctx_voz, pag_voz, await voz(pag_voz), opciones, errores_voz

        ctx_e, pag_e, v, opciones, errores_e = await primera_voz(voz_falsa(VOCES_EDGE))
        prueba('Edge: elige la voz «Natural» por internet antes que la robótica del equipo', v['ultima']['voz'] == 'Microsoft Elvira Online (Natural) - Spanish (Spain)', v['ultima'])
        prueba('Edge: el selector ofrece «Automática» y solo las 2 voces válidas en español (sin las rotas ni la inglesa), indicando la de internet',
               opciones == ['Automática (la más natural)', 'Microsoft Helena - Spanish (Spain)', 'Microsoft Elvira Online (Natural) - Spanish (Spain) · por internet'], opciones)
        prueba('Edge: sin errores en la página', not errores_e, errores_e)
        antes = await voz(pag_e)
        await pag_e.select_option('#vista-mision-2 .escucha-voz', 'Microsoft Helena - Spanish (Spain)|es-ES'); await pag_e.wait_for_timeout(100)
        v = await voz(pag_e)
        prueba('cambiar de voz leyendo la aplica ya, volviendo a empezar el mismo trozo con la voz nueva', v['n'] == antes['n'] + 1 and v['ultima']['voz'] == 'Microsoft Helena - Spanish (Spain)' and v['ultima']['texto'] == antes['ultima']['texto'], (antes, v))
        prueba('la voz elegida se guarda en este dispositivo', await pag_e.evaluate("localStorage.getItem('byte-ia-escucha-voz')") == 'Microsoft Helena - Spanish (Spain)|es-ES')
        prueba('la voz elegida se ve igual en las demás misiones', await pag_e.evaluate("document.querySelector('#vista-mision-6 .escucha-voz').value") == 'Microsoft Helena - Spanish (Spain)|es-ES')
        await pag_e.click('#vista-mision-2 .escucha-parar')
        await pag_e.reload(); await pag_e.click('.tarjeta-perfil button:has-text("Jugar")'); await pag_e.wait_for_timeout(200)
        await pag_e.evaluate("irAMision(2)")
        prueba('tras recargar, la voz elegida se mantiene', await pag_e.evaluate("document.querySelector('#vista-mision-2 .escucha-voz').value") == 'Microsoft Helena - Spanish (Spain)|es-ES')
        await pag_e.select_option('#vista-mision-2 .escucha-voz', ''); await pag_e.click('#vista-mision-2 .escucha-principal'); await pag_e.wait_for_timeout(100)
        prueba('volver a «Automática» borra la elección y vuelve a la voz natural', await pag_e.evaluate("localStorage.getItem('byte-ia-escucha-voz')") is None and (await voz(pag_e))['ultima']['voz'].startswith('Microsoft Elvira'))
        await pag_e.evaluate("estadoJuego.voz = true; hablarGuia('Hola')")
        prueba('la voz de Byte en el chat usa la misma elección automática, a ritmo natural (1) y sin tocar el tono', (await voz(pag_e))['ultima']['voz'].startswith('Microsoft Elvira') and (await voz(pag_e))['ultima']['texto'] == 'Hola' and (await voz(pag_e))['ultima']['ritmo'] == 1)
        await pag_e.evaluate("localStorage.setItem('byte-ia-escucha-voz', 'Voz Fantasma|es-ES')"); await pag_e.reload(); await pag_e.click('.tarjeta-perfil button:has-text("Jugar")'); await pag_e.wait_for_timeout(200)
        await pag_e.evaluate("irAMision(2)"); await pag_e.click('#vista-mision-2 .escucha-principal'); await pag_e.wait_for_timeout(100)
        prueba('si la voz guardada ya no existe, se usa la automática', await pag_e.evaluate("document.querySelector('#vista-mision-2 .escucha-voz').value") == '' and (await voz(pag_e))['ultima']['voz'].startswith('Microsoft Elvira'))
        await ctx_e.close()

        ctx_s, pag_s, v, opciones, errores_s = await primera_voz(voz_falsa(VOCES_SAFARI))
        prueba('Safari: elige la voz mejorada de España antes que la normal', v['ultima']['voz'] == 'Mónica (mejorada)', v['ultima'])
        prueba('Safari: el selector no ofrece la voz inglesa y todas son del dispositivo (ninguna «por internet»)', 'Samantha' not in ' '.join(opciones) and not any('por internet' in o for o in opciones) and len(opciones) == 5, opciones)
        prueba('Safari: reconoce los idiomas «es-MX» y «es_MX» (guion y guion bajo)', any(o.startswith('Paulina') for o in opciones) and any(o.startswith('Siri Voz 1') for o in opciones), opciones)
        await ctx_s.close()

        ctx_c, pag_c, v, opciones, errores_c = await primera_voz(voz_falsa(VOCES_CHROME))
        prueba('Chrome con solo voces por internet: elige «Google español» (de España)', v['ultima']['voz'] == 'Google español', v['ultima'])
        prueba('Chrome: todas las voces del selector indican «por internet»', all(o.endswith('· por internet') for o in opciones[1:]) and len(opciones) == 3, opciones)
        await ctx_c.close()

        ctx_w, pag_w, v, opciones, errores_w = await primera_voz(voz_falsa(VOCES_CHROME_WINDOWS))
        prueba('Chrome en Windows: elige «Google español» (de España) antes que la voz robótica del equipo y que la de Estados Unidos', v['ultima']['voz'] == 'Google español', v['ultima'])
        await ctx_w.close()
        ctx_m, pag_m, v, opciones, errores_m = await primera_voz(voz_falsa(VOCES_CHROME_MAC))
        prueba('Chrome en Mac: elige «Google español» aunque haya una voz mejorada de Apple', v['ultima']['voz'] == 'Google español', v['ultima'])
        await ctx_m.close()

        ctx_n, pag_n, v, opciones, errores_n = await primera_voz(voz_falsa(VOCES_SIN_ESPANOL))
        prueba('sin ninguna voz en español, no falla: lee con el idioma es-ES y el navegador decide la voz', v['ultima'] and v['ultima']['voz'] is None and v['ultima']['lang'] == 'es-ES' and opciones == ['Automática (la más natural)'] and not errores_n, (v, opciones, errores_n))
        await ctx_n.close()

        ctx_t, pag_t, _ = await abrir_con(nav, voz_falsa(VOCES_EDGE, retraso=True))
        await pag_t.wait_for_timeout(900); await pag_t.evaluate("irAMision(2)")
        opciones = await pag_t.evaluate("[...document.querySelectorAll('#vista-mision-2 .escucha-voz option')].map(o => o.textContent)")
        prueba('si el navegador carga las voces con retraso (como Chrome), el selector se rellena solo cuando llegan', len(opciones) == 3, opciones)
        await ctx_t.close()

        print('\n9d. SIN INTERNET')
        ctx_f, pag_f, v, opciones, errores_f = await primera_voz(voz_falsa(VOCES_EDGE, falla_internet=True))
        await pag_f.wait_for_timeout(150)
        v = await voz(pag_f); b = await barra(pag_f, 2)
        prueba('si falla la voz por internet, sigue leyendo con la mejor voz del dispositivo', v['ultima']['voz'] == 'Microsoft Helena - Spanish (Spain)' and 'Leyendo…' in b['estado'], (v['ultima'], b))
        prueba('...y lo dice en la barra («con una voz de este dispositivo»)', 'con una voz de este dispositivo' in b['estado'], b)
        total = await acabar_todo(pag_f); textos = await pag_f.evaluate("() => __voz.habladas.filter(h => h.voz === 'Microsoft Helena - Spanish (Spain)').length")
        prueba('...y lee el resto del temario con esa voz hasta el final', total >= 2 and textos >= 2 and (await barra(pag_f, 2))['estado'] == 'Lectura terminada.', (total, textos))
        prueba('sin errores en la página', not errores_f, errores_f)
        await ctx_f.close()
        ctx_f, pag_f, v, opciones, errores_f = await primera_voz(voz_falsa(VOCES_CHROME, falla_internet=True)); await pag_f.wait_for_timeout(150)
        b = await barra(pag_f, 2)
        prueba('si fallan todas las voces y no hay ninguna del dispositivo, se avisa en lugar de quedarse callada', 'No se ha podido leer en voz alta' in b['estado'] and 'Escuchar la teoría' in b['principal'], b)
        await ctx_f.close()

        print('\n10. SE ADAPTA A CADA PANTALLA')
        for ancho, alto, comodo in [(320, 568, False), (320, 568, True), (390, 844, False), (768, 1024, False), (1280, 800, False), (1920, 1080, False), (844, 390, False)]:
            contexto, pag, _ = await abrir_con(nav, VOZ_FALSA, ancho, alto, comodo)
            await pag.evaluate("irAMision(1)"); await pag.wait_for_timeout(150)
            medidas = await pag.evaluate("""() => { const b = document.querySelector('#vista-mision-1 .barra-escucha').getBoundingClientRect(); const e = document.documentElement;
                const controles = [...document.querySelectorAll('#vista-mision-1 .barra-escucha button, #vista-mision-1 .barra-escucha select')].map(c => { const r = c.getBoundingClientRect(); return { an: r.width, al: r.height, dentro: r.left >= 0 && r.right <= innerWidth + 0.5 }; });
                return { desborde: e.scrollWidth - e.clientWidth, dentro: b.left >= 0 && b.right <= innerWidth + 0.5, controles }; }""")
            etiqueta = f'{ancho}×{alto}' + (' con texto cómodo' if comodo else '')
            prueba(f'{etiqueta}: la página no se desborda y la barra cabe entera', medidas['desborde'] <= 0 and medidas['dentro'], medidas)
            prueba(f'{etiqueta}: los 4 controles miden al menos 44 px de alto y de ancho (con 0,1 px de margen por redondeos) y están dentro de la pantalla', len(medidas['controles']) == 4 and all(c['al'] >= 43.9 and c['an'] >= 43.9 and c['dentro'] for c in medidas['controles']), medidas['controles'])
            await contexto.close()

        # Letra al 200 % con «texto cómodo» en un móvil: es el caso más duro y ya hizo falta corregir el selector de velocidad
        for zoom in ['150%', '200%']:
            contexto, pag, _ = await abrir_con(nav, VOZ_FALSA, 390, 844, True)
            await pag.evaluate(f"document.documentElement.style.fontSize = '{zoom}'")
            await pag.evaluate("irAMision(1)"); await pag.wait_for_timeout(150)
            medidas = await pag.evaluate("""() => { const e = document.documentElement; const b = document.querySelector('#vista-mision-1 .barra-escucha').getBoundingClientRect();
                const fuera = [...document.querySelectorAll('#vista-mision-1 .barra-escucha *')].filter(c => { const r = c.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > innerWidth + 0.5); }).map(c => c.className);
                return { desborde: e.scrollWidth - e.clientWidth, fuera, dentro: b.right <= innerWidth + 0.5 }; }""")
            prueba(f'390×844 con letra al {zoom} y texto cómodo: nada de la barra se sale de la pantalla', medidas['desborde'] <= 0 and not medidas['fuera'] and medidas['dentro'], medidas)
            await contexto.close()

        await nav.close()
    resumen()

asyncio.run(principal())
