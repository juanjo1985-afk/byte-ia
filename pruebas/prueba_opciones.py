"""Validez de las pruebas (auditoría C-03 a C-05, P-04 a P-07): 4 opciones, sin verdadero/falso, opciones barajadas, sin sesgo de longitud,
simulación de azar. Las 6 actividades de clasificación de 2 opciones (misiones 1, 4, 5, 11, 15 y 17) NO se han rediseñado: se informa, no se exige."""
import asyncio
from comun import *

LISTAS = ['listaRondasInvento', 'listaRondasBulos', 'listaRondasDuelo', 'listaRondasHerramientas', 'listaSituaciones', 'listaSituacionesAgente',
          'listaSituacionesModelo', 'listaRondasMision25', 'listaRondasMision27', 'listaRondasMision29', 'listaRondasMision33',
          'listaRondasMision35', 'listaRondasMision37', 'listaRondasMision40', 'listaRondasMision41']

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado())

        print('\n1. BANCO DE EXÁMENES')
        e = await pag.evaluate("""() => { const q = Object.values(EXAMENES_DE_BLOQUE).flat(); const tests = q.filter(x => x.tipo === 'test');
          return { total: q.length, vf: q.filter(x => x.tipo === 'vf').length, cuatro: tests.every(x => x.opciones.length === 4),
            unicas: tests.every(x => new Set(x.opciones).size === 4), correcta0: tests.every(x => x.correcta === 0),
            larga: tests.filter(x => x.opciones.slice(1).every(o => o.length < x.opciones[0].length)).length, tests: tests.length,
            desequilibradas: tests.filter(x => { const L = x.opciones[0].length, d = x.opciones.slice(1).map(o => o.length); return L > 1.25 * Math.max(...d) || Math.min(...d) > 1.25 * L; }).length,
            aprobar: ACIERTOS_PARA_APROBAR, por: PREGUNTAS_POR_EXAMEN } }""")
        prueba('0 preguntas de verdadero/falso', e['vf'] == 0, e)
        prueba('todas las preguntas tienen 4 opciones distintas', e['cuatro'] and e['unicas'], e)
        prueba('la correcta es la más larga en menos del 40 %', e['larga'] / e['tests'] < 0.40, f"{e['larga']} de {e['tests']}")
        prueba('ninguna pregunta con longitudes muy desequilibradas (más de un 25 %)', e['desequilibradas'] == 0, e['desequilibradas'])
        prueba('el umbral es 6 de 8', e['aprobar'] == 6 and e['por'] == 8, e)

        print('\n2. POSICIÓN DE LA CORRECTA TRAS BARAJAR (exámenes)')
        pos = await pag.evaluate("""() => { const c = [0, 0, 0, 0]; let n = 0;
          for (let rep = 0; rep < 400; rep++) for (const etapa of Object.keys(EXAMENES_DE_BLOQUE)) { const t = prepararIntentoDeExamen(Number(etapa), rep + 1);
            t.forEach(x => { c[x.opciones.findIndex(o => o.original === x.pregunta.correcta)]++; n++; }); } return c.map(v => v / n); }""")
        prueba('ninguna posición supera el 35 %', max(pos) < 0.35, pos)

        print('\n3. SIMULACRO DE AZAR EN UN EXAMEN DE BLOQUE')
        az = await pag.evaluate("""() => { let aprobados = 0; const N = 20000; for (let i = 0; i < N; i++) { let a = 0; for (let k = 0; k < PREGUNTAS_POR_EXAMEN; k++) if (Math.floor(Math.random() * 4) === 0) a++; if (a >= ACIERTOS_PARA_APROBAR) aprobados++; } return aprobados / N; }""")
        prueba('respondiendo al azar aprueba menos de 1 de cada 100', az < 0.01, az)

        print('\n4. ACTIVIDADES DE ELECCIÓN')
        a = await pag.evaluate("""(nombres) => { const r = nombres.map(n => eval(n)).flat(); const buenas = r.every(x => x.opciones.filter(o => o.correcta).length === 1 && new Set(x.opciones.map(o => o.texto)).size === x.opciones.length);
          const largas = r.filter(x => { const c = x.opciones.find(o => o.correcta); return x.opciones.every(o => o === c || o.texto.length < c.texto.length); }).length;
          return { rondas: r.length, buenas, largas, tres: r.filter(x => x.opciones.length === 3).length, cuatro: r.filter(x => x.opciones.length === 4).length, otras: r.filter(x => x.opciones.length < 3).length }; }""", LISTAS)
        prueba('cada ronda tiene una sola correcta y sin opciones repetidas', a['buenas'], a)
        prueba('ninguna ronda con menos de 3 opciones', a['otras'] == 0, a)
        prueba('la correcta es la más larga en menos del 40 % de las rondas', a['largas'] / a['rondas'] < 0.40, f"{a['largas']} de {a['rondas']}")
        print(f"   INFORME: {a['cuatro']} rondas con 4 opciones y {a['tres']} con 3 (declaradas).")

        print('\n5. BARAJADO REAL EN PANTALLA (misión 14, 4 opciones)')
        await pag.evaluate("() => { estadoJuego.completadas = estadoJuego.completadas.map(() => true); }")
        cuenta = [0, 0, 0, 0]
        for _ in range(160):
            posc = await pag.evaluate("() => { reiniciadoresMision[14](); return [...document.querySelectorAll('#juego-mision-14 .afirmacion')].findIndex(b => b.dataset.correcta === 'si'); }")
            cuenta[posc] += 1
        prueba('la correcta no cae casi siempre en el mismo sitio (ninguna posición pasa del 40 %)', max(cuenta) / 160 < 0.40, cuenta)
        print('\n6. LAS 6 ACTIVIDADES DE CLASIFICACIÓN (misiones 1, 4, 5, 11, 15 y 17) CON 4 OPCIONES')
        t = await pag.evaluate("""() => [['1', listaTarjetasEntrenamiento, opcionesEntrenamiento], ['4', listaTarjetasPrivacidadPrimaria, opcionesPrivacidadPrimaria], ['5', listaMensajesSpam, opcionesSpam],
          ['11', listaTarjetasVidaDiaria, opcionesVidaDiaria], ['15', listaTarjetasAgentes, opcionesAgentes], ['17', listaTarjetasMemoria, opcionesMemoria]].map(([n, l, o]) => ({ n: n, opciones: o.length,
          unicas: new Set(o.map(x => x.valor)).size === o.length, sinUsar: o.filter(x => l.filter(c => c.categoria === x.valor).length < 2).map(x => x.valor), huerfanas: l.filter(c => !o.some(x => x.valor === c.categoria)).length,
          maxCat: Math.max(...o.map(x => l.filter(c => c.categoria === x.valor).length)) / l.length })) """)
        prueba('las 6 actividades tienen 4 opciones distintas', all(x['opciones'] == 4 and x['unicas'] for x in t), t)
        prueba('cada opción tiene al menos 2 tarjetas (ninguna es «de relleno»)', all(not x['sinUsar'] for x in t), [x for x in t if x['sinUsar']])
        prueba('ninguna tarjeta tiene una categoría que no sea una de las opciones', all(x['huerfanas'] == 0 for x in t))
        prueba('ninguna opción reúne más del 40 % de las tarjetas', all(x['maxCat'] <= 0.40 for x in t), [(x['n'], round(x['maxCat'], 2)) for x in t])
        pos = {}
        for n in ('1', '5', '15'):
            cuenta = [0, 0, 0, 0]
            for _ in range(60):
                posc = await pag.evaluate("(n) => { reiniciadoresMision[Number(n)](); return [...document.querySelectorAll('#juego-mision-' + n + ' [data-valor]')].map(b => b.dataset.valor)[0]; }", n)
                cuenta[['animal', 'spam', 'chatbot'].index(posc) if posc in ('animal', 'spam', 'chatbot') else 3] += 1
            pos[n] = cuenta
        prueba('el orden de los botones se baraja (la primera opción no es siempre la misma)', all(max(c) < 60 for c in pos.values()), pos)
        print('\n7. TEORÍA VISIBLE (auditoría C-07, P-10): 120 palabras o menos y frases de 20 palabras de media o menos')
        teoria = await pag.evaluate("""() => listaMisiones.map(m => { const d = new DOMParser().parseFromString('<div>' + m.explicacion + '</div>', 'text/html').body.firstChild;
          d.querySelectorAll('details.quiero-saber-mas').forEach(x => x.remove()); const t = d.textContent.replace(/\s+/g, ' ').trim();
          const p = t.split(' ').filter(Boolean).length, f = t.split(/[.!?:]+/).filter(x => x.trim()).length; return { n: m.numero, palabras: p, media: p / Math.max(1, f) }; })""")
        # Excepción decidida a propósito (consolidación de auditorías, pregunta 10): la misión 8 lleva la precisión legal de la edad de consentimiento en el texto visible (hasta 145 palabras y 30 de media por frase)
        excepciones = {8: 145, 15: 135, 21: 135, 32: 130, 39: 125}   # decididas a propósito (consolidación de auditorías, preguntas 10 y 12)
        largas = [(x['n'], x['palabras']) for x in teoria if x['palabras'] > excepciones.get(x['n'], 120)]
        frases = [(x['n'], round(x['media'], 1)) for x in teoria if x['media'] > (30 if x['n'] == 8 else 20)]
        prueba('ninguna misión pasa de 120 palabras visibles, salvo la 8, 15, 21, 32 y 39 con su tope propio; lo demás va en «Quiero saber más»', not largas, largas)
        prueba('la media de palabras por frase de la teoría visible no pasa de 20 en ninguna misión', not frases, frases)
        print('\n8. ALTERNATIVA A :has() PARA NAVEGADORES ANTIGUOS (examen de bloque)')
        await pag.evaluate("() => { abrirExamenDeBloque(1, 31); }"); await pag.wait_for_selector('#contenido-examen-bloque fieldset')
        primera = pag.locator('.examen-opcion').first
        antes = await primera.evaluate("e => e.classList.contains('marcada')")
        await primera.click(); await pag.wait_for_timeout(120)
        despues = await primera.evaluate("e => e.classList.contains('marcada')")
        otras = await pag.evaluate("() => [...document.querySelectorAll('.examen-opcion')].slice(1, 4).every(e => !e.classList.contains('marcada'))")
        prueba('al elegir una opción se marca con una clase (sin depender de :has())', not antes and despues and otras, (antes, despues, otras))
        await pag.locator('.examen-opcion').nth(1).click(); await pag.wait_for_timeout(120)
        cambio = await pag.evaluate("() => [...document.querySelectorAll('.examen-opcion')].slice(0, 2).map(e => e.classList.contains('marcada'))")
        prueba('al cambiar de opción la marca pasa a la nueva', cambio == [False, True], cambio)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
