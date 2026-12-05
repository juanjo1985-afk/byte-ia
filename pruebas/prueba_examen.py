# -*- coding: utf-8 -*-
"""Pruebas del examen en la web: examen.html (alumnado) y corregir.html (docente).

Se comprueba: que el alumnado no tiene las respuestas en su página; el guardado automático, el cronómetro y la entrega; la validación de los archivos de entrega
(archivos malos, HTML inyectado, duplicados, tamaño); la corrección automática del test; que las sugerencias para las respuestas escritas NUNCA cuentan en la nota
hasta que el docente las confirma; la persistencia, el resumen en CSV (sin fórmulas peligrosas), la impresión, y que ambas páginas se adaptan a cada pantalla,
tienen buen contraste en los dos temas y no piden nada a otras webs.
"""
import json

from comun import *

# Respuestas correctas del test y del verdadero o falso (las de un alumno que acierta todo)
CORRECTAS = {1: 'B', 2: 'D', 3: 'C', 4: 'A', 5: 'B', 6: 'C', 7: 'D', 8: 'A', 9: 'C', 10: 'D', 11: 'F', 12: 'V', 13: 'F', 14: 'V'}

# Respuestas escritas de un alumno que lo hace muy bien (las del modelo de corrección)
ESCRITAS_MODELO = {
    15: {'r': 'La IA solo tiene mis palabras y lo que no le digo lo adivina; si le doy pistas claras, el resultado se parece más a lo que quiero.'},
    16: {'r': 'Es el rastro que dejo en internet con lo que publico; puede copiarse y quedarse años, así que antes de publicar pienso si me daría igual que lo viera cualquiera.'},
    17: {'r': 'Manos y sombras; cada vez fallan menos, hay deepfakes casi perfectos, así que mirar los detalles no basta.'},
    18: {'a': 'Paro y se lo cuento a un adulto de confianza.', 'b': 'Las fotos y los audios de otras personas son sus datos, y un deepfake de alguien hace mucho daño y puede tener consecuencias legales.'},
    19: {'a': 'No dice para quién es y no indica el formato.', 'b': 'Eres un profesor de ciencias. Explícame el sistema solar para alumnos de 6.º de primaria en un esquema de cinco puntos, con frases cortas y sin palabras difíciles.'},
    20: {'a': 'Puede ser un deepfake: un audio falso creado con IA que parece real. Ana debería preguntar a un adulto, buscarlo en otro sitio y mirar su origen: quién lo publica y si fuentes fiables lo confirman.',
         'b': 'Primer error: pedir que la IA escriba el trabajo entero; debe usarla para aprender y tener ideas. Segundo error: copiarlo sin revisar; una IA puede equivocarse con mucha seguridad, así que debe contrastarlo en otra fuente.'}
}


# Construye el contenido de un archivo de entrega con las respuestas dadas (las que falten quedan en blanco)
def entrega_de(nombre, objetivas, escritas, curso='6.º A'):
    respuestas = {}
    for numero in range(1, 21):
        if numero <= 14:
            respuestas[str(numero)] = objetivas.get(numero, '')
        else:
            campos = ['r'] if numero <= 17 else ['a', 'b']
            respuestas[str(numero)] = {campo: escritas.get(numero, {}).get(campo, '') for campo in campos}
    return {'formato': 'byte-ia-examen', 'version': 1, 'alumno': {'nombre': nombre, 'curso': curso}, 'inicio': 1733300000000, 'fin': 1733302700000, 'segundos': 2700, 'respuestas': respuestas}


# Respuestas de test y verdadero/falso de un alumno que falla todo: la letra, V o F contraria a la correcta
def todo_mal():
    mal = {}
    for numero, letra in CORRECTAS.items():
        mal[numero] = ('V' if letra == 'F' else 'F') if numero >= 11 else ('A' if letra != 'A' else 'B')
    return mal


# Guarda una entrega en un archivo de la carpeta de salida y devuelve su ruta
def guardar_entrega(nombre_archivo, contenido):
    ruta = SALIDA / nombre_archivo
    ruta.write_text(json.dumps(contenido, ensure_ascii=False), encoding='utf-8')
    return str(ruta)


# Abre una página del proyecto con ese tamaño y tema; devuelve (contexto, página, errores de la página, peticiones que ha hecho la página)
async def abrir_pagina(nav, url, ancho=1000, alto=900, esquema='light'):
    contexto = await nav.new_context(viewport={'width': ancho, 'height': alto}, color_scheme=esquema, accept_downloads=True)
    await contexto.grant_permissions(['clipboard-read', 'clipboard-write'], origin=ORIGEN)
    pagina = await contexto.new_page()
    errores = []
    peticiones = []
    pagina.on('pageerror', lambda e: errores.append(str(e)))
    pagina.on('request', lambda r: peticiones.append(r.url))
    await pagina.goto(url)
    return contexto, pagina, errores, peticiones


# Empieza el examen con ese nombre desde la pantalla de inicio
async def empezar(pag, nombre='Lucía Pérez', curso='6.º A'):
    await pag.fill('#campo-nombre', nombre)
    await pag.fill('#campo-curso', curso)
    await pag.click('#formulario-inicio button[type=submit]')
    await pag.wait_for_selector('#formulario-examen fieldset')


# Rellena el examen con las respuestas dadas (test y verdadero/falso con su letra; escritas con sus campos)
async def rellenar(pag, objetivas, escritas):
    for numero, valor in objetivas.items():
        await pag.check(f'input[name="pregunta-{numero}"][value="{valor}"]')
    for numero, campos in escritas.items():
        for campo, texto in campos.items():
            await pag.fill(f'#pregunta-{numero}-{campo}', texto)


# Entrega el examen confirmando el diálogo y espera a la pantalla final
async def entregar(pag):
    await pag.click('#boton-entregar')
    await pag.click('#boton-confirmar-entrega')
    await pag.wait_for_selector('#pantalla-final:not([hidden])')


# Descarga el archivo de entrega y devuelve (nombre sugerido, contenido ya leído como JSON, ruta)
async def descargar_entrega(pag, nombre_local):
    async with pag.expect_download() as descarga_esperada:
        await pag.click('#boton-descargar')
    descarga = await descarga_esperada.value
    ruta = str(SALIDA / nombre_local)
    await descarga.save_as(ruta)
    return descarga.suggested_filename, json.loads(open(ruta, encoding='utf-8').read()), ruta


# Carga archivos en la página del docente y espera a que acabe la carga
async def cargar_en_docente(pag, archivos):
    await pag.set_input_files('#campo-archivos', archivos)
    await pag.wait_for_function("document.querySelector('#mensajes-carga').textContent.includes('con problemas')")


# Resumen de puntos del alumno que se llama así, calculado por el propio programa de la página del docente
async def resumen_de(pag, nombre):
    return await pag.evaluate("(n) => { const a = estado.alumnos.find(x => x.entrega.nombre === n); const r = calcularResumen(a); return { objetiva: r.objetiva, escritas: r.escritas, nota: r.nota, sug: r.notaConSugerencias, total: r.criteriosTotal, conf: r.criteriosConfirmados, completo: r.completo }; }", nombre)


# Ejecuta todas las comprobaciones del examen.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. LA PÁGINA DEL ALUMNADO NO TIENE LAS RESPUESTAS')
        contexto, pag, errores, peticiones = await abrir_pagina(nav, URL_EXAMEN)
        codigo = await pag.content()
        prueba('no existen las claves en la página (typeof CLAVES_DEL_EXAMEN)', await pag.evaluate("typeof CLAVES_DEL_EXAMEN") == 'undefined' and await pag.evaluate("typeof sugerirNivel") == 'undefined')
        prueba('en el código de la página no aparece ninguna respuesta, explicación, modelo ni criterio', not any(x in codigo for x in ['CLAVES_DEL_EXAMEN', 'correcta:', 'explicacion', 'modelo:', 'grupos:', 'niveles:']))
        prueba('el examen tiene 20 preguntas que suman 10 puntos', await pag.evaluate("PREGUNTAS_DEL_EXAMEN.length") == 20 and await pag.evaluate("PREGUNTAS_DEL_EXAMEN.reduce((s, p) => s + p.puntos, 0)") == 10)

        print('\n2. EMPEZAR Y RESPONDER')
        await pag.click('#formulario-inicio button[type=submit]')
        prueba('sin nombre no empieza y avisa', await pag.is_visible('#error-inicio') and await pag.is_visible('#pantalla-inicio') and not await pag.is_visible('#pantalla-examen'))
        await empezar(pag)
        prueba('con nombre empieza: 20 preguntas con 40 opciones de test y 8 de verdadero o falso', await pag.locator('fieldset.pregunta').count() == 20 and await pag.locator('input[type=radio]').count() == 48)
        prueba('hay 9 cajas de texto para las preguntas escritas (3 de una caja y 3 de dos)', await pag.locator('#formulario-examen textarea').count() == 9)
        prueba('al principio, 0 contestadas y el cronómetro marca 45:00', await pag.inner_text('#progreso') == 'Contestadas: 0 de 20' and await pag.inner_text('#cronometro') in ('45:00', '44:59'))
        await pag.check('input[name="pregunta-1"][value="A"]'); await pag.check('input[name="pregunta-1"][value="B"]')
        prueba('en el test solo puede haber una opción marcada por pregunta', await pag.locator('input[name="pregunta-1"]:checked').count() == 1 and await pag.input_value('input[name="pregunta-1"]:checked') == 'B')
        await pag.fill('#pregunta-18-a', 'solo la parte (a)')
        prueba('el progreso cuenta una escrita como contestada con que tenga algún texto', await pag.inner_text('#progreso') == 'Contestadas: 2 de 20')

        print('\n2b. EL EXAMEN ESTÁ AGRUPADO POR BLOQUES DE AVANCE')
        titulos = await pag.evaluate("[...document.querySelectorAll('#formulario-examen > h2')].map(h => h.textContent)")
        notas = await pag.evaluate("[...document.querySelectorAll('#formulario-examen > h2 + p')].map(p => p.textContent)")
        prueba('hay 4 bloques, los mismos que las etapas de la web, en orden', titulos == ['Bloque 1: Primaria', 'Bloque 2: Subimos de nivel', 'Bloque 3: Modo experto', 'Bloque 4: Laboratorio'], titulos)
        prueba('cada bloque dice qué misiones evalúa, cuántas preguntas tiene y cuánto vale (6·2,5 / 7·4 / 5·2 / 2·1,5)', notas == ['Misiones 1 a 4 · 6 preguntas · 2,5 puntos', 'Misiones 5 a 8 · 7 preguntas · 4 puntos', 'Misiones 9 a 12 · 5 preguntas · 2 puntos', 'Misiones 13 y 14 · 2 preguntas · 1,5 puntos'], notas)
        leyendas = await pag.evaluate("[...document.querySelectorAll('#formulario-examen legend')].map(l => l.textContent)")
        import re as _re
        numeros = [int(_re.match(r'(\d+)\.', l).group(1)) for l in leyendas]
        formatos = [_re.match(r'\d+\. (Test|Verdadero o falso|Respuesta corta|Caso práctico) \(', l).group(1) for l in leyendas]
        prueba('las preguntas se ven numeradas del 1 al 20 siguiendo los bloques', numeros == list(range(1, 21)), numeros)
        prueba('cada pregunta dice su formato: 10 test, 4 verdadero o falso, 4 respuestas cortas y 2 casos prácticos', [formatos.count(x) for x in ('Test', 'Verdadero o falso', 'Respuesta corta', 'Caso práctico')] == [10, 4, 4, 2], formatos)
        reparto = await pag.evaluate("BLOQUES_DEL_EXAMEN.map(b => preguntasDelBloque(b.id).map(p => p.numero))")
        prueba('cada bloque contiene las preguntas de sus misiones (identificadores 1,5,9,11,13,15 / 2,3,6,7,16,18,19 / 4,8,10,12,14 / 17,20)', reparto == [[1, 5, 9, 11, 13, 15], [2, 3, 6, 7, 16, 18, 19], [4, 8, 10, 12, 14], [17, 20]], reparto)
        prueba('los puntos de los 4 bloques suman 10', await pag.evaluate("BLOQUES_DEL_EXAMEN.reduce((s, b) => s + puntosDeBloque(b.id), 0)") == 10)
        prueba('los identificadores internos no cambian (así los archivos de entrega ya descargados siguen valiendo): la primera pregunta del bloque 1 sigue siendo la 1 y la última, la 15', await pag.locator('#formulario-examen input[name="pregunta-1"]').count() == 4 and await pag.locator('#pregunta-15-r').count() == 1)
        texto_examen = await pag.inner_text('#formulario-examen')
        prueba('cada tipo de pregunta explica qué hay que hacer', all(x in texto_examen for x in ['Elige la única respuesta correcta.', 'Marca si la afirmación es verdadera o falsa.', 'Responde con frases completas.']))

        print('\n3. CRONÓMETRO')
        await pag.evaluate("estado.inicio = Date.now() - 41 * 60 * 1000; actualizarCronometro()")
        prueba('a falta de 5 minutos avisa («Quedan 5 minutos.»)', await pag.is_visible('#aviso-tiempo') and 'Quedan 5 minutos' in await pag.inner_text('#aviso-tiempo') and (await pag.inner_text('#cronometro')).startswith(('4:', '3:')))
        await pag.evaluate("estado.inicio = Date.now() - 46 * 60 * 1000; actualizarCronometro()")
        prueba('al acabar el tiempo marca 0:00, avisa y NO bloquea el examen', await pag.inner_text('#cronometro') == '0:00' and 'acabado el tiempo' in await pag.inner_text('#aviso-tiempo') and await pag.locator('input[name="pregunta-2"]').first.is_enabled())
        prueba('el cronómetro no se anuncia cada segundo a los lectores de pantalla (aria-live off)', await pag.get_attribute('#cronometro', 'aria-live') == 'off' and await pag.get_attribute('#cronometro', 'role') == 'timer')

        print('\n4. GUARDADO AUTOMÁTICO Y CONTINUAR')
        # Se adelanta la hora de inicio y se responde una pregunta más SIN llamar a guardarBorrador: tiene que guardarse solo
        await pag.evaluate("estado.inicio = Date.now() - 10 * 60 * 1000")
        await pag.check('input[name="pregunta-2"][value="D"]')
        inicio_guardado = await pag.evaluate("estado.inicio")
        await pag.wait_for_timeout(900)
        guardado = await pag.evaluate("localStorage.getItem('byte-ia-examen-borrador')")
        borrador = json.loads(guardado) if guardado else None
        prueba('al responder se guarda solo en el navegador (sin pulsar nada), con la hora de inicio y las respuestas', (borrador or {}).get('respuestas', {}).get('1') == 'B' and (borrador or {}).get('respuestas', {}).get('2') == 'D' and (borrador or {}).get('respuestas', {}).get('18', {}).get('a') == 'solo la parte (a)' and (borrador or {}).get('inicio') == inicio_guardado, borrador)
        await pag.reload()
        prueba('al recargar, ofrece continuar el examen empezado con el nombre', await pag.is_visible('#aviso-borrador') and 'Lucía Pérez' in await pag.inner_text('#texto-borrador'))
        await pag.click('#boton-continuar'); await pag.wait_for_selector('#formulario-examen fieldset')
        prueba('al continuar recupera las respuestas (test, V/F y escritas)', await pag.input_value('input[name="pregunta-1"]:checked') == 'B' and await pag.input_value('input[name="pregunta-2"]:checked') == 'D' and await pag.input_value('#pregunta-18-a') == 'solo la parte (a)')
        prueba('el cronómetro sigue desde la hora de inicio original (no vuelve a 45:00)', await pag.evaluate("estado.inicio") == inicio_guardado and (await pag.inner_text('#cronometro')).startswith(('35:', '34:')))
        await pag.reload(); await pag.click('#boton-descartar')
        await pag.reload()
        prueba('descartar el borrador lo borra del navegador', not await pag.is_visible('#aviso-borrador') and await pag.evaluate("localStorage.getItem('byte-ia-examen-borrador')") is None)
        await pag.fill('#campo-nombre', 'Sin cronómetro'); await pag.uncheck('#casilla-cronometro'); await pag.click('#formulario-inicio button[type=submit]'); await pag.wait_for_selector('#formulario-examen fieldset')
        prueba('se puede ocultar el cronómetro', not await pag.is_visible('#zona-cronometro'))
        await pag.evaluate("borrarAlmacenado(CLAVE_BORRADOR)")
        await contexto.close()

        print('\n5. ENTREGA Y ARCHIVO')
        contexto, pag, errores, peticiones = await abrir_pagina(nav, URL_EXAMEN)
        await empezar(pag, 'Lucía Pérez-Gómez')
        await rellenar(pag, {1: 'B', 2: 'D', 11: 'F'}, {15: ESCRITAS_MODELO[15]})
        await pag.click('#boton-entregar')
        texto = await pag.inner_text('#texto-dialogo-entrega')
        prueba('al entregar con preguntas sin contestar, lo avisa y dice cuáles faltan (con los números que se ven en pantalla, siguiendo los bloques)', 'Te quedan 16 preguntas sin contestar' in texto and '2, 3, 5, 8' in texto, texto)
        await pag.click('#boton-seguir')
        prueba('«Seguir revisando» vuelve al examen sin entregar', not await pag.is_visible('#pantalla-final'))
        await pag.click('#boton-entregar'); await pag.click('#boton-confirmar-entrega'); await pag.wait_for_selector('#pantalla-final:not([hidden])')
        prueba('la pantalla final resume lo entregado', 'has contestado 4 de 20 preguntas' in await pag.inner_text('#resumen-final'), await pag.inner_text('#resumen-final'))
        nombre_archivo, entrega, ruta = await descargar_entrega(pag, 'entrega_prueba.json')
        prueba('el archivo se llama examen-ia-<nombre sin tildes>.json', nombre_archivo == 'examen-ia-lucia-perez-gomez.json', nombre_archivo)
        prueba('el archivo tiene formato, versión, nombre, curso y las 20 respuestas', entrega['formato'] == 'byte-ia-examen' and entrega['version'] == 1 and entrega['alumno'] == {'nombre': 'Lucía Pérez-Gómez', 'curso': '6.º A'} and len(entrega['respuestas']) == 20)
        prueba('las respuestas del archivo son las que se marcaron', entrega['respuestas']['1'] == 'B' and entrega['respuestas']['11'] == 'F' and entrega['respuestas']['15']['r'] == ESCRITAS_MODELO[15]['r'] and entrega['respuestas']['3'] == '')
        prueba('el archivo no contiene ninguna nota ni respuesta correcta (solo lo que respondió)', 'correcta' not in json.dumps(entrega) and 'nota' not in json.dumps(entrega))
        await pag.click('#boton-copiar'); await pag.wait_for_timeout(200)
        prueba('«Copiar el contenido» deja en el portapapeles el mismo JSON del archivo', json.loads(await pag.evaluate("navigator.clipboard.readText()")) == entrega and 'Copiado' in await pag.inner_text('#estado-copia'))
        await pag.reload()
        prueba('al recargar tras entregar, vuelve a la pantalla final (no se puede rehacer) y ya no hay borrador', await pag.is_visible('#pantalla-final') and await pag.evaluate("localStorage.getItem('byte-ia-examen-borrador')") is None)
        prueba('el mismo día de la entrega no se puede empezar otro examen: el botón está desactivado y un aviso lo explica', await pag.is_disabled('#boton-otro') and 'un examen al día' in await pag.inner_text('#nota-otro-examen'))
        await pag.evaluate("() => { const e = JSON.parse(localStorage.getItem('byte-ia-examen-entrega')); e.fin = Date.now() + 36 * 3600 * 1000; localStorage.setItem('byte-ia-examen-entrega', JSON.stringify(e)); }")
        await pag.reload()
        prueba('si el reloj del dispositivo se atrasa (la entrega parece de «mañana»), tampoco se puede empezar otro', await pag.is_disabled('#boton-otro') and await pag.is_visible('#nota-otro-examen'))
        await pag.evaluate("() => { const e = JSON.parse(localStorage.getItem('byte-ia-examen-entrega')); e.fin = Date.now() - 36 * 3600 * 1000; localStorage.setItem('byte-ia-examen-entrega', JSON.stringify(e)); }")
        await pag.reload()
        prueba('al día siguiente el botón se activa y el aviso desaparece', await pag.is_enabled('#boton-otro') and not await pag.is_visible('#nota-otro-examen'))
        await pag.click('#boton-otro')
        prueba('«Empezar otro examen» pide confirmación', await pag.is_visible('#dialogo-reiniciar'))
        await pag.click('#boton-si-reiniciar')
        prueba('tras confirmar, vuelve al inicio y borra la entrega guardada', await pag.is_visible('#pantalla-inicio') and await pag.evaluate("localStorage.getItem('byte-ia-examen-entrega')") is None)
        prueba('el alumnado no ha hecho peticiones a otras webs', all(u.startswith(ORIGEN) or u.startswith('data:') for u in peticiones), [u for u in peticiones if not (u.startswith(ORIGEN) or u.startswith('data:'))])
        prueba('sin errores en la página del alumnado', not errores, errores)
        await contexto.close()

        print('\n6. PREPARAR LAS ENTREGAS DE PRUEBA')
        modelo = guardar_entrega('entrega_modelo.json', entrega_de('Ana Modelo', CORRECTAS, ESCRITAS_MODELO))
        mala = guardar_entrega('entrega_mala.json', entrega_de('Bea Mala', todo_mal(), {15: {'r': 'no lo sé'}, 19: {'a': 'asdf', 'b': 'qwerty'}}))
        parcial_escritas = {17: {'r': 'las manos'}, 18: {'a': 'paro'}, 19: {'a': 'es muy general'}, 20: {'a': 'preguntaría a su profe y lo buscaría en otro sitio'}}
        parcial = guardar_entrega('entrega_parcial.json', entrega_de('Carlos Parcial', {1: 'B', 2: 'D', 3: 'C', 11: 'F', 12: 'F'}, parcial_escritas))
        print('   tres entregas creadas: modelo, mala y parcial')

        print('\n7. LA PÁGINA DEL DOCENTE: CARGAR Y CORREGIR EL TEST')
        contexto, pag, errores, peticiones = await abrir_pagina(nav, URL_CORRECCION)
        prueba('la página del docente SÍ tiene las claves', await pag.evaluate("typeof CLAVES_DEL_EXAMEN") == 'object' and await pag.evaluate("Object.keys(CLAVES_DEL_EXAMEN).length") == 20)
        prueba('antes de cargar nada, la tabla está vacía y los botones de resumen y borrado desactivados', not await pag.is_visible('#tabla-alumnos') and await pag.is_disabled('#boton-csv') and await pag.is_disabled('#boton-borrar-todo'))
        await cargar_en_docente(pag, [modelo, mala, parcial])
        filas = await pag.locator('#cuerpo-alumnos tr').count()
        nombres = await pag.evaluate("[...document.querySelectorAll('#cuerpo-alumnos tr td:first-child')].map(td => td.textContent)")
        prueba('se cargan 3 entregas a la vez y la lista queda ordenada por nombre', filas == 3 and nombres == ['Ana Modelo', 'Bea Mala', 'Carlos Parcial'], nombres)
        modelo_r = await resumen_de(pag, 'Ana Modelo'); mala_r = await resumen_de(pag, 'Bea Mala'); parcial_r = await resumen_de(pag, 'Carlos Parcial')
        prueba('el test y el verdadero o falso se corrigen solos: modelo 6 de 6, mala 0 y parcial 2,25 (3 tests + 1 V/F acertado + 1 V/F fallado)', modelo_r['objetiva'] == 6 and mala_r['objetiva'] == 0 and parcial_r['objetiva'] == 1.75, (modelo_r, mala_r, parcial_r))

        print('\n8. LAS SUGERENCIAS NUNCA CUENTAN SOLAS')
        prueba('antes de confirmar nada, la nota del alumno modelo es solo la del test (6) aunque las sugerencias sumarían 10', modelo_r['nota'] == 6 and modelo_r['sug'] == 10 and modelo_r['conf'] == 0 and not modelo_r['completo'], modelo_r)
        prueba('hay 14 criterios en total', modelo_r['total'] == 14)
        prueba('el alumno que contesta mal: sugerencias en 0', mala_r['sug'] == 0 and mala_r['nota'] == 0)
        prueba('en la lista, el estado dice «Provisional» y cuántos criterios faltan', 'Provisional: faltan 14 criterios' in await pag.inner_text('#cuerpo-alumnos tr:first-child'))
        await pag.click('#cuerpo-alumnos tr:first-child button'); await pag.wait_for_selector('#barra-resumen')
        barra = await pag.inner_text('#barra-resumen')
        prueba('la barra de puntos lo dice claro: nota con lo confirmado y lo que sumarían las sugerencias', 'Nota con lo confirmado: 6 de 10' in barra and 'Si confirmaras todas las sugerencias: 10' in barra, barra)
        prueba('ningún nivel está marcado hasta que el docente lo elige', await pag.locator('#pantalla-correccion input[type=radio]:checked').count() == 0)
        prueba('cada criterio explica que es una sugerencia y que hay que revisarla', 'Sin confirmar. Sugerencia automática' in await pag.inner_text('#estado-criterio-15-c1'))
        await pag.click('#sugerencia-criterio-15-c1')
        prueba('«Usar la sugerencia» confirma ese criterio (0,25) y la nota pasa a 6,25', 'Confirmado: 0,25' in await pag.inner_text('#estado-criterio-15-c1') and 'Nota con lo confirmado: 6,25 de 10' in await pag.inner_text('#barra-resumen'))
        await pag.locator('#pantalla-correccion input[name="criterio-15-c2"][value="0"]').check()
        prueba('el docente puede contradecir la sugerencia: elegir 0 en el otro criterio deja 6,25', 'Confirmado: 0 puntos' in await pag.inner_text('#estado-criterio-15-c2') and 'Nota con lo confirmado: 6,25 de 10' in await pag.inner_text('#barra-resumen'))
        await pag.locator('#pantalla-correccion input[name="criterio-15-c2"][value="0.25"]').check()
        botones = pag.get_by_role('button', name='Confirmar las sugerencias que falten en esta pregunta')
        for i in range(await botones.count()):
            await botones.nth(i).click()
        barra = await pag.inner_text('#barra-resumen')
        prueba('confirmando las sugerencias de las 6 preguntas, el alumno modelo llega a 10 de 10 y la corrección queda completa', 'Nota con lo confirmado: 10 de 10' in barra and 'Si confirmaras' not in barra and '14 de 14 criterios' in barra, barra)
        prueba('la tabla de corrección automática marca aciertos y fallos', await pag.locator('#pantalla-correccion td.acierto').count() == 14 and await pag.locator('#pantalla-correccion td.fallo').count() == 0)
        bloques = await pag.evaluate("(() => { const a = estado.alumnos.find(x => x.entrega.nombre === 'Ana Modelo'); return calcularResumen(a).bloques; })()")
        prueba('el reparto por bloques del alumno modelo es 2,5 · 4 · 2 · 1,5 (suman 10)', bloques == {'1': 2.5, '2': 4, '3': 2, '4': 1.5}, bloques)
        primera_fila = await pag.evaluate("[...document.querySelectorAll('#pantalla-correccion table tr')][1].innerText.replace(/\\s+/g, ' ')")
        numeros_tabla = await pag.evaluate("[...document.querySelectorAll('#pantalla-correccion table tr')].slice(1).map(f => Number(f.cells[0].textContent))")
        prueba('la tabla de test y verdadero/falso va en el orden de los bloques, con el número que ve el alumno y una columna «Bloque»', primera_fila.startswith('1 1 ') and numeros_tabla == sorted(numeros_tabla) and 'Bloque' in await pag.inner_text('#pantalla-correccion table th:nth-child(2)'), (primera_fila, numeros_tabla))
        encabezados = await pag.evaluate("[...document.querySelectorAll('#pantalla-correccion h3')].map(h => h.textContent).filter(x => x.startsWith('Pregunta'))")
        prueba('las preguntas escritas llevan el número visible y su bloque, en orden (6 y 11 en los bloques 1 y 2; 12 y 13 en el 2; 19 y 20 en el 4)', [e.split(' (')[0] for e in encabezados] == ['Pregunta 6 · Bloque 1', 'Pregunta 11 · Bloque 2', 'Pregunta 12 · Bloque 2', 'Pregunta 13 · Bloque 2', 'Pregunta 19 · Bloque 4', 'Pregunta 20 · Bloque 4'], encabezados)
        informe = await pag.evaluate("document.querySelector('#zona-informe').textContent")
        prueba('el informe para imprimir trae la columna del bloque', 'Bloque' in informe and 'Pregunta' in informe)

        print('\n9. QUÉ SUGIERE LA PÁGINA (AYUDA, NO VEREDICTO)')
        casos = [(15, 'c1', 'La IA no lee la mente, solo tiene lo que le escribes', 0.25), (15, 'c1', 'Me gustan los perros y el fútbol', 0), (15, 'c1', '', 0),
                 (16, 'c1', 'Es el rastro que dejo en internet', 0.25), (16, 'c1', 'Es una huella del pie en la arena', 0),
                 (17, 'c1', 'las manos y los dedos', 0.1), (17, 'c1', 'manos y sombras', 0.2), (17, 'c1', 'no sé', 0),
                 (18, 'a', 'paro', 0.1), (18, 'a', 'paro y se lo cuento a mi madre', 0.25),
                 (19, 'a', 'No dice para quién es y no dice el formato', 0.4), (19, 'a', 'es muy general', 0.2),
                 (19, 'b', 'Eres profesor. Explica el sistema solar para niños de primaria en un esquema.', 0.6), (19, 'b', 'Háblame del sistema solar', 0),
                 (20, 'a2', 'preguntaría a su profe y lo buscaría en otro sitio', 0.3), (20, 'b2', 'Tiene que revisarlo antes', 0.25)]
        fallos = []
        for numero, criterio, texto, esperado in casos:
            obtenido = await pag.evaluate("([n, c, t]) => { const k = CLAVES_DEL_EXAMEN[n].criterios.find(x => x.id === c); return sugerirNivel(k, t); }", [numero, criterio, texto])
            if obtenido != esperado: fallos.append((numero, criterio, texto, esperado, obtenido))
        prueba(f'la sugerencia da lo esperado en {len(casos)} respuestas de ejemplo (completas, parciales, vacías e irrelevantes)', not fallos, fallos)
        falso_positivo = await pag.evaluate("() => sugerirNivel(CLAVES_DEL_EXAMEN[15].criterios[0], 'La IA sí lee la mente porque adivina todo')")
        prueba('LIMITACIÓN CONOCIDA: una respuesta equivocada con una palabra clave («adivina») recibe sugerencia; por eso nada cuenta sin confirmar', falso_positivo == 0.25)
        await pag.click('text=Volver a la lista')
        parcial_r = await resumen_de(pag, 'Carlos Parcial')
        prueba('el alumno parcial: sugerencias 0,1 (manos) + 0,1 (paro) + 0,2 (muy general) + 0,3 (profe y otro sitio) y su nota confirmada sigue siendo solo la del test', parcial_r['sug'] == 1.75 + 0.1 + 0.1 + 0.2 + 0.3 and parcial_r['nota'] == 1.75 and parcial_r['conf'] == 0, parcial_r)

        print('\n10. PERSISTENCIA, RESUMEN EN CSV Y BORRADO')
        await pag.reload()
        prueba('al recargar, siguen las 3 entregas y las confirmaciones del alumno modelo', await pag.locator('#cuerpo-alumnos tr').count() == 3 and 'Completa' in await pag.inner_text('#cuerpo-alumnos tr:first-child'))
        async with pag.expect_download() as descarga_esperada:
            await pag.click('#boton-csv')
        descarga = await descarga_esperada.value
        ruta_csv = str(SALIDA / 'resumen_prueba.csv'); await descarga.save_as(ruta_csv)
        csv = open(ruta_csv, encoding='utf-8-sig', newline='').read().split('\r\n')
        prueba('el CSV usa «;», tiene cabecera y una fila por alumno con la nota en formato español', csv[0].startswith('"Nombre";"Curso"') and len(csv) == 4 and '"10"' in csv[1] and '"Completa"' in csv[1], csv)
        prueba('el CSV trae una columna por bloque, con lo que vale cada uno, y el alumno modelo lo saca todo (2,5 · 4 · 2 · 1,5)', all(x in csv[0] for x in ['Bloque 1: Primaria (de 2,5)', 'Bloque 2: Subimos de nivel (de 4)', 'Bloque 3: Modo experto (de 2)', 'Bloque 4: Laboratorio (de 1,5)']) and '"2,5";"4";"2";"1,5";"10"' in csv[1], csv[:2])
        prueba('el CSV se guarda con BOM para que Excel lea bien las tildes', open(ruta_csv, 'rb').read().startswith(b'\xef\xbb\xbf'))
        await pag.click('#boton-borrar-todo')
        prueba('«Borrar todo» pide confirmación', await pag.is_visible('#dialogo-borrar'))
        await pag.click('#boton-si-borrar')
        prueba('tras confirmar no queda nada: tabla vacía y almacenamiento borrado', await pag.locator('#cuerpo-alumnos tr').count() == 0 and await pag.evaluate("localStorage.getItem('byte-ia-correccion')") is None)

        print('\n11. ARCHIVOS MALOS, INYECCIÓN Y FÓRMULAS')
        mal_formato = guardar_entrega('mal_formato.json', {'hola': 'mundo'})
        sin_nombre = guardar_entrega('sin_nombre.json', entrega_de('   ', {}, {}))
        no_json = SALIDA / 'no_es_json.json'; no_json.write_text('esto no es json {', encoding='utf-8')
        grande = SALIDA / 'grande.json'; grande.write_bytes(b'x' * (1024 * 1024 + 10))
        await pag.set_input_files('#campo-archivos', [mal_formato, sin_nombre, str(no_json), str(grande), modelo, modelo])
        await pag.wait_for_function("document.querySelector('#mensajes-carga').textContent.includes('con problemas')")
        mensajes = await pag.inner_text('#mensajes-carga')
        prueba('un archivo con otro formato, otro sin nombre, otro que no es JSON, otro enorme y un duplicado: todos se rechazan con su motivo y solo se carga la entrega buena',
               'No es un archivo de entrega' in mensajes and 'Falta el nombre' in mensajes and 'no es un archivo JSON válido' in mensajes and 'pesa demasiado' in mensajes and 'ya estaba cargada' in mensajes
               and '1 entrega cargada, 5 con problemas' in mensajes and await pag.locator('#cuerpo-alumnos tr').count() == 1, mensajes)
        peligrosa = guardar_entrega('peligrosa.json', entrega_de('<img src=x onerror="window.__hack=1">=HYPERLINK("http://x";"x")', {1: 'B'}, {15: {'r': '<script>window.__hack=2</script><img src=x onerror="window.__hack=3">'}}))
        await pag.set_input_files('#campo-archivos', peligrosa); await pag.wait_for_function("document.querySelector('#mensajes-carga').textContent.includes('Peligrosa') || document.querySelector('#mensajes-carga').textContent.includes('cargada la entrega')")
        await pag.wait_for_timeout(200)
        await pag.locator('#cuerpo-alumnos tr', has_text='HYPERLINK').locator('button').click(); await pag.wait_for_selector('#barra-resumen')
        prueba('un nombre y unas respuestas con HTML y scripts se muestran como texto y no se ejecutan', await pag.evaluate("window.__hack") is None and await pag.locator('#pantalla-correccion img, #pantalla-correccion script, #cuerpo-alumnos img').count() == 0 and '<script>' in await pag.inner_text('#pantalla-correccion .respuesta-alumno'))
        await pag.click('text=Volver a la lista')
        async with pag.expect_download() as descarga_esperada:
            await pag.click('#boton-csv')
        descarga = await descarga_esperada.value; ruta_csv = str(SALIDA / 'resumen_peligroso.csv'); await descarga.save_as(ruta_csv)
        contenido = open(ruta_csv, encoding='utf-8-sig').read()
        prueba('en el CSV, un nombre que empieza por «<» o contiene «=HYPERLINK» queda entre comillas y sin poder ejecutarse como fórmula', '=HYPERLINK' in contenido and '"=HYPERLINK' not in contenido, contenido[:300])
        formula = guardar_entrega('formula.json', entrega_de('=SUMA(1;2)', {}, {}))
        await pag.set_input_files('#campo-archivos', formula); await pag.wait_for_timeout(500)
        async with pag.expect_download() as descarga_esperada:
            await pag.click('#boton-csv')
        descarga = await descarga_esperada.value; ruta_csv = str(SALIDA / 'resumen_formula.csv'); await descarga.save_as(ruta_csv)
        prueba('un nombre que EMPIEZA por «=» lleva un apóstrofo delante en el CSV (las hojas de cálculo no lo ejecutan)', '"\'=SUMA(1;2)"' in open(ruta_csv, encoding='utf-8-sig').read())
        pegado = entrega_de('Pegada Pérez', {1: 'B'}, {})
        await pag.click('#pantalla-lista summary')   # la caja para pegar está en un desplegable: hay que abrirlo
        await pag.fill('#campo-pegado', json.dumps(pegado)); await pag.click('#boton-cargar-pegado'); await pag.wait_for_timeout(200)
        prueba('también se puede pegar el contenido de una entrega', 'Pegada Pérez' in await pag.inner_text('#cuerpo-alumnos'))
        await pag.fill('#campo-pegado', 'no es json'); await pag.click('#boton-cargar-pegado')
        prueba('un texto pegado que no es JSON se rechaza con un aviso', 'no es un archivo JSON válido' in await pag.inner_text('#mensajes-carga'))

        print('\n12. NAVEGACIÓN E IMPRESIÓN')
        await pag.locator('#cuerpo-alumnos tr', has_text='Pegada').locator('button').click(); await pag.wait_for_selector('#barra-resumen')
        titulo_antes = await pag.inner_text('#titulo-correccion')
        await pag.click('text=Alumno anterior'); await pag.wait_for_timeout(100)
        titulo_anterior = await pag.inner_text('#titulo-correccion')
        await pag.click('text=Alumno siguiente'); await pag.wait_for_timeout(100)
        prueba('«Alumno anterior» cambia al alumno anterior y «Alumno siguiente» vuelve al original', titulo_anterior != titulo_antes and await pag.inner_text('#titulo-correccion') == titulo_antes, (titulo_antes, titulo_anterior))
        await pag.fill('#campo-comentario', 'Buen trabajo en la parte A.')
        prueba('el informe para imprimir incluye al alumno, los puntos y el comentario', 'Informe de corrección' in await pag.inner_text('#zona-informe') or 'Informe de corrección' in await pag.evaluate("document.querySelector('#zona-informe').textContent"))
        await pag.emulate_media(media='print')
        visibles = await pag.evaluate("() => ({ informe: getComputedStyle(document.querySelector('.solo-impresion')).display, criterio: getComputedStyle(document.querySelector('.criterio')).display, boton: getComputedStyle(document.querySelector('#pantalla-correccion button')).display })")
        prueba('al imprimir solo se ve el informe (no los criterios ni los botones)', visibles['informe'] != 'none' and visibles['criterio'] == 'none' and visibles['boton'] == 'none', visibles)
        await pag.emulate_media(media='screen')
        prueba('la página del docente no ha hecho peticiones a otras webs ni ha dado errores', all(u.startswith(ORIGEN) or u.startswith('data:') for u in peticiones) and not errores, (errores, [u for u in peticiones if not (u.startswith(ORIGEN) or u.startswith('data:'))]))
        await contexto.close()

        print('\n13. SE ADAPTA A CADA PANTALLA (las dos páginas)')
        medir = """() => { const e = document.documentElement; const pequenos = [...document.querySelectorAll('button, select, input[type=text], label.opcion, label.nivel')].filter(c => c.offsetParent !== null && c.getBoundingClientRect().height < 43.5).map(c => (c.className || c.tagName) + ':' + Math.round(c.getBoundingClientRect().height)); return { desborde: e.scrollWidth - e.clientWidth, pequenos: pequenos.slice(0, 4) }; }"""
        for ancho, alto, zoom in [(320, 568, None), (390, 844, None), (390, 844, '200%'), (768, 1024, None), (1280, 800, None)]:
            etiqueta = f'{ancho}×{alto}' + (f' con letra al {zoom}' if zoom else '')
            ctx_a, pag_a, _, _ = await abrir_pagina(nav, URL_EXAMEN, ancho, alto)
            if zoom: await pag_a.evaluate(f"document.documentElement.style.fontSize = '{zoom}'")
            r_inicio = await pag_a.evaluate(medir)
            await empezar(pag_a); await rellenar(pag_a, {1: 'B'}, ESCRITAS_MODELO)
            r_examen = await pag_a.evaluate(medir)
            await entregar(pag_a); r_final = await pag_a.evaluate(medir)
            prueba(f'{etiqueta}, alumnado: inicio, examen y final sin desbordes y con controles de 44 px', all(r['desborde'] <= 0 and not r['pequenos'] for r in (r_inicio, r_examen, r_final)), (r_inicio, r_examen, r_final))
            await ctx_a.close()
            ctx_d, pag_d, _, _ = await abrir_pagina(nav, URL_CORRECCION, ancho, alto)
            if zoom: await pag_d.evaluate(f"document.documentElement.style.fontSize = '{zoom}'")
            await cargar_en_docente(pag_d, [modelo, parcial])
            r_lista = await pag_d.evaluate(medir)
            await pag_d.locator('#cuerpo-alumnos button').first.click(); await pag_d.wait_for_selector('#barra-resumen')
            r_correccion = await pag_d.evaluate(medir)
            prueba(f'{etiqueta}, docente: lista y corrección sin desbordes y con controles de 44 px', all(r['desborde'] <= 0 and not r['pequenos'] for r in (r_lista, r_correccion)), (r_lista, r_correccion))
            await ctx_d.close()

        print('\n14. CONTRASTE EN LOS DOS TEMAS (las dos páginas)')
        malos = {}
        for esquema in ('light', 'dark'):
            ctx_a, pag_a, _, _ = await abrir_pagina(nav, URL_EXAMEN, 390, 844, esquema)
            # Mide el contraste de la pantalla actual de una página y anota los textos con contraste insuficiente junto con dónde están
            async def medir_contraste(pagina, donde):
                resultado = await pagina.evaluate(JS_CONTRASTE)
                for clave, valor in resultado.items(): malos.setdefault(clave, set()).add(f'{esquema}/{donde}')
            await medir_contraste(pag_a, 'alumno-inicio')
            await empezar(pag_a); await rellenar(pag_a, {1: 'B', 11: 'V'}, ESCRITAS_MODELO); await medir_contraste(pag_a, 'alumno-examen')
            await entregar(pag_a); await medir_contraste(pag_a, 'alumno-final'); await ctx_a.close()
            ctx_d, pag_d, _, _ = await abrir_pagina(nav, URL_CORRECCION, 390, 844, esquema)
            await medir_contraste(pag_d, 'docente-inicio'); await cargar_en_docente(pag_d, [modelo, mala]); await medir_contraste(pag_d, 'docente-lista')
            await pag_d.locator('#cuerpo-alumnos button').first.click(); await pag_d.wait_for_selector('#barra-resumen'); await medir_contraste(pag_d, 'docente-correccion-sin-confirmar')
            await pag_d.get_by_role('button', name='Confirmar las sugerencias que falten en esta pregunta').first.click(); await medir_contraste(pag_d, 'docente-correccion-confirmando')
            await ctx_d.close()
        prueba('todos los textos cumplen el contraste (WCAG) en tema claro y oscuro, en ambas páginas y en todas sus pantallas', not malos, {k: sorted(v)[:3] for k, v in malos.items()})

        await nav.close()
    resumen()


asyncio.run(principal())
