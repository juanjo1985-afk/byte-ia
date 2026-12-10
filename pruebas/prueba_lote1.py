"""Lote 1 del plan de mejora: controles C-01 (consigna y número de opciones), C-05 (término preguntado y definido),
C-08 (cifras antiguas) y C-09 (frases que la auditoría marcó y que no deben volver)."""
import asyncio, re
from comun import *

async def principal():
    fuente = (RAIZ / 'index.html').read_text(encoding='utf-8')
    examen = (RAIZ / 'examen.html').read_text(encoding='utf-8')
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto, pag, errores = await abrir(nav, estado(0))

        print('\nC-01. LA CONSIGNA DICE EL NÚMERO REAL DE OPCIONES')
        mapa = {}
        for n in range(1, 42):
            m = re.search(r'reiniciadoresMision\[%d\] =' % n, fuente)
            if not m: continue
            trozo = fuente[m.start():m.start() + 1800]; sig = trozo.find('reiniciadoresMision[', 10)
            r = re.search(r'rondas:\s*(\w+)', trozo[:sig] if sig > 0 else trozo)
            if r: mapa[n] = r.group(1)
        datos = await pag.evaluate("""(mapa) => { const out = {}; const ev = (0, eval);
          for (const n of Object.keys(mapa)) { try { const lista = ev(mapa[n]); out[n] = { intro: listaMisiones[n - 1].introduccionActividad || '', opciones: [...new Set(lista.map(r => (r.opciones || r.afirmaciones || []).length))] }; } catch (e) { /* sin acceso */ } }
          for (let n = 1; n <= 41; n++) { if (ev('typeof laboratorioMision' + n) === 'object') { out[n] = { intro: listaMisiones[n - 1].introduccionActividad || '', opciones: [ev('laboratorioMision' + n + '.variable.opciones.length')] }; } }
          return out; }""", {str(k): v for k, v in mapa.items()})
        palabras = {2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco'}
        nombres = r'(cosas|frases|respuestas|afirmaciones|instrucciones|prompts|maneras|opciones|versiones)'   # lo que cuenta opciones; «situaciones» o «decisiones» cuentan rondas
        def desfase(intro, opciones):
            intro = intro.lower()
            citados = {k for k, w in palabras.items() if re.search(r'\b' + w + r'\s+' + nombres + r'\b', intro)}
            real_dicho = any(re.search(r'\b' + palabras[o] + r'\b', intro) for o in opciones if o in palabras)
            return bool(citados) and not (set(opciones) & citados) and not real_dicho
        malas = [(n, d['opciones'], d['intro'][:70]) for n, d in datos.items() if desfase(d['intro'], d['opciones'])]
        prueba('el control detecta la consigna antigua de la misión 3 («dos cosas» con cuatro opciones)', desfase('Byte te dice dos cosas. Una es verdad y la otra es un invento muy convincente. Toca la inventada.', [4]))
        prueba('el control detecta la consigna antigua de la misión 14 («dos instrucciones» con cuatro opciones)', desfase('Para cada tarea hay dos instrucciones. Elige la que daría mejor resultado.', [4]))
        prueba(f'las {len(datos)} misiones de elección o laboratorio no nombran un número de opciones distinto del real', not malas, malas)
        for n in (3, 7, 14, 28):
            prueba(f'misión {n}: la consigna nombra «cuatro» y las rondas tienen cuatro opciones', 'cuatro' in datos[str(n)]['intro'].lower() and datos[str(n)]['opciones'] == [4], datos[str(n)])

        print('\nC-05. TODO TÉRMINO PREGUNTADO ESTÁ DEFINIDO EN SU MISIÓN')
        texto5 = (await pag.evaluate("listaMisiones[4].explicacion")).lower()
        for termino in ('aprendizaje supervisado', 'aprendizaje no supervisado'):
            prueba(f'misión 5: «{termino}» está definido antes de la prueba rápida', termino in texto5)
        prueba('misión 5: la regla de phishing y spam está en la teoría', 'phishing' in texto5 and 'spam' in texto5 and 'haciéndose pasar por alguien' in texto5)

        print('\nC-08. CIFRAS ANTIGUAS Y ALCANCE DEL EXAMEN')
        prueba('la cabecera y el diploma no tienen cifras antiguas («de 14», «/ 42», «0 de 42»)', 'Misiones: 0 de 14' not in fuente and '0 / 42' not in fuente and '0 de 42' not in fuente and 'Misiones: 0 de 41' in fuente and '0 de 123' in fuente)
        prueba('examen.html dice qué misiones cubre y no «los mismos de las etapas de la web»', 'misiones 1 a 14' in examen and 'los mismos de las etapas' not in examen)

        print('\nC-09. FRASES QUE LA AUDITORÍA MARCÓ NO VUELVEN')
        prohibidas = ['Si tu profe lo pide', 'escribe palabra a palabra', 'solo sabría esa persona', 'Dos instrucciones, una gana', 'Una es verdad y la otra es un invento', 'Dos respuestas de una IA', 'Has ganado un móvil. Pulsa aquí en las próximas', 'dos instrucciones. Elige']
        for f in prohibidas:
            prueba(f'no aparece «{f}»', f not in fuente)
        print('\nLOTE 2. FRASES QUE LA AUDITORÍA MARCÓ COMO ABSOLUTAS O IMPRECISAS NO VUELVEN (el banco de exámenes se excluye)')
        banco = (RAIZ / 'fuente' / 'js' / 'js_datos_examenes.js').read_text(encoding='utf-8')
        marcadas = ['Cuando aciertas, Byte aprende y su barra sube', 'Con cada acierto, la precisión del modelo de Byte sube', 'Con muchos datos y de voces muy distintas, el sistema entiende a todo el mundo',
                    'Sin tu permiso, no se conecta ni toca nada', 'Las tareas distintas no se pueden repartir entre núcleos que hacen lo mismo', 'leen el texto entero a la vez',
                    'es lo que más recursos pide', 'no se puede deshacer', 'no hay vuelta atrás', 'qué no debe guardar jamás', '¿Aprende de datos o solo sigue una receta?',
                    'Un modelo predice, no «sabe»', 'Cada cálculo gasta dinero y energía', 'Un modelo cerrado solo se usa a través del servicio', 'Ninguna IA responde por sus decisiones',
                    'El resumen lleva tres errores', 'Los diez casos de prueba son siempre los mismos', 'una ficha con tus reglas, guardada una vez']
        for f in marcadas:
            prueba(f'no aparece «{f}»', fuente.count(f) - banco.count(f) == 0)
        m8 = await pag.evaluate("listaMisiones[7].explicacion")
        visible8 = m8[:m8.index('<details')]
        prueba('la nota corta de los 14 años aparece una sola vez a la vista en la misión 8 y su ampliación está en «Quiero saber más»', visible8.count('14 años') == 1 and '¿Qué significa tener 14 años?' in m8[m8.index('<details'):])

        print('\nCT-02. LAS CIFRAS DE LOS LABORATORIOS LLEVAN LA ETIQUETA DE «FICTICIAS»')
        await pag.evaluate("() => { estadoJuego.desbloquearTodo = true; almacen.ajustes.desbloquearTodo = true; irAMision(28); }"); await pag.wait_for_timeout(250)
        await pag.click('#juego-mision-28 [data-lab-opcion="a"]'); await pag.click('#juego-mision-28 [data-lab-probar]'); await pag.wait_for_timeout(250)
        prueba('el resultado del laboratorio de la misión 28 muestra «Cifras ficticias de esta simulación»', await pag.locator('#juego-mision-28 .resultado-laboratorio-ficticio').count() >= 1)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
