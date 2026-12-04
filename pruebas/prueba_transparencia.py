"""Pruebas de transparencia y privacidad: sin peticiones a otras webs, página de privacidad, racha con día de descanso, aviso antes de salir a otra web, textos neutros, tarjeta de compartir y aviso del detector."""
import asyncio
from comun import *

# Estado de prueba con todas las etapas desbloqueadas.
def estado_libre():
    d = estado(16); d['ajustes']['desbloquearTodo'] = True; return d

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. SIN PETICIONES A OTRAS WEBS')
        contexto = await nav.new_context(viewport={'width': 390, 'height': 844}); pag = await contexto.new_page()
        peticiones = []; fallidas = []
        pag.on('request', lambda r: peticiones.append(r.url)); pag.on('response', lambda r: fallidas.append((r.status, r.url)) if r.status >= 400 else None)
        await pag.goto(URL); await pag.wait_for_timeout(1500)
        ajenas = [u for u in peticiones if not u.startswith(ORIGEN) and not u.startswith('data:')]
        prueba('al cargar, la web no pide nada a ningún otro dominio', not ajenas, ajenas)
        html = await pag.content()
        prueba('el código no menciona Google Fonts', 'googleapis' not in html and 'gstatic' not in html)
        prueba('las únicas peticiones fallidas son archivos propios opcionales (tipografías y vídeo) que aún no se han subido', all(('/fuentes/' in u or u.endswith('/explicacion.mp4')) and u.startswith(ORIGEN) for _, u in fallidas), fallidas)
        fuentes = await pag.evaluate("() => ({ titulos: getComputedStyle(document.documentElement).getPropertyValue('--fuente-titulos'), texto: getComputedStyle(document.documentElement).getPropertyValue('--fuente-texto') })")
        prueba('si faltan las tipografías, quedan alternativas del sistema (system-ui)', 'system-ui' in fuentes['titulos'] and 'system-ui' in fuentes['texto'], fuentes)
        await contexto.close()

        print('\n2. PRIVACIDAD')
        contexto, pag, errores_pagina = await abrir(nav)
        prueba('el pie de página con «Privacidad» está en la pantalla de perfiles', await pag.locator('.pie-pagina [data-accion="abrir-privacidad"]').count() == 1)
        await pag.click('.pie-pagina [data-accion="abrir-privacidad"]'); await pag.wait_for_selector('#ventana-privacidad[open]')
        t = await pag.inner_text('#ventana-privacidad')
        for frase in ['Qué se guarda en tu dispositivo', 'Qué no hace', 'Qué puede salir de tu dispositivo', 'Cómo borrar tus datos', 'Para familias y docentes', 'No usa cookies', 'No pone anuncios', 'GitHub Pages', 'dirección IP', 'no un documento legal']:
            prueba(f'la página de privacidad dice «{frase}»', frase in t, t[:60])
        prueba('tiene 5 apartados con título', await pag.locator('#ventana-privacidad h3').count() == 5)
        await pag.keyboard.press('Escape'); prueba('Esc la cierra', not await pag.is_visible('#ventana-privacidad'))
        await pag.click('.pie-pagina [data-accion="abrir-privacidad"]'); await pag.click('#ventana-privacidad [data-accion="cerrar-privacidad"]'); prueba('el botón «Cerrar» la cierra', not await pag.is_visible('#ventana-privacidad'))
        await pag.click('.pie-pagina [data-accion="abrir-privacidad"]'); await pag.mouse.click(5, 5); await pag.wait_for_timeout(200); prueba('pulsar fuera la cierra', not await pag.is_visible('#ventana-privacidad'))
        await contexto.close()
        contexto, pag, errores_pagina = await abrir(nav, estado()); await abrir_chat(pag)
        await preguntar(pag, 'abre la privacidad'); await pag.wait_for_selector('#ventana-privacidad[open]', timeout=3000); prueba('Byte abre la privacidad con «abre la privacidad»', True)
        await pag.keyboard.press('Escape'); await abrir_chat(pag)
        r = await preguntar(pag, 'donde se guardan mis datos'); prueba('Byte responde a «dónde se guardan mis datos» y remite a «Privacidad»', 'Privacidad' in r and 'dispositivo' in r, r[:90])
        d = await pag.evaluate("() => { const ids = {}; document.querySelectorAll('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1); return Object.entries(ids).filter(([k, v]) => v > 1); }")
        prueba('no hay identificadores repetidos', not d, d)
        await contexto.close()

        print('\n3. RACHA CON DÍA DE DESCANSO')
        contexto, pag, errores_pagina = await abrir(nav, estado())
        # Devuelve el código JavaScript que calcula la fecha de hace n días (para simular cuándo se jugó el último reto).
        def fecha_hace(n): return f"(() => {{ const d = new Date(); d.setDate(d.getDate() - {n}); return fechaLocalIso(d); }})()"
        casos = [
            ('jugó hoy', fecha_hace(0), "''", 5, 5, None), ('jugó ayer', fecha_hace(1), "''", 5, 5, None), ('se saltó un día y el descanso está libre', fecha_hace(2), "''", 5, 5, None),
            ('se saltó un día y ya descansó hace 3 días', fecha_hace(2), fecha_hace(3), 5, 0, None), ('se saltó un día y descansó hace 7 días', fecha_hace(2), fecha_hace(7), 5, 5, None),
            ('se saltó un día y descansó hace 6 días', fecha_hace(2), fecha_hace(6), 5, 0, None), ('se saltó dos días', fecha_hace(3), "''", 5, 0, None),
        ]
        for nombre, ultimo, descanso, dias, esperada, _ in casos:
            r = await pag.evaluate(f"() => {{ estadoJuego.racha = {{ ultimoDia: {ultimo}, dias: {dias}, mejor: {dias}, descanso: {descanso} }}; return rachaDeDias(estadoJuego); }}")
            prueba(f'racha: {nombre} → {esperada}', r == esperada, r)
        r = await pag.evaluate(f"() => {{ estadoJuego.racha = {{ ultimoDia: {fecha_hace(2)}, dias: 5, mejor: 5, descanso: '' }}; registrarRetoDelDia(); return estadoJuego.racha; }}")
        prueba('al jugar tras un día de descanso, la racha sube y se anota el descanso (ayer)', r['dias'] == 6 and r['descanso'] != '' and r['ultimoDia'] != '', r)
        r = await pag.evaluate(f"() => {{ estadoJuego.racha = {{ ultimoDia: {fecha_hace(2)}, dias: 5, mejor: 5, descanso: {fecha_hace(4)} }}; registrarRetoDelDia(); return estadoJuego.racha; }}")
        prueba('si ya descansó hace 4 días, saltarse otro día reinicia la racha a 1 y se conserva la mejor', r['dias'] == 1 and r['mejor'] == 5, r)
        r = await pag.evaluate(f"() => {{ estadoJuego.racha = {{ ultimoDia: {fecha_hace(1)}, dias: 3, mejor: 3, descanso: '' }}; registrarRetoDelDia(); return estadoJuego.racha; }}")
        prueba('jugar dos días seguidos sube la racha sin gastar descanso', r['dias'] == 4 and r['descanso'] == '', r)
        r = await pag.evaluate("() => normalizarPerfil({ nombre: 'Ana', racha: { ultimoDia: '2026-01-02', dias: 3, mejor: 3, descanso: '<script>' } }).racha")
        prueba('el campo «descanso» guardado se sanea', r['descanso'] == '' and r['ultimoDia'] == '2026-01-02', r)
        r = await pag.evaluate("() => normalizarPerfil({ nombre: 'Ana', racha: { ultimoDia: '2026-01-02', dias: 3, mejor: 3, descanso: '2026-01-01' } }).racha.descanso")
        prueba('y un descanso válido se conserva', r == '2026-01-01', r)
        # textos
        await pag.evaluate(f"() => {{ estadoJuego.racha = {{ ultimoDia: {fecha_hace(1)}, dias: 4, mejor: 4, descanso: '' }}; pintarZonaHoy(); }}")
        hoy = await pag.inner_text('.tarjeta-hoy-reto')
        prueba('la tarjeta del reto invita a sumar y avisa del descanso, sin culpa', 'seguir sumando' in hoy and 'descansar sin perderla' in hoy and 'toca mantenerla' not in hoy, hoy)
        todo = await pag.evaluate("() => { const t = []; (function f(o) { if (typeof o === 'string') t.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(f); })(frasesDeByte); return t.join(' '); }")
        prueba('ninguna frase de Byte dice que la racha «se pierde» al saltarse un día', 'se pierde' not in todo and 'mantenerla' not in todo)
        await pag.click('[data-accion="ir-reto"]'); pantalla = await pag.inner_text('#vista-reto')
        prueba('la pantalla del reto no habla de perder la racha ni de «cada día»', 'se pierde' not in pantalla and 'mantenerla' not in pantalla and 'Hazlo cada día' not in pantalla, pantalla[:150])
        await contexto.close()

        print('\n4. AVISO ANTES DE SALIR A OTRA WEB')
        contexto, pag, errores_pagina = await abrir(nav, estado_libre(), permisos=[])
        enlaces = await pag.evaluate("() => { const l = [...document.querySelectorAll('.lista-recursos a')]; return { total: l.length, bien: l.filter(a => a.classList.contains('enlace-externo') && a.target === '_blank' && /noopener/.test(a.rel) && /noreferrer/.test(a.rel)).length }; }")
        prueba(f'los {enlaces["total"]} enlaces externos llevan la marca, abren en pestaña nueva y con noopener noreferrer', enlaces['total'] >= 4 and enlaces['total'] == enlaces['bien'], enlaces)
        await pag.evaluate("irAMision(1)"); await pag.click('#vista-mision-1 summary')
        enlace = pag.locator('#vista-mision-1 .lista-recursos a').first
        paginas_antes = len(contexto.pages)
        await enlace.click(); await pag.wait_for_selector('#ventana-salida[open]')
        t = await pag.inner_text('#ventana-salida')
        prueba('pulsar el enlace NO abre otra pestaña: antes sale el aviso con el nombre de la web', len(contexto.pages) == paginas_antes and 'Vas a salir de Byte IA' in t and 'learning.europa.eu' in t and 'habla antes con un adulto' in t, t[:120])
        prueba('en una web sin riesgo especial no hay aviso extra', not await pag.is_visible('#aviso-salida-extra'))
        await pag.click('[data-accion="cancelar-salida"]'); await pag.wait_for_timeout(200)
        prueba('«Quedarme aquí» cierra el aviso y no se abre ninguna pestaña', not await pag.is_visible('#ventana-salida') and len(contexto.pages) == paginas_antes)
        await enlace.click(); await pag.wait_for_selector('#ventana-salida[open]'); await pag.keyboard.press('Escape'); await pag.wait_for_timeout(200)
        prueba('Esc también cancela', not await pag.is_visible('#ventana-salida') and len(contexto.pages) == paginas_antes)
        await enlace.click(modifiers=['Control']); await pag.wait_for_selector('#ventana-salida[open]')
        prueba('Ctrl + clic tampoco se salta el aviso', len(contexto.pages) == paginas_antes)
        await pag.keyboard.press('Escape')
        await enlace.click(button='middle'); await pag.wait_for_timeout(300)
        prueba('el clic central tampoco se salta el aviso', await pag.is_visible('#ventana-salida') and len(contexto.pages) == paginas_antes)
        async with contexto.expect_page() as nueva:
            await pag.click('[data-accion="confirmar-salida"]')
        ventana_emergente = await nueva.value
        prueba('«Ir a la web» abre la web en una pestaña nueva y sin vínculo con la app (noopener)', await ventana_emergente.evaluate("window.opener === null"), ventana_emergente.url)
        await ventana_emergente.close(); await pag.wait_for_timeout(200)
        prueba('y el aviso se cierra', not await pag.is_visible('#ventana-salida'))
        await pag.evaluate("irAMision(9)"); await pag.click('#vista-mision-9 summary')
        cam = pag.locator('#vista-mision-9 .lista-recursos a', has_text='Teachable').first
        await cam.click(); await pag.wait_for_selector('#ventana-salida[open]')
        prueba('con Teachable Machine el aviso añade lo de la cámara y el permiso de un adulto', await pag.is_visible('#aviso-salida-extra') and 'cámara' in await pag.inner_text('#aviso-salida-extra') and 'adulto' in await pag.inner_text('#aviso-salida-extra'))
        await pag.keyboard.press('Escape')
        prueba('sin errores de JavaScript', not errores_pagina, errores_pagina)
        await contexto.close()

        print('\n5. TEXTOS NEUTROS, COMPARTIR Y DETECTOR')
        contexto, pag, errores_pagina = await abrir(nav, estado_libre())
        toda = await pag.evaluate("""() => { const t = []; listaMisiones.forEach(m => t.push(m.titulo + ' ' + String(m.explicacion).replace(/<[^>]+>/g, ' '))); t.push(JSON.stringify(frasesDeByte)); t.push(JSON.stringify(listaRoles)); t.push(JSON.stringify(CRITERIOS_DE_INSTRUCCION.map(c => c.falta))); t.push(JSON.stringify(SENALES_DE_BULO.map(s => s.explicacion))); t.push(JSON.stringify(TIPOS_DE_DATO)); t.push(construirInstruccionMejorada('explica la fotosíntesis', {})); return t.join(' '); }""")
        for malo in ['para un chico de 12 años', 'un profesor paciente', 'un profesor de ciencias paciente', 'ni a un amigo', 'Un compañero propone', 'un amigo me ha contado']:
            prueba(f'ya no aparece «{malo}»', malo not in toda)
        prueba('el prompt mejorado usa «una persona experta y paciente»', 'Actúa como [una persona experta y paciente]' in toda)
        prueba('el ejemplo de público es neutro: «para alguien de 12 años»', 'para alguien de 12 años' in toda)
        await pag.click('#heroe-jugador button:has-text("Compartir")'); await pag.wait_for_selector('#ventana-compartir[open]')
        t = await pag.inner_text('#ventana-compartir')
        prueba('al compartir hay un aviso claro: solo con gente que conozcas y sin nombre completo', 'Antes de compartir' in t and 'gente que conozcas' in t and 'nombre completo' in t, t[:200])
        await pag.keyboard.press('Escape'); await pag.evaluate("abrirHerramientas('datos')")
        prueba('el detector muestra, abierta, la lista «Qué NO detecta esta herramienta»', await pag.locator('#panel-herramienta details.aviso-no-detecto[open]').count() == 1 and await pag.locator('#panel-herramienta .aviso-no-detecto li').count() == 5)
        t = await pag.inner_text('#panel-herramienta .aviso-no-detecto')
        prueba('y avisa de quitar lo personal aunque no lo marque', 'Qué NO detecta' in t and 'quítalo aunque la herramienta no lo marque' in t, t[:120])
        alto = await pag.evaluate("Math.round(document.querySelector('.aviso-no-detecto summary').getBoundingClientRect().height)")
        prueba('el desplegable mide al menos 48 px', alto >= 48, alto)
        await contexto.close()
        await nav.close()
asyncio.run(principal()); resumen()
