# -*- coding: utf-8 -*-
"""Pruebas de los exámenes de bloque: hay que aprobar el examen de una etapa para abrir la siguiente.

Se comprueba: el banco de preguntas; el reparto de cada intento (por misión, barajado y reproducible); el bloqueo y el umbral de aprobado (6 de 8);
el mejor resultado y los intentos; la migración de perfiles anteriores (no pierden lo que ya tenían) y de datos alterados; el ajuste de docente;
el borrado de progreso; la interfaz (navegar, salir, atrás, imágenes, repaso); Byte; y que se vea bien en móvil y en los dos temas.
"""
import json
from datetime import datetime, timedelta, timezone

from comun import *

MEDIR = """() => { const e = document.documentElement; const pequenos = [...document.querySelectorAll('button, .examen-opcion')].filter(c => c.offsetParent !== null && c.getBoundingClientRect().height < 43.5).map(c => (c.className || c.tagName) + ':' + Math.round(c.getBoundingClientRect().height));
  return { desborde: e.scrollWidth - e.clientWidth, pequenos: pequenos.slice(0, 4) }; }"""


# Termina el examen que está a medias: acierta las que haga falta para sumar «aciertos» en total (contando lo ya contestado bien) y falla las demás
async def hacer_examen_resto(pag, aciertos):
    total = await pag.evaluate("examenActual.preguntas.length")
    actual = await pag.evaluate("examenActual.indice")
    for i in range(actual, total):
        buenas = await pag.evaluate("examenActual.preguntas.slice(0, %d).filter(respuestaDeExamenCorrecta).length" % i)
        posicion = await pag.evaluate("([i, acertar]) => { const it = examenActual.preguntas[i]; return it.opciones.findIndex(o => (o.original === it.pregunta.correcta) === acertar); }", [i, buenas < aciertos])
        await pag.locator('.examen-opcion').nth(posicion).click()
        await pag.click('#boton-examen-siguiente')
    await pag.wait_for_selector('.examen-resultado')


# Perfil de prueba con las primeras «n» misiones completadas. «sin_campo» imita un perfil guardado antes de que existieran los exámenes.
def perfil(n, examenes=None, sin_campo=False, ajustes=None):
    datos = estado(0)
    p = datos['perfiles'][0]
    p['completadas'] = [i < n for i in range(14)]
    p['estrellasPorMision'] = [3 if i < n else 0 for i in range(14)]
    if sin_campo:
        p.pop('examenes', None)
    else:
        p['examenes'] = examenes if examenes is not None else {}
    if ajustes:
        datos['ajustes'] = ajustes
    return datos


# Lee el perfil tal como está guardado en el navegador (sin pasar por el programa)
async def guardado(pag):
    crudo = await pag.evaluate("localStorage.getItem('chispa-ia-perfiles-v3')")
    return json.loads(crudo)['perfiles'][0]


# Estado resumido del bloqueo: etapas bloqueadas, diploma y siguiente paso
async def situacion(pag):
    return await pag.evaluate("() => ({ e2: etapaDesbloqueada(2), e3: etapaDesbloqueada(3), e4: etapaDesbloqueada(4), diploma: diplomaDisponible(), paso: siguientePasoPendiente() && siguientePasoPendiente().tipo, reg1: registroDeExamen(1) })")


# Ejecuta todas las comprobaciones de los exámenes de bloque.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. EL BANCO DE PREGUNTAS')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        peticiones = []
        pag.on('request', lambda r: peticiones.append(r.url))
        banco = await pag.evaluate("""() => { const etapas = listaEtapas.map(e => e.misiones); const r = { total: 0, malas: [], imagenes: [], aciertosMinimos: ACIERTOS_PARA_APROBAR, preguntas: PREGUNTAS_POR_EXAMEN };
          Object.keys(EXAMENES_DE_BLOQUE).forEach(e => { const b = EXAMENES_DE_BLOQUE[e]; r.total += b.length; const por = Math.ceil(PREGUNTAS_POR_EXAMEN / etapas[e - 1].length);
            etapas[e - 1].forEach(m => { if (b.filter(q => q.mision === m).length < por) r.malas.push('etapa ' + e + ' misión ' + m + ' con pocas'); });
            b.forEach(q => { if (etapas[e - 1].indexOf(q.mision) < 0) r.malas.push('misión ajena'); if (!q.explicacion || !q.enunciado) r.malas.push('sin texto');
              if (q.tipo === 'test' && (q.opciones.length !== 4 || new Set(q.opciones).size !== 4 || q.correcta < 0 || q.correcta > 3)) r.malas.push('test mal formado: ' + q.enunciado.slice(0, 30));
              if (q.tipo === 'vf' && typeof q.correcta !== 'boolean') r.malas.push('vf mal formado');
              if (q.imagen) { r.imagenes.push(q.imagen + '|' + (typeof ILUSTRACIONES_DE_RESPALDO[q.imagen]) + '|' + (listaMisiones.some(m => m.imagen && m.imagen.ruta === q.imagen))); } }); });
          return r; }""")
        prueba(f'hay {CIFRAS['banco']} preguntas y todas están bien formadas (4 opciones distintas en el test, booleano en verdadero/falso, con explicación)', banco['total'] == CIFRAS['banco'] and not banco['malas'], banco['malas'])
        prueba('cada misión tiene preguntas de sobra para el reparto de un intento', not any('pocas' in m for m in banco['malas']))
        prueba('el punto de control se aprueba con 6 de 8 aciertos', banco['aciertosMinimos'] == 6 and banco['preguntas'] == 8)
        prueba('las 6 preguntas con imagen usan una ilustración que existe y que pertenece a una misión', len(banco['imagenes']) == 6 and all(i.endswith('|function|true') for i in banco['imagenes']), banco['imagenes'])

        print('\n2. CADA INTENTO: REPARTO, BARAJADO Y REPRODUCIBLE')
        reparto = await pag.evaluate("""() => { const salida = {}; [1, 2, 3, 4].forEach(e => { const it = prepararIntentoDeExamen(e, 7); const cuenta = {}; it.forEach(x => { cuenta[x.pregunta.mision] = (cuenta[x.pregunta.mision] || 0) + 1; });
            salida[e] = { total: it.length, cuenta: cuenta, repetidas: it.length - new Set(it.map(x => x.pregunta.enunciado)).size }; }); return salida; }""")
        prueba('cada examen saca 8 preguntas sin repetir, 2 de cada misión (4 de cada una en la etapa 4)', all(r['total'] == 8 and r['repetidas'] == 0 for r in reparto.values()) and all(v == 2 for v in reparto['1']['cuenta'].values()) and all(v == 4 for v in reparto['4']['cuenta'].values()), reparto)
        igual = await pag.evaluate("() => JSON.stringify(prepararIntentoDeExamen(2, 99).map(x => [x.pregunta.enunciado, x.opciones.map(o => o.original)])) === JSON.stringify(prepararIntentoDeExamen(2, 99).map(x => [x.pregunta.enunciado, x.opciones.map(o => o.original)]))")
        prueba('con la misma semilla sale siempre el mismo intento (reproducible)', igual)
        variedad = await pag.evaluate("""() => { const conjuntos = new Set(); const posiciones = new Set(); for (let s = 1; s <= 30; s++) { const it = prepararIntentoDeExamen(1, s); conjuntos.add(it.map(x => x.pregunta.enunciado).join('|'));
            it.filter(x => x.pregunta.tipo === 'test').forEach(x => posiciones.add(x.opciones.findIndex(o => o.original === x.pregunta.correcta))); } return { intentosDistintos: conjuntos.size, posicionesDeLaCorrecta: [...posiciones].sort() }; }""")
        prueba('con semillas distintas cambian las preguntas elegidas y la respuesta correcta aparece en las 4 posiciones', variedad['intentosDistintos'] >= 10 and variedad['posicionesDeLaCorrecta'] == [0, 1, 2, 3], variedad)
        await contexto.close()

        print('\n3. EL BLOQUEO: COMPLETAR LAS MISIONES NO BASTA')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        s = await situacion(pag)
        prueba('con las 4 misiones hechas pero sin examen: etapa 2 cerrada, sin diploma y lo siguiente es el examen', not s['e2'] and not s['diploma'] and s['paso'] == 'examen', s)
        prueba(f'en el mapa: {CIFRAS['etapas'] - 1} etapas bloqueadas, botón «Continuar: examen del bloque 1» y la tarjeta explica qué hay que conseguir',
               await pag.locator('.etapa-bloqueada').count() == CIFRAS['etapas'] - 1 and await pag.locator('#heroe-jugador button:has-text("Continuar: examen del bloque 1")').count() == 1 and 'aprobar con 6 de 8 aciertos' in await pag.inner_text('[data-examen-etapa="1"]') and 'una vez al día' in await pag.inner_text('[data-examen-etapa="1"]'))
        prueba('la etapa bloqueada avisa de que hace falta aprobar el examen', 'aprueba su examen' in await pag.inner_text('.etapa-bloqueada .caja-aviso'))
        await pag.evaluate("abrirExamenDeBloque(2)")
        prueba('el examen de una etapa sin completar no se abre: se queda en el mapa y Byte lo explica', await pag.is_visible('#vista-mapa') and not await pag.is_visible('#vista-examen') and 'se abre cuando completes' in await pag.inner_text('#anuncio-guia'))
        prueba('la tarjeta del examen de una etapa bloqueada ni siquiera aparece', await pag.locator('[data-examen-etapa="2"]').count() == 0)
        await pag.evaluate("mostrarVista('vista-examen')")
        prueba('la pantalla del examen no se puede abrir sin un intento (vuelve al mapa)', await pag.is_visible('#vista-mapa'))
        await contexto.close()
        contexto, pag, errores = await abrir(nav, perfil(2), 1366, 900)
        boton = pag.locator('[data-examen-etapa="1"] button')
        prueba('con 2 de 4 misiones, el botón del examen está desactivado y dice cuántas faltan', await boton.is_disabled() and '2 de 4 hechas' in await pag.inner_text('[data-examen-etapa="1"]'))
        await contexto.close()

        print('\n4. SUSPENDER Y REPASAR')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 5)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        prueba('el examen abre con el título del bloque y la primera pregunta', await pag.inner_text('#titulo-examen-bloque') == 'Examen del bloque 1: Empezamos' and 'Pregunta 1 de 8' in await pag.inner_text('.examen-progreso'))
        siguiente = pag.locator('#boton-examen-siguiente')
        prueba('«Siguiente» está desactivado hasta contestar y «Anterior» en la primera pregunta', await siguiente.is_disabled() and await pag.locator('button[data-accion="examen-anterior"]').is_disabled())
        await hacer_examen(pag, 5)
        texto = await pag.inner_text('.examen-resultado')
        prueba('con 5 de 8 no se aprueba: se explica que hacen falta 6 y que se vuelve mañana', '5 de 8' in texto and 'Todavía no' in texto and 'aprobar con 6 de 8 aciertos' in texto and 'vuelve mañana' in texto, texto)
        r = await guardado(pag)
        prueba('se guarda: sin aprobar, mejor 5, 1 intento', r['examenes']['1']['aprobado'] is False and r['examenes']['1']['mejor'] == 5 and r['examenes']['1']['intentos'] == 1, r['examenes'])
        prueba('la etapa 2 sigue cerrada', not (await situacion(pag))['e2'])
        prueba('se enseñan exactamente las 3 preguntas falladas, cada una con su respuesta correcta y su explicación', await pag.locator('.examen-fallo').count() == 3 and await pag.locator('.examen-correcta').count() == 3 and await pag.locator('.examen-explicacion').count() == 3)
        prueba('cada fallo ofrece repasar su misión y ver el glosario de esa misión', await pag.locator('.examen-fallo button[data-accion="ir-mision"]').count() == 3 and await pag.locator('.examen-fallo button[data-accion="abrir-glosario"]').count() == 3)
        prueba('hoy no se ofrece intentarlo de nuevo (solo hay un intento al día)', await pag.locator('.examen-resultado ~ .fila-botones button[data-accion="ir-examen"]').count() == 0)
        mision_fallada = await pag.evaluate("examenActual.preguntas.filter(i => !respuestaDeExamenCorrecta(i))[0].pregunta.mision")
        await pag.locator('.examen-fallo').first.locator('button[data-accion="abrir-glosario"]').click(); await pag.wait_for_selector('#ventana-glosario[open]')
        prueba('«Glosario de la misión N» abre el glosario de esa misión', await pag.inner_text('#titulo-glosario') == f'Glosario de la misión {mision_fallada}')
        await pag.click('#ventana-glosario [data-accion="cerrar-glosario"]')
        await pag.locator('.examen-fallo').first.locator('button[data-accion="ir-mision"]').click(); await pag.wait_for_timeout(300)
        prueba('«Repasar la misión N» lleva a esa misión y descarta el intento', await pag.is_visible(f'#vista-mision-{mision_fallada}') and await pag.evaluate("examenActual") is None)
        await contexto.close()

        print('\n5. EL UMBRAL: 6 DE 8 (5 NO APRUEBA, 6 SÍ)')
        resultados = {}
        for aciertos in (5, 6):
            ctx, pg, _ = await abrir(nav, perfil(4), 1366, 900)
            await pg.evaluate("abrirExamenDeBloque(1, 11)"); await pg.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pg, aciertos)
            resultados[aciertos] = (await pg.evaluate("estadoJuego.examenes[1].aprobado"), (await situacion(pg))['e2'], (await situacion(pg))['diploma'])
            await ctx.close()
        prueba('5 de 8 NO aprueba; 6 de 8 aprueba. Solo si aprueba se abren la etapa 2 y el diploma', resultados[5] == (False, False, False) and resultados[6] == (True, True, True), resultados)

        print('\n6. APROBAR, MEJOR RESULTADO, INTENTOS Y PERSISTENCIA')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        for semilla, aciertos in ((1, 5), (2, 3)):
            await pag.evaluate(f"abrirExamenDeBloque(1, {semilla})"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, aciertos)
            await pasar_un_dia(pag)   # solo hay un examen al día
        r = (await guardado(pag))['examenes']['1']
        prueba('tras 5 y luego 3 aciertos se conserva el mejor (5) y se cuentan 2 intentos', r['mejor'] == 5 and r['intentos'] == 2 and r['aprobado'] is False, r)
        await pag.evaluate("abrirExamenDeBloque(1, 3)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 8)
        await pasar_un_dia(pag)
        texto = await pag.inner_text('.examen-resultado')
        prueba('aprobar por primera vez avisa de que se desbloquea la etapa 2', 'Examen aprobado' in texto and 'Se ha desbloqueado la etapa 2' in texto, texto)
        await pag.evaluate("abrirExamenDeBloque(1, 4)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 1)
        r = (await guardado(pag))['examenes']['1']
        prueba('suspender después de haber aprobado NO quita el aprobado y conserva el mejor (8)', r['aprobado'] is True and r['mejor'] == 8 and r['ultimo'] == 1 and r['intentos'] == 4, r)
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        prueba('en el mapa la tarjeta muestra «Aprobado con 8 de 8» y la etapa 2 sigue abierta', 'Aprobado con 8 de 8' in await pag.inner_text('[data-examen-etapa="1"]') and (await situacion(pag))['e2'])
        await pasar_un_dia(pag)
        await pag.evaluate("abrirExamenDeBloque(1, 6)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 8)
        prueba('repetir un examen ya aprobado dice que es un repaso', 'ya lo tenías superado' in await pag.inner_text('.examen-resultado'))
        await contexto.close()

        print('\n7. PERFILES ANTERIORES Y DATOS ALTERADOS (MIGRACIÓN)')
        casos = [('perfil anterior con la etapa 1 completa', perfil(4, sin_campo=True)), ('perfil anterior con todo hecho', perfil(14, sin_campo=True)),
                 ('perfil anterior con solo 2 misiones', perfil(2, sin_campo=True)), ('perfil NUEVO con la etapa 1 completa', perfil(4, examenes={}))]
        medidas = {}
        for nombre, datos in casos:
            ctx, pg, _ = await abrir(nav, datos, 1366, 900)
            medidas[nombre] = await pg.evaluate("() => ({ e2: etapaDesbloqueada(2), heredado: registroDeExamen(1).heredado, aprobado: registroDeExamen(1).aprobado, paso: siguientePasoPendiente() && siguientePasoPendiente().tipo, tarjeta: document.querySelector('[data-examen-etapa=\"1\"]').innerText })")
            await ctx.close()
        a, b, c, d = (medidas[n] for n, _ in casos)
        prueba('un perfil anterior a los exámenes conserva su etapa 1 completa: etapa 2 abierta y examen marcado como superado antes de existir', a['e2'] and a['aprobado'] and a['heredado'] and 'antes de que existieran los exámenes' in a['tarjeta'], a)
        prueba('un perfil anterior con todo hecho no pierde nada: lo único pendiente es la etapa nueva de agentes (siguiente paso: una misión)', b['paso'] == 'mision', b)
        prueba('un perfil anterior con solo 2 misiones no hereda nada (la etapa 1 no estaba completa)', not c['aprobado'] and not c['heredado'], c)
        prueba('un perfil NUEVO con la etapa 1 completa NO hereda: tiene que hacer el examen', not d['e2'] and not d['aprobado'] and d['paso'] == 'examen', d)
        ctx, pg, _ = await abrir(nav, perfil(4, examenes={'1': {'aprobado': 'sí', 'mejor': 999, 'intentos': -5}, '99': {'aprobado': True}, 'x': 3}), 1366, 900)
        manipulado = await pg.evaluate("estadoJuego.examenes")
        prueba('unos datos de exámenes alterados se limpian: mejor limitado a 8, intentos a 0, y se descartan las etapas que no existen', manipulado == {'1': {'aprobado': True, 'mejor': 8, 'ultimo': 0, 'intentos': 0, 'heredado': False, 'ultimoDia': ''}}, manipulado)
        await ctx.close()
        ctx, pg, _ = await abrir(nav, perfil(4, examenes='basura'), 1366, 900)
        prueba('si el campo de exámenes no es un objeto, se trata como perfil sin exámenes y no da errores', await pg.evaluate("typeof estadoJuego.examenes") == 'object')
        await ctx.close()

        print('\n8. AJUSTE DE DOCENTE Y BORRADO DE PROGRESO')
        contexto, pag, errores = await abrir(nav, perfil(4, ajustes={'desbloquearTodo': True}), 1366, 900)
        s = await situacion(pag)
        prueba('con «desbloquear todo», las etapas se abren sin examen y la tarjeta dice que no es obligatorio', s['e2'] and s['e3'] and s['e4'] and s['diploma'] and 'no es obligatorio' in await pag.inner_text('[data-examen-etapa="1"]'), s)
        await contexto.close()
        contexto, pag, errores = await abrir(nav, perfil(14, examenes={'1': {'aprobado': True, 'mejor': 7, 'intentos': 1}}), 1366, 900)
        pag.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pag.evaluate("borrarProgreso()"); await pag.wait_for_timeout(300)
        prueba('«empezar de nuevo» borra también los resultados de los exámenes', await pag.evaluate("JSON.stringify(estadoJuego.examenes)") == '{}' and (await guardado(pag))['examenes'] == {})
        await contexto.close()

        print('\n9. LA INTERFAZ DEL EXAMEN')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 21)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        await pag.locator('.examen-opcion').nth(2).click()
        elegida_1 = await pag.evaluate("examenActual.preguntas[0].elegida")
        await pag.click('#boton-examen-siguiente'); await pag.click('button[data-accion="examen-anterior"]')
        prueba('al volver con «Anterior» se conserva la respuesta elegida', elegida_1 == 2 and await pag.locator('.examen-opcion input').nth(2).is_checked() and await pag.is_enabled('#boton-examen-siguiente'))
        prueba('al cambiar de pregunta el foco va al enunciado (para lectores de pantalla)', await pag.evaluate("document.activeElement && document.activeElement.id") == 'enunciado-examen')
        prueba('el progreso es accesible (role progressbar con su valor)', await pag.get_attribute('.examen-barra', 'role') == 'progressbar' and await pag.get_attribute('.examen-barra', 'aria-valuemax') == '8')
        prueba('solo se puede marcar una opción por pregunta', await pag.locator('.examen-opcion input:checked').count() == 1)
        for i in range(7):
            await pag.locator('.examen-opcion').nth(0).click(); await pag.click('#boton-examen-siguiente')
        prueba('en la última pregunta el botón dice «Terminar el examen»', 'Pregunta 8 de 8' in await pag.inner_text('.examen-progreso') and await pag.inner_text('#boton-examen-siguiente') == 'Terminar el examen')
        antes = await pag.evaluate("examenActual.preguntas.map(i => i.pregunta.enunciado + '|' + i.elegida)")
        await pag.click('button[data-accion="examen-salir"]'); await pag.wait_for_timeout(300)
        prueba('«Salir del examen» vuelve al mapa SIN perder el examen (se guarda para retomarlo hoy)', await pag.is_visible('#vista-mapa') and (await guardado(pag))['examenEnCurso'] is not None and (await guardado(pag))['examenes']['1']['intentos'] == 1)
        await pag.evaluate("abrirExamenDeBloque(1, 22)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        despues = await pag.evaluate("examenActual.preguntas.map(i => i.pregunta.enunciado + '|' + i.elegida)")
        prueba('al volver se retoma el MISMO examen (mismas preguntas y respuestas), aunque se pida otro con otra semilla', antes == despues and await pag.evaluate("estadoJuego.examenes[1].intentos") == 1, (antes[:2], despues[:2]))
        await pag.go_back(); await pag.wait_for_timeout(300)
        prueba('el botón «atrás» del navegador desde el examen no deja una pantalla de examen vacía (va al mapa)', await pag.is_visible('#vista-mapa') and not await pag.is_visible('#vista-examen'))
        await contexto.close()

        print('\n10. PREGUNTAS CON IMAGEN')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        semilla = await pag.evaluate("() => { for (let s = 1; s < 500; s++) { if (prepararIntentoDeExamen(1, s).some(i => i.pregunta.imagen)) { return s; } } return -1; }")
        await pag.evaluate(f"abrirExamenDeBloque(1, {semilla})"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        posicion = await pag.evaluate("examenActual.preguntas.findIndex(i => i.pregunta.imagen)")
        for i in range(posicion):
            await pag.locator('.examen-opcion').nth(0).click(); await pag.click('#boton-examen-siguiente')
        await pag.wait_for_selector('.examen-figura img'); await pag.wait_for_timeout(300)
        imagen = await pag.evaluate("() => { const i = document.querySelector('.examen-figura img'); return { src: i.getAttribute('src').slice(0, 26), alt: i.alt.length, ancho: Math.round(i.getBoundingClientRect().width) }; }")
        prueba('una pregunta con imagen enseña su dibujo (no un enlace roto), con descripción para lectores de pantalla', imagen['src'] == 'data:image/svg+xml;charset' and imagen['alt'] > 60 and imagen['ancho'] > 200, imagen)
        await pag.evaluate("examenActual.preguntas.forEach(i => { i.elegida = i.pregunta.imagen ? i.opciones.findIndex(o => o.original !== i.pregunta.correcta) : i.opciones.findIndex(o => o.original === i.pregunta.correcta); }); examenActual.indice = 7; pintarExamenDeBloque(); terminarExamenDeBloque();")
        await pag.wait_for_selector('.examen-resultado'); await pag.wait_for_timeout(300)
        prueba('en el repaso, la pregunta fallada vuelve a enseñar su dibujo', await pag.locator('.examen-fallo .examen-figura img').count() >= 1)
        await contexto.close()

        print('\n11. BYTE Y EL FIN DE MISIÓN')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        async def byte(texto):
            return await pag.evaluate("(t) => { const r = elegirRespuesta(t); return { texto: r.texto, regla: r.regla.id, abre: typeof r.despues === 'function' }; }", texto)
        explica = await byte('¿Cómo funciona el examen del bloque?')
        prueba('Byte explica cómo funcionan los exámenes (8 preguntas, 6 aciertos, una vez al día, etapa bloqueada hasta aprobar)', explica['regla'] == 'examen' and '8 preguntas' in explica['texto'] and '6 aciertos' in explica['texto'] and 'una vez al día' in explica['texto'] and 'bloqueada' in explica['texto'], explica)
        for frase in ('llévame al examen del bloque 1', 'hazme el examen del bloque 1', 'quiero hacer el examen de la etapa 1'):
            r = await byte(frase)
            prueba(f'«{frase}» abre el examen (con el examen disponible)', r['regla'] == 'examen' and r['abre'] and 'Te toca el examen del bloque 1' in r['texto'], r)
        r = await byte('continuar')
        prueba('«continuar» lleva al examen cuando es lo que toca', r['abre'] and 'examen del bloque 1' in r['texto'], r)
        r = await byte('¿por qué no puedo entrar a la etapa 2?')
        prueba('«¿por qué no puedo entrar a la etapa 2?» explica que hay que aprobar el examen', 'aprobar su examen' in r['texto'], r)
        r = await byte('¿cómo se juega esto?')
        prueba('«¿cómo se juega?» menciona las etapas y el examen', 'etapas' in r['texto'] and 'examen' in r['texto'], r)
        r = await byte('¿qué es el diploma?')
        prueba('Byte dice que el diploma exige aprobar el examen de la etapa 1', 'aprobar su examen' in r['texto'], r)
        r = await byte('ayúdame con mi examen de mates')
        prueba('una pregunta de deberes sobre «un examen de mates» sigue yendo a la regla de deberes (no se confunde con el examen de bloque)', r['regla'] != 'examen', r)
        reglas = await pag.evaluate("reglasDeByte.map(r => r.id)")
        prueba('existe la regla «examen» de Byte y «sin-respuesta» sigue siendo la última', 'examen' in reglas and reglas[-1] == 'sin-respuesta')
        botones = await pag.evaluate("() => { const f = crearBotonesDeNavegacion(4); return [...f.querySelectorAll('button')].map(b => b.textContent); }")
        prueba('al terminar la última misión de una etapa se ofrece «Hacer el examen del bloque 1» (y no «Siguiente misión», porque la 5 está bloqueada)', 'Hacer el examen del bloque 1' in botones and 'Siguiente misión' not in botones, botones)
        botones2 = await pag.evaluate("() => { const f = crearBotonesDeNavegacion(2); return [...f.querySelectorAll('button')].map(b => b.textContent); }")
        prueba('con la etapa completa y el examen pendiente, al repetir cualquiera de sus misiones también se ofrece el examen', 'Hacer el examen del bloque 1' in botones2, botones2)
        await contexto.close()
        contexto, pag, errores = await abrir(nav, perfil(3), 1366, 900)
        botones3 = await pag.evaluate("() => [...crearBotonesDeNavegacion(2).querySelectorAll('button')].map(x => x.textContent)")
        prueba('con la etapa SIN completar (3 de 4), ninguna misión ofrece el examen', not any('examen' in x for x in botones3), botones3)
        await pag.evaluate("completarMision(4, 3)")
        prueba('al completar la última misión de la etapa, Byte avisa de que ahora toca el examen', 'examen' in await pag.inner_text('#anuncio-guia') and 'bloque 1' in await pag.inner_text('#anuncio-guia'), await pag.inner_text('#anuncio-guia'))
        await contexto.close()

        print('\n11b. EL EXAMEN SE AGRUPA POR MISIONES DEL BLOQUE')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 61)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        lineas = []
        for i in range(8):
            lineas.append(await pag.inner_text('.examen-progreso'))
            await pag.locator('.examen-opcion').nth(0).click()
            if i < 7: await pag.click('#boton-examen-siguiente')
        misiones = await pag.evaluate("examenActual.preguntas.map(i => i.pregunta.mision)")
        prueba('las 8 preguntas van ordenadas por misión (2 de cada una de las 4 del bloque)', misiones == [1, 1, 2, 2, 3, 3, 4, 4], misiones)
        prueba('cada pregunta dice de qué misión es, con su título', all(f'Misión {m}: ' in l for m, l in zip(misiones, lineas)), lineas[:2])
        await contexto.close()

        print('\n11c. UN SOLO EXAMEN AL DÍA, RETOMARLO Y QUE SOBREVIVA A RECARGAR')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 71)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        for i in range(3):
            await pag.locator('.examen-opcion').nth(i).click(); await pag.click('#boton-examen-siguiente')
        antes = await pag.evaluate("examenActual.preguntas.map(i => i.pregunta.enunciado + '|' + i.elegida)")
        await pag.click('button[data-accion="examen-salir"]'); await pag.wait_for_timeout(300)
        tarjeta = await pag.inner_text('[data-examen-etapa="1"]')
        prueba('con el examen a medias, la tarjeta dice «Tienes el examen empezado» y el botón es «Continuar el examen»', 'Tienes el examen empezado' in tarjeta and 'Continuar el examen' in tarjeta and await pag.locator('[data-examen-etapa="1"] button').is_enabled(), tarjeta)
        prueba('el botón «Continuar» del héroe sigue llevando al examen', await pag.locator('#heroe-jugador button:has-text("Continuar: examen del bloque 1")').count() == 1)
        await pag.reload(); await pag.wait_for_timeout(300)
        await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_selector('#vista-mapa:not([hidden])')
        prueba('tras recargar la página, el examen sigue a medias en el mapa', 'Tienes el examen empezado' in await pag.inner_text('[data-examen-etapa="1"]'))
        await pag.click('[data-examen-etapa="1"] button'); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        despues = await pag.evaluate("examenActual.preguntas.map(i => i.pregunta.enunciado + '|' + i.elegida)")
        prueba('tras recargar se retoma el mismo examen: mismas preguntas, mismas opciones y las 3 respuestas ya dadas, en la pregunta 4', antes == despues and 'Pregunta 4 de 8' in await pag.inner_text('.examen-progreso'), (antes[:4], despues[:4]))
        await hacer_examen_resto(pag, 5)
        r = (await guardado(pag))
        texto = await pag.inner_text('.examen-resultado')
        prueba('al terminar, el examen a medias desaparece y el intento queda anotado (1 intento, hoy)', r['examenEnCurso'] is None and r['examenes']['1']['intentos'] == 1 and r['examenes']['1']['ultimoDia'] != '' and '5 de 8' in texto, r['examenes'])
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        tarjeta = await pag.inner_text('[data-examen-etapa="1"]')
        prueba('hoy ya está hecho: la tarjeta dice cuánto sacó, que solo se puede una vez al día, y el botón está desactivado («Disponible mañana»)', 'Hoy ya lo has hecho: sacaste 5 de 8' in tarjeta and 'una vez al día' in tarjeta and await pag.locator('[data-examen-etapa="1"] button').is_disabled() and 'Disponible mañana' in tarjeta, tarjeta)
        paso = await pag.evaluate("siguientePasoPendiente()")
        heroe = await pag.inner_text('#heroe-jugador')
        prueba('el héroe ya no ofrece «Continuar: examen» sino que avisa de que se vuelva mañana', paso['tipo'] == 'espera' and 'vuelve mañana' in heroe.lower() and await pag.locator('#heroe-jugador button:has-text("examen")').count() == 0, (paso, heroe[:200]))
        await pag.evaluate("abrirExamenDeBloque(1, 72)"); await pag.wait_for_timeout(200)
        prueba('intentar abrirlo otra vez hoy no funciona: se queda en el mapa, Byte lo explica y no se cuenta otro intento', await pag.is_visible('#vista-mapa') and 'Hoy ya has hecho el examen del bloque 1 (5 de 8)' in await pag.inner_text('#anuncio-guia') and (await guardado(pag))['examenes']['1']['intentos'] == 1)
        for frase in ('hazme el examen del bloque 1', 'continuar'):
            respuesta = await pag.evaluate("(t) => { const r = elegirRespuesta(t); return { texto: r.texto, abre: typeof r.despues === 'function' }; }", frase)
            prueba(f'Byte, ante «{frase}», dice que hoy ya se hizo y no lo abre', 'Hoy ya has hecho' in respuesta['texto'] and not respuesta['abre'], respuesta)
        botones = await pag.evaluate("() => [...crearBotonesDeNavegacion(4).querySelectorAll('button')].map(b => b.textContent)")
        prueba('al terminar una misión de esa etapa, hoy no se ofrece el examen', not any('examen' in b for b in botones), botones)
        await pasar_un_dia(pag)
        prueba('al día siguiente, la tarjeta vuelve a ofrecer «Intentarlo de nuevo» y el héroe, «Continuar: examen»', await pag.locator('[data-examen-etapa="1"] button').is_enabled() and await pag.locator('#heroe-jugador button:has-text("Continuar: examen del bloque 1")').count() == 1)
        await pag.evaluate("abrirExamenDeBloque(1, 73)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        prueba('al día siguiente se abre un examen nuevo y cuenta como el 2.º intento', await pag.is_visible('#vista-examen') and (await guardado(pag))['examenes']['1']['intentos'] == 2)
        await contexto.close()

        print('\n11d. UN EXAMEN SIN TERMINAR DE AYER CUENTA COMO INTENTO; APROBAR TAMBIÉN GASTA EL DÍA')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 81)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        await pag.locator('.examen-opcion').nth(0).click(); await pag.click('#boton-examen-siguiente')
        await pag.click('button[data-accion="examen-salir"]'); await pasar_un_dia(pag)
        r = await guardado(pag)
        prueba('un examen empezado y no terminado ayer ya no se puede retomar: se descarta, queda 1 intento sin resultado y hoy se puede hacer otro', r['examenEnCurso'] is None and r['examenes']['1']['intentos'] == 1 and r['examenes']['1']['mejor'] == 0 and r['examenes']['1']['aprobado'] is False and await pag.locator('[data-examen-etapa="1"] button').is_enabled(), r['examenes'])
        await pag.evaluate("abrirExamenDeBloque(1, 82)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 8)
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        tarjeta = await pag.inner_text('[data-examen-etapa="1"]')
        prueba('aprobar también gasta el día: la tarjeta dice «Aprobado con 8 de 8», que se podrá repetir mañana, y el botón está desactivado', 'Aprobado con 8 de 8' in tarjeta and 'podrás repetirlo mañana' in tarjeta and await pag.locator('[data-examen-etapa="1"] button').is_disabled(), tarjeta)
        await pag.evaluate("abrirExamenDeBloque(1, 83)"); await pag.wait_for_timeout(200)
        prueba('con el examen aprobado, repetirlo hoy tampoco se puede', await pag.is_visible('#vista-mapa') and (await guardado(pag))['examenes']['1']['intentos'] == 2)
        await pasar_un_dia(pag)
        prueba('mañana se puede repetir para practicar («Repetir el examen»)', 'Repetir el examen' in await pag.inner_text('[data-examen-etapa="1"]') and await pag.locator('[data-examen-etapa="1"] button').is_enabled())
        await contexto.close()

        print('\n11e. EL RELOJ DE VERDAD: MISMO DÍA BLOQUEADO, DÍA SIGUIENTE ABIERTO')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        dia1 = datetime(2030, 5, 1, 8, 0, tzinfo=timezone.utc)
        await pag.clock.install(time=dia1)
        await pag.evaluate("abrirExamenDeBloque(1, 91)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 3)
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        await pag.clock.set_system_time(dia1 + timedelta(hours=3))
        await pag.evaluate("pintarMapa()")
        prueba('tres horas después, el mismo día, sigue sin poder hacerse', await pag.locator('[data-examen-etapa="1"] button').is_disabled() and await pag.evaluate("examenHechoHoy(1)"))
        await pag.clock.set_system_time(dia1 + timedelta(hours=24))
        await pag.evaluate("pintarMapa()")
        prueba('veinticuatro horas después, ya es otro día y se puede volver a intentar', await pag.locator('[data-examen-etapa="1"] button').is_enabled() and not await pag.evaluate("examenHechoHoy(1)"))
        await pag.evaluate("abrirExamenDeBloque(1, 92)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        prueba('y al abrirlo cuenta el 2.º intento', (await guardado(pag))['examenes']['1']['intentos'] == 2)
        await contexto.close()

        print('\n11f. DATOS DEL EXAMEN A MEDIAS ALTERADOS Y BORRADO')
        hoy = datetime.now().strftime('%Y-%m-%d')   # con la fecha de hoy, para que se descarte por estar mal formado y no por ser de otro día
        malos = [('etapa que no existe', {'etapa': 99, 'semilla': 5, 'elegidas': [], 'indice': 0, 'dia': hoy}), ('día que no es una fecha', {'etapa': 1, 'semilla': 5, 'elegidas': [], 'indice': 0, 'dia': 'ayer'}), ('no es un objeto', 'basura')]
        for nombre, valor in malos:
            datos = perfil(4); datos['perfiles'][0]['examenEnCurso'] = valor
            ctx, pg, _ = await abrir(nav, datos, 1366, 900)
            prueba(f'un examen a medias con datos malos ({nombre}) se descarta sin errores', await pg.evaluate("estadoJuego.examenEnCurso") is None)
            await ctx.close()
        datos = perfil(4); datos['perfiles'][0]['examenEnCurso'] = {'etapa': 1, 'semilla': 5, 'elegidas': [99, -7, 'x', 2, None, 1.4, 3, 0, 5, 5], 'indice': 99, 'dia': datetime.now().strftime('%Y-%m-%d')}
        ctx, pg, _ = await abrir(nav, datos, 1366, 900)
        normal = await pg.evaluate("estadoJuego.examenEnCurso")
        prueba('si las respuestas guardadas son raras, se limitan: 8 elegidas entre 0 y 3 (o sin contestar) y la pregunta actual entre 0 y 7', normal is not None and len(normal['elegidas']) == 8 and all(-1 <= e <= 3 for e in normal['elegidas']) and 0 <= normal['indice'] <= 7, normal)
        await ctx.close()
        contexto, pag, errores = await abrir(nav, perfil(14, examenes={'1': {'aprobado': True, 'mejor': 8, 'intentos': 1}}), 1366, 900)
        await pag.evaluate("abrirExamenDeBloque(1, 5)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        pag.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pag.evaluate("borrarProgreso()"); await pag.wait_for_timeout(300)
        r = await guardado(pag)
        prueba('«empezar de nuevo» borra también el examen a medias', r['examenEnCurso'] is None and r['examenes'] == {})
        await contexto.close()

        print('\n11g. ATRASAR EL RELOJ DEL DISPOSITIVO NO REABRE EL EXAMEN')
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        dia1 = datetime(2030, 5, 1, 8, 0, tzinfo=timezone.utc)
        await pag.clock.install(time=dia1)
        await pag.evaluate("abrirExamenDeBloque(1, 111)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 3)
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        bloqueado_siempre = []
        for nombre, momento in (('un día antes', dia1 - timedelta(days=1)), ('un mes antes', dia1 - timedelta(days=30)), ('cinco años antes', dia1 - timedelta(days=5 * 365))):
            await pag.clock.set_system_time(momento)
            await pag.evaluate("pintarMapa()")
            tarjeta = await pag.inner_text('[data-examen-etapa="1"]')
            await pag.evaluate("abrirExamenDeBloque(1, 112)"); await pag.wait_for_timeout(150)
            r = await guardado(pag)
            if not (await pag.locator('[data-examen-etapa="1"] button').is_disabled() and 'va por detrás' in tarjeta and '01/05/2030' in tarjeta and r['examenes']['1']['intentos'] == 1 and r['examenEnCurso'] is None and await pag.is_visible('#vista-mapa')):
                bloqueado_siempre.append((nombre, tarjeta[:120], r['examenes']['1']['intentos']))
        prueba('con el reloj atrasado un día, un mes o cinco años, el examen sigue cerrado, la tarjeta explica por qué (con la fecha del último examen) y no se cuenta ningún intento más', not bloqueado_siempre, bloqueado_siempre)
        respuesta = await pag.evaluate("(t) => { const r = elegirRespuesta(t); return { texto: r.texto, abre: typeof r.despues === 'function' }; }", 'hazme el examen del bloque 1')
        prueba('Byte, con el reloj atrasado, explica que la fecha va por detrás y no abre el examen', 'va por detrás' in respuesta['texto'] and not respuesta['abre'], respuesta)
        prueba('con el reloj atrasado, lo que toca sigue siendo esperar (no «examen»)', (await pag.evaluate("siguientePasoPendiente()"))['tipo'] == 'espera')
        await pag.clock.set_system_time(dia1 + timedelta(hours=26))
        await pag.evaluate("abrirExamenDeBloque(1, 113)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        prueba('al llegar de verdad el día siguiente, se abre (2.º intento)', (await guardado(pag))['examenes']['1']['intentos'] == 2 and (await guardado(pag))['examenes']['1']['ultimoDia'] == '2030-05-02')
        await pag.locator('.examen-opcion').nth(0).click(); await pag.click('#boton-examen-siguiente')
        await pag.clock.set_system_time(dia1 + timedelta(hours=10))
        await pag.evaluate("abrirExamenDeBloque(1, 114)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        prueba('con el examen a medias y el reloj atrasado, se puede RETOMAR el mismo, pero no empezar otro', await pag.evaluate("examenActual.indice") == 1 and await pag.evaluate("examenActual.preguntas[0].elegida") == 0 and (await guardado(pag))['examenes']['1']['intentos'] == 2)
        await pag.clock.set_system_time(dia1 + timedelta(hours=26))
        await hacer_examen_resto(pag, 2)
        await pag.click('.examen-resultado ~ .fila-botones button[data-accion="ir-mapa"]')
        await pag.clock.set_system_time(dia1 + timedelta(hours=34))
        await pag.evaluate("pintarMapa()")
        prueba('adelantar el reloj para hacer un examen «extra» no da ventaja: el segundo examen cerró el 2 de mayo y no se puede repetir hasta que llegue de verdad el día 3', await pag.locator('[data-examen-etapa="1"] button').is_disabled() and await pag.evaluate("examenHechoHoy(1)"))
        await pag.clock.set_system_time(dia1 + timedelta(hours=50))
        await pag.evaluate("pintarMapa()")
        prueba('y el día 3 vuelve a estar disponible', await pag.locator('[data-examen-etapa="1"] button').is_enabled() and not await pag.evaluate("examenHechoHoy(1)"))
        await contexto.close()

        print('\n12. SE VE BIEN: MÓVIL, TEMAS Y SIN PETICIONES EXTERNAS')
        for ancho, alto in [(320, 568), (390, 844), (820, 1100), (1366, 768)]:
            ctx, pg, err = await abrir(nav, perfil(4), ancho, alto)
            m0 = await pg.evaluate(MEDIR)
            await pg.evaluate("abrirExamenDeBloque(1, 31)"); await pg.wait_for_selector('#contenido-examen-bloque fieldset'); m1 = await pg.evaluate(MEDIR)
            await hacer_examen(pg, 5); m2 = await pg.evaluate(MEDIR)
            prueba(f'{ancho}×{alto}: mapa, pregunta y resultado sin desbordes y con controles de 44 px', all(m['desborde'] <= 0 and not m['pequenos'] for m in (m0, m1, m2)), (m0, m1, m2))
            await ctx.close()
        malos = {}
        for tema in ('claro', 'oscuro'):
            for nombre, datos in [('mapa-con-examen', perfil(4)), ('mapa-aprobado', perfil(4, examenes={'1': {'aprobado': True, 'mejor': 7, 'intentos': 1}}))]:
                ctx, pg, _ = await abrir(nav, datos, 390, 844)
                await pg.evaluate(f"aplicarTema('{tema}', false)"); await pg.wait_for_timeout(150)
                for clave, valor in (await pg.evaluate(JS_CONTRASTE)).items(): malos.setdefault(clave, set()).add(f'{tema}/{nombre}')
                await ctx.close()
            ctx, pg, _ = await abrir(nav, perfil(4), 390, 844)
            await pg.evaluate(f"aplicarTema('{tema}', false)")
            await pg.evaluate("abrirExamenDeBloque(1, 31)"); await pg.wait_for_selector('#contenido-examen-bloque fieldset'); await pg.locator('.examen-opcion').nth(0).click(); await pg.wait_for_timeout(150)
            for clave, valor in (await pg.evaluate(JS_CONTRASTE)).items(): malos.setdefault(clave, set()).add(f'{tema}/pregunta')
            await hacer_examen(pg, 5); await pg.wait_for_timeout(150)
            for clave, valor in (await pg.evaluate(JS_CONTRASTE)).items(): malos.setdefault(clave, set()).add(f'{tema}/resultado-suspenso')
            await pasar_un_dia(pg)
            await pg.evaluate("abrirExamenDeBloque(1, 32)"); await pg.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pg, 8); await pg.wait_for_timeout(150)
            for clave, valor in (await pg.evaluate(JS_CONTRASTE)).items(): malos.setdefault(clave, set()).add(f'{tema}/resultado-aprobado')
            await ctx.close()
        prueba('todos los textos del examen (mapa, pregunta y resultados) cumplen el contraste en tema claro y oscuro', not malos, {k: sorted(v)[:3] for k, v in malos.items()})
        contexto, pag, errores = await abrir(nav, perfil(4), 1366, 900)
        peticiones = []
        pag.on('request', lambda r: peticiones.append(r.url))
        await pag.evaluate("abrirExamenDeBloque(1, 41)"); await pag.wait_for_selector('#contenido-examen-bloque fieldset'); await hacer_examen(pag, 6)
        prueba('el examen no hace peticiones a otras webs y no da errores', all(u.startswith(ORIGEN) or u.startswith('data:') for u in peticiones) and not errores, (errores, [u for u in peticiones if not (u.startswith(ORIGEN) or u.startswith('data:'))]))
        await contexto.close()
        await nav.close()
    resumen()


asyncio.run(principal())
