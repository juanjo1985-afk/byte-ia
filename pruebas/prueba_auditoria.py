# -*- coding: utf-8 -*-
"""Pruebas de las correcciones de la auditoría: accesibilidad, mapa plegado, importación con escudo de privacidad, reinicio del progreso y tema del sistema."""
import asyncio, json, os, tempfile
from playwright.async_api import async_playwright
from comun import *


# Crea un archivo JSON temporal con ese contenido para probar la importación.
def archivo_json(objeto):
    ruta = os.path.join(tempfile.mkdtemp(), 'copia.json')
    open(ruta, 'w', encoding='utf-8').write(json.dumps(objeto))
    return ruta


# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. ACCESIBILIDAD DEL MAPA')
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        await pag.evaluate('irAlMapa()')
        primero = await pag.evaluate("[...document.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex=\"-1\"])')][0].textContent.trim()")
        prueba('el primer elemento enfocable de la página es «Saltar al contenido»', 'Saltar al contenido' in primero, primero)
        await pag.focus('.saltar-contenido')
        prueba('al recibir el foco, el enlace de salto se ve (queda dentro de la pantalla)', await pag.evaluate("document.querySelector('.saltar-contenido').getBoundingClientRect().top >= 0"))
        url = pag.url
        await pag.keyboard.press('Enter')
        prueba('al activarlo, el foco pasa al contenido principal sin cambiar la dirección de la página', await pag.evaluate("document.activeElement.id") == 'contenido-principal' and pag.url == url, pag.url)
        r = await pag.evaluate("""() => ({ navs: [...document.querySelectorAll('nav')].map(n => n.getAttribute('aria-label')), mains: document.querySelectorAll('main').length,
            niveles: [...document.querySelectorAll('h1,h2,h3,h4,[role=heading]')].filter(h => h.getClientRects().length).map(h => h.getAttribute('aria-level') ? +h.getAttribute('aria-level') : +h.tagName[1]),
            repetir: [...document.querySelectorAll('[data-accion="ir-mision"]')].map(b => b.getAttribute('aria-label') || b.textContent.trim()) })""")
        prueba('hay dos regiones de navegación con nombre y un solo main', len([x for x in r['navs'] if x]) >= 2 and r['mains'] == 1, r['navs'])
        saltos = [(a, b) for a, b in zip(r['niveles'], r['niveles'][1:]) if b - a > 1]
        prueba('los encabezados del mapa no saltan de nivel', not saltos, (saltos, r['niveles'][:12]))
        nombres = [n for n in r['repetir']]
        prueba('los botones de misión tienen nombres distintos y empiezan por el texto visible', len(nombres) == len(set(nombres)) and all(n.startswith(('Repetir misión', 'Empezar misión', 'Continuar', '🔒')) for n in nombres), [n for n in nombres if nombres.count(n) > 1][:3])
        await ctx.close()
        for ancho in (320, 390, 1366):
            ctx, pag, errores = await abrir(nav, estado(42), ancho, 800)
            for pestana in ('agentes', 'duelo'):
                await pag.evaluate(f"abrirHerramientas('{pestana}')")
                pequenos = await pag.evaluate("[...document.querySelectorAll('#panel-herramienta input')].filter(i => i.getBoundingClientRect().width < 23.5 || i.getBoundingClientRect().height < 23.5).length")
                prueba(f'a {ancho} px, las casillas y botones de opción de «{pestana}» miden al menos 24×24 px', pequenos == 0, pequenos)
            await ctx.close()
        ctx, pag, errores = await abrir(nav, estado(42), 390, 844)
        await pag.wait_for_timeout(500)
        fuentes = await pag.evaluate("[...document.fonts].map(f => f.family + ':' + f.status)")
        prueba('las tres tipografías propias cargan (estado «loaded») cuando se sirven desde la carpeta', sorted(fuentes) == ['Inter:loaded', 'JetBrains Mono:loaded', 'Unbounded:loaded'], fuentes)
        await ctx.close()

        print('\n2. EL MAPA NO ES LARGUÍSIMO')
        ctx, pag, errores = await abrir(nav, estado(0), 390, 844)
        await pag.evaluate('irAlMapa()'); await pag.wait_for_timeout(200)
        alto = await pag.evaluate('document.documentElement.scrollHeight')
        prueba('con un perfil nuevo, el mapa del móvil mide menos de 8 pantallas', alto / 844 < 8, round(alto / 844, 1))
        await ctx.close()
        ctx, pag, errores = await abrir(nav, estado(42), 390, 844)
        await pag.evaluate('irAlMapa()'); await pag.wait_for_timeout(200)
        alto2 = await pag.evaluate('document.documentElement.scrollHeight')
        prueba('con 14 misiones hechas, el mapa del móvil mide menos de 9 pantallas (antes más de 26)', alto2 / 844 < 9, round(alto2 / 844, 1))
        await ctx.close()
        ctx, pag, errores = await abrir(nav, estado(0), 390, 844)
        await pag.evaluate('irAlMapa()'); await pag.wait_for_timeout(200)
        prueba('el grupo de agentes y academias empieza plegado', not await pag.evaluate("document.getElementById('grupo-academias').open"))
        prueba('las misiones de las etapas bloqueadas van plegadas (y siguen en la página, desactivadas)', await pag.locator('.etapa-bloqueada details.misiones-plegadas:not([open])').count() >= 3 and await pag.locator('.etapa-bloqueada [data-accion="ir-mision"]:disabled').count() >= 8)
        titulo = await pag.inner_text('#grupo-academias summary')
        prueba('el título del grupo dice cuántas etapas hay y cuántas están superadas', f'{CIFRAS["etapas"] - 4} etapas' in titulo and 'superadas' in titulo, titulo)
        await pag.evaluate("document.querySelector('#grupo-academias summary').click()"); await pag.evaluate('irAMision(1)'); await pag.evaluate('irAlMapa()')
        prueba('lo que elige la persona se conserva al volver al mapa', await pag.evaluate("document.getElementById('grupo-academias').open"))
        await ctx.close()
        datos = estado(42)
        ctx, pag, errores = await abrir(nav, datos, 390, 844)
        await pag.evaluate("estadoJuego.estrellasPorMision[21] = 3; estadoJuego.completadas[21] = true; guardarProgreso();"); await pag.evaluate('irAlMapa()')
        prueba('si ya hay progreso en esas etapas, el grupo se abre solo', await pag.evaluate("document.getElementById('grupo-academias').open"))
        await ctx.close()

        print('\n3. LA IMPORTACIÓN NO SE SALTA EL ESCUDO DE PRIVACIDAD')
        ctx, pag, errores = await abrir(nav, None, 390, 844)
        perfiles = [{'id': 'a1', 'nombre': 'Juan Pérez García', 'avatar': 'capucha.visor.lima.ninguno'}, {'id': 'a2', 'nombre': 'Lucia 612345678', 'avatar': 'capucha.visor.lima.ninguno'},
                    {'id': 'a3', 'nombre': 'ana@correo.com', 'avatar': 'capucha.visor.lima.ninguno'}, {'id': 'a4', 'nombre': '<b>x</b>', 'avatar': 'capucha.visor.lima.ninguno'},
                    {'id': 'a5', 'nombre': 'Lucía', 'avatar': 'capucha.visor.lima.ninguno'}]
        await pag.set_input_files('#archivo-copia', archivo_json({'version': 3, 'perfiles': perfiles})); await pag.wait_for_timeout(400)
        nombres = await pag.evaluate('almacen.perfiles.map(p => p.nombre)')
        prueba('los nombres con apellidos, teléfono, correo o HTML pasan a «Jugador» y «Lucía» se conserva', nombres == ['Jugador', 'Jugador', 'Jugador', 'Jugador', 'Lucía'], nombres)
        await ctx.close()

        print('\n4. REINICIO DEL PROGRESO')
        ctx, pag, errores = await abrir(nav, estado(42), 1366, 900)
        await pag.evaluate('irAlMapa()')
        antes = await pag.evaluate('almacen.perfiles[0].estrellasPorMision.reduce((a, b) => a + b, 0)')
        pag.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pag.evaluate("document.querySelector('[data-accion=\"borrar-progreso\"]').click()"); await pag.wait_for_timeout(300)
        despues = await pag.evaluate('({ estrellas: almacen.perfiles[0].estrellasPorMision.reduce((a, b) => a + b, 0), hechas: almacen.perfiles[0].completadas.filter(Boolean).length, nombre: almacen.perfiles[0].nombre, perfiles: almacen.perfiles.length })')
        prueba('«Borrar mis estrellas» deja 0 estrellas y 0 misiones, conserva el perfil y su nombre', antes == 42 and despues['estrellas'] == 0 and despues['hechas'] == 0 and despues['nombre'] == 'Lucía' and despues['perfiles'] == 1, (antes, despues))
        await ctx.close()

        print('\n5. TEMA DEL SISTEMA')
        for esquema, esperado in (('light', 'claro'), ('dark', 'oscuro')):
            ctx = await nav.new_context(color_scheme=esquema); pag = await ctx.new_page(); await pag.goto(URL)
            tema = await pag.evaluate("document.documentElement.getAttribute('data-tema')")
            prueba(f'en la primera visita con el sistema en {esquema}, la web usa el tema {esperado}', tema == esperado, tema)
            await ctx.close()

        print('\n6. ENLACES A LAS ACADEMIAS Y GLOBO DE LA GUÍA')
        ctx, pag, errores = await abrir(nav, estado(42), 390, 844)
        r = await pag.evaluate("""() => { const faltan = [], malos = [];
            for (let n = 18; n <= 37; n++) { const lista = listaRecursos.filter(x => x.misiones.indexOf(n) >= 0); if (!lista.length) faltan.push(n);
              lista.forEach(x => { if (x.url.indexOf('https://') !== 0 || !x.aviso || !x.titulo || !x.descripcion) malos.push(n); }); }
            return { faltan, malos }; }""")
        prueba('cada misión de las etapas 6 a 14 tiene su enlace «Para saber más» con https y aviso', not r['faltan'] and not r['malos'], r)
        await pag.evaluate('irAMision(30)'); await pag.wait_for_selector('#vista-mision-30:not([hidden])')
        enlace = await pag.evaluate("(() => { const a = document.querySelector('#vista-mision-30 .lista-recursos a'); return a ? [a.getAttribute('target'), a.getAttribute('rel'), (a.getAttribute('data-aviso') || '').length > 20] : null; })()")
        prueba('en la misión 30 se ve el enlace, se abre en otra pestaña con noopener y lleva aviso', enlace == ['_blank', 'noopener noreferrer', True], enlace)
        await pag.evaluate("decirGuia('Una prueba de la burbuja de la guía.', 'contento')"); await pag.wait_for_timeout(300)
        estilos = await pag.evaluate("[getComputedStyle(document.getElementById('asistente-globo')).pointerEvents, getComputedStyle(document.querySelector('.globo-cerrar')).pointerEvents, Math.round(document.querySelector('.globo-cerrar').getBoundingClientRect().width)]")
        prueba('el globo deja pasar los toques, pero su botón de cerrar los recibe y mide al menos 44 px', estilos[0] == 'none' and estilos[1] == 'auto' and estilos[2] >= 44, estilos)
        await pag.click('.globo-cerrar'); await pag.wait_for_timeout(150)
        prueba('al pulsar la ✕ el globo se cierra', not await pag.is_visible('#asistente-globo'))
        await ctx.close()
        await nav.close()
    resumen()


asyncio.run(principal())
