"""Lote 5 del plan de mejora: familias, docentes y documentación. Ficha visible, README sin contradicciones, metadatos y público único."""
import asyncio, re
from comun import *

async def principal():
    fuente = (RAIZ / 'index.html').read_text(encoding='utf-8'); readme = (RAIZ / 'README.md').read_text(encoding='utf-8'); doc = (RAIZ / 'docs' / 'DOCUMENTACION.md').read_text(encoding='utf-8')
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(), 390, 844)

        print('\n5-01. FICHA PARA FAMILIAS Y DOCENTES')
        await pag.evaluate("() => irAPerfiles()"); await pag.wait_for_timeout(200)
        prueba('el enlace «Para familias y docentes» está en el pie de la pantalla de perfiles', await pag.locator('.pie-pagina [data-accion="abrir-familias"]').is_visible())
        await pag.click('.pie-pagina [data-accion="abrir-familias"]'); await pag.wait_for_selector('#ventana-familias[open]')
        texto = await pag.inner_text('#ventana-familias')
        for frase in ('1.º de ESO (11 a 13 años)', 'pensada para España', '41 misiones en 15 etapas', 'No hay cuentas ni servidor propio', 'ANAR 900 20 20 10', 'no sustituye la valoración del docente', 'cifras ficticias', 'que no se conecte con otros sitios', 'solo como inspiración temática; no hay vinculación ni aval'):
            prueba(f'la ficha dice «{frase}»', frase in texto)
        prueba('la ficha tiene 6 apartados con título', await pag.locator('#ventana-familias h3:visible').count() == 6, await pag.locator('#ventana-familias h3:visible').all_inner_texts())
        contacto = await pag.evaluate("() => (typeof CONTACTO_DE_LA_FICHA === 'string' ? CONTACTO_DE_LA_FICHA : '').trim()")
        visible_contacto = await pag.locator('#apartado-contacto-ficha').is_visible()
        prueba('el apartado «Contacto» solo se ve si hay contacto escrito en CONTACTO_DE_LA_FICHA', visible_contacto == bool(contacto), (contacto, visible_contacto))
        await pag.keyboard.press('Escape'); prueba('Esc la cierra', not await pag.is_visible('#ventana-familias'))
        await pag.click('.pie-pagina [data-accion="abrir-familias"]'); await pag.click('#ventana-familias [data-accion="cerrar-familias"]'); prueba('el botón Cerrar la cierra', not await pag.is_visible('#ventana-familias'))
        await pag.click('.pie-pagina [data-accion="abrir-familias"]'); await pag.mouse.click(5, 5); await pag.wait_for_timeout(200); prueba('pulsar fuera la cierra', not await pag.is_visible('#ventana-familias'))
        await pag.evaluate("() => irAlMapa()"); await pag.wait_for_timeout(200)
        prueba('también se puede abrir desde el mapa', await pag.locator('.pie-pagina [data-accion="abrir-familias"]').is_visible())

        print('\n5-02. README SIN CONTRADICCIONES')
        prueba('el README ya no dice «Elige la licencia que prefieras» y explica que la licencia está pendiente de revisión legal con todos los derechos reservados', 'Elige la licencia que prefieras' not in readme and 'Licencia (pendiente de revisión legal)' in readme and 'todos los derechos están reservados' in readme)
        prueba('el README dice «sin servidor propio» y no «sin servidor y»', 'sin servidor propio' in readme and 'sin servidor y' not in readme)
        prueba('el README no conserva los nombres antiguos de las etapas ni cifras de 14 misiones', 'Primaria, Subimos' not in readme and '14 misiones' not in readme and 'Pon a prueba tu criterio' in readme)
        prueba('el README explica la ficha y cómo poner el contacto', 'Para familias y docentes' in readme and 'CONTACTO_DE_LA_FICHA' in readme)

        print('\n5-03. METADATOS')
        cabeza = fuente[:fuente.index('</head>')]
        prueba('hay title y una descripción con 41 misiones, 1.º de ESO (11 a 13 años) y España', '<title>Byte IA' in cabeza and re.search(r'name="description" content="[^"]*41 misiones[^"]*11 a 13 años[^"]*España', cabeza) is not None)
        prueba('hay etiquetas Open Graph de tipo, idioma, sitio, título y descripción', all(f'property="og:{k}"' in cabeza for k in ('type', 'locale', 'site_name', 'title', 'description')))
        prueba('hay un único h1 y todas las imágenes, si las hay, tienen alt', fuente.count('<h1') == 1 and all('alt=' in t for t in re.findall(r'<img[^>]*>', fuente)))

        print('\n5-04. PÚBLICO ÚNICO')
        prueba('no queda «6.º de primaria a» ni «Herramientas para adolescentes» en la web, el README ni la documentación', all('6.º de primaria a' not in t and 'Herramientas para adolescentes' not in t for t in (fuente, readme, doc)))
        sueltos = [m for m in re.finditer(r'adolescent\w*', fuente) if 'niños y adolescentes' not in fuente[max(0, m.start() - 12):m.end()]]
        prueba('«adolescentes» solo aparece al describir a ANAR («niños y adolescentes»)', not sueltos, [fuente[m.start() - 30:m.end() + 10] for m in sueltos][:2])
        prueba('la documentación fija el público en 1.º de ESO (11 a 13 años), en España', '1.º de ESO (11 a 13 años)' in doc and 'en España' in doc)

        print('\n5-05. MERCADO DECLARADO')
        prueba('la web, el README y la ficha dicen que está pensada para España', 'pensada para España' in fuente and 'en España' in readme)
        print('\nLÍNEA DE ORIGEN Y LICENCIA EN EL PIE DE PÁGINA')
        pie = await pag.evaluate("() => { const o = document.getElementById('pie-origen'); const l = document.getElementById('pie-licencia'); const r = o.getBoundingClientRect(); return { texto: o.textContent.trim(), licenciaOculta: l.hidden, bandera: LICENCIA_PUBLICADA, ancho: r.width, ventana: innerWidth }; }")
        prueba('el pie dice «© 2026 Juanjo GG» y que es un proyecto educativo independiente', pie['texto'].startswith('© 2026 Juanjo GG') and 'proyecto educativo independiente' in pie['texto'], pie['texto'][:90])
        prueba('mientras LICENCIA_PUBLICADA sea false, el pie no menciona la licencia MIT ni CC BY-NC-SA', pie['bandera'] is False and pie['licenciaOculta'] is True)
        await pag.evaluate("() => actualizarPieOrigen(true)")
        visible = await pag.evaluate("() => { const l = document.getElementById('pie-licencia'); return !l.hidden && l.textContent.includes('MIT') && l.textContent.includes('CC BY-NC-SA 4.0'); }")
        prueba('con la licencia publicada, el pie añade «Código bajo licencia MIT y contenidos bajo CC BY-NC-SA 4.0»', visible)
        await pag.evaluate("() => actualizarPieOrigen(false)")
        print('\nLOS ENLACES DEL PIE NO LOS TAPA EL GLOBO NI EL ORBE DE BYTE')
        tapados = []; sin_globo = []
        for ancho, alto in ((390, 844), (360, 640), (320, 568), (412, 915), (667, 375)):
            ctx2, pag2, _ = await abrir(nav, estado(), ancho, alto)   # página recién abierta: el globo de Byte sigue a la vista
            for pantalla in ('irAPerfiles', 'irAlMapa'):
                await pag2.evaluate(f"() => {pantalla}()"); await pag2.wait_for_timeout(250)
                await pag2.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); await pag2.wait_for_timeout(150)
                if pantalla == 'irAPerfiles' and not await pag2.locator('#asistente-globo').is_visible(): sin_globo.append((ancho, alto))
                for accion in ('abrir-privacidad', 'abrir-familias'):
                    libre = await pag2.evaluate("(a) => { const b = document.querySelector('.pie-pagina [data-accion=' + JSON.stringify(a) + ']'); const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) return 'fuera de la pantalla'; const choca = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return false; const c = e.getBoundingClientRect(); return c.width > 0 && c.height > 0 && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }; return choca('asistente-globo') ? 'tapado por el globo de Byte' : (choca('asistente-orbe') ? 'tapado por el orbe de Byte' : 'libre'); }", accion)   # el globo deja pasar los toques, así que se mide si se solapa a la vista
                    if libre != 'libre': tapados.append((ancho, alto, pantalla, accion, libre))
            await ctx2.close()
        print('   (globo de Byte a la vista al hacer la comprobación en perfiles en todos los tamaños: ' + ('sí' if not sin_globo else 'NO en ' + str(sin_globo)) + ')')
        prueba('con la pantalla al final, «Privacidad» y «Para familias y docentes» se ven sin que el globo ni el orbe de Byte las tapen en 5 tamaños de móvil, en perfiles y en el mapa', not tapados, tapados[:3])
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
