"""Pruebas de la lógica de las herramientas de Byte: detector de datos personales, mejorador de instrucciones, comprobador de bulos y repaso."""
import asyncio, json
from comun import *

# Devuelve los datos personales detectados en un texto, con el formato «tipo|texto».
async def tipos(pag, texto):
    return await pag.evaluate("(t) => detectarDatosPersonales(t).map(d => d.tipo + '|' + d.texto)", texto)

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch(); contexto, pag, errores_pagina = await abrir(nav, estado())

        print('\n1. DETECTOR DE DATOS PERSONALES')
        ejemplo = await pag.evaluate("EJEMPLO_DE_DATOS")
        t = await tipos(pag, ejemplo); nombres = sorted(set(x.split('|')[0] for x in t))
        prueba('el texto de ejemplo detecta nombre, dirección, teléfono, correo, centro, edad y DNI', nombres == ['centro', 'correo', 'direccion', 'dni', 'edad', 'nombre', 'telefono'], t)
        segura = await pag.evaluate("(t) => crearVersionSegura(t, detectarDatosPersonales(t))", ejemplo)
        for dato in ['Lucía Pérez', '612 345 678', 'lucia.perez@correo.com', 'San José', '12345678Z', 'Calle Mayor 12']:
            prueba(f'la versión segura ya no contiene «{dato}»', dato not in segura, segura[:100])
        prueba('la versión segura conserva el resto del texto', segura.startswith('Hola, ') and 'Estudio en el' in segura, segura[:80])
        casos = {
            'tarjeta': ['pago con 4111 1111 1111 1111 gracias', '4111111111111111'], 'iban': ['mi cuenta ES91 2100 0418 4502 0005 1332'],
            'dni': ['12345678Z', 'mi nie es X1234567L'], 'telefono': ['612345678', 'llama al 612 345 678', '+34 612 345 678', '612-34-56-78', '912345678'],
            'correo': ['escribeme a ana_lopez99@gmail.com ya'], 'direccion': ['Calle Mayor 12', 'Avenida de la Constitución, 5', 'vivo en la Plaza Mayor 3', 'CP 28013', 'código postal 28013'],
            'nombre': ['Me llamo Lucía Pérez', 'Soy Pablo', 'mi nombre es Ana María López'], 'nacimiento': ['nací el 12 de mayo de 2012', 'nací el 12/05/2012'],
            'centro': ['colegio San José', 'IES Cervantes', 'el instituto Miguel de Cervantes'], 'usuario': ['sigueme en @lucia_12 porfa'], 'ip': ['mi ip es 192.168.1.10'],
            'contrasena': ['mi contraseña es hola123', 'password: abc12345'], 'edad': ['tengo 12 años'], 'matricula': ['mi coche 1234 BCD'], 'ubicacion': ['vivo en Madrid cerca del parque', '40.4168, -3.7038 es donde estoy'.replace('40.4168, -3.7038', '40.41680, -3.70380')],
        }
        for tipo, textos in casos.items():
            for texto in textos:
                prueba(f'«{texto[:38]}» → {tipo}', any(x.startswith(tipo + '|') for x in await tipos(pag, texto)), await tipos(pag, texto))
        print('   (y lo que NO debe marcar)')
        for texto in ['En 2024 saqué un 9,5 en mates', 'Quiero que me expliques la fotosíntesis en 5 frases para un chico de 12 años', 'En la plaza hay 5 niños jugando', 'mi instituto es genial',
                      'soy muy alto', 'el resultado es 1234567890', 'tarjeta 1234 5678 9012 3456', 'la versión 1.2.3.4 ya está', 'IP 999.1.1.1', 'me llamo así porque sí', 'voy a las 6 de la tarde',
                      'tengo 3 perros', 'hay 4 gatos en la calle', 'mi nota media es 8,75 este año']:
            prueba(f'«{texto[:44]}» no marca nada', await tipos(pag, texto) == [], await tipos(pag, texto))
        r = await tipos(pag, 'vivo en Calle Mayor 12')
        prueba('«vivo en Calle Mayor 12» se marca una sola vez, como dirección', len(r) == 1 and r[0].startswith('direccion|'), r)
        r = await tipos(pag, 'mi tarjeta 4111 1111 1111 1111')
        prueba('una tarjeta no se marca además como teléfono', [x.split('|')[0] for x in r] == ['tarjeta'], r)
        r = await tipos(pag, 'ana@correo.com y @ana_12')
        prueba('el usuario de una red no se confunde con el dominio del correo', sorted(x.split('|')[0] for x in r) == ['correo', 'usuario'], r)
        resultado = await pag.evaluate("""() => { const pruebas = ['a'.repeat(3000), '1 '.repeat(1500), 'Calle '.repeat(500), 'Soy '.repeat(700), '@'.repeat(3000), '6'.repeat(3000), 'colegio '.repeat(375), 'tengo 1 '.repeat(375), 'x@'.repeat(1500), '1.'.repeat(1500)];
          const t0 = performance.now(); pruebas.forEach(p => detectarDatosPersonales(p)); return Math.round(performance.now() - t0); }""")
        prueba('textos largos o raros se revisan rápido (sin bloquear la página)', resultado < 1500, f'{resultado} ms')
        prueba('un texto vacío no da error', await tipos(pag, '') == [])

        print('\n2. MEJORADOR DE PROMPTS')
        r = await pag.evaluate("() => { const a = analizarInstruccion('explícame la fotosíntesis'); return { puntos: a.puntos, avisos: a.avisos, mejorado: a.mejorado, ok: a.resultados.filter(x => x.cumple).map(x => x.criterio.id) }; }")
        prueba('«explícame la fotosíntesis» solo dice qué quiere (1 de 5) y avisa de que es corto', r['puntos'] == 1 and r['ok'] == ['objetivo'] and any('corto' in a for a in r['avisos']), r)
        prueba('el prompt mejorado añade papel, público, formato y tono entre corchetes', all(x in r['mejorado'] for x in ['Actúa como [', 'Es para [', 'Respóndeme en [', 'Usa un tono [']) and 'explícame la fotosíntesis' in r['mejorado'], r['mejorado'])
        bueno = 'Actúa como un profesor paciente. Explícame la fotosíntesis para un chico de 12 años en 5 frases y con un ejemplo, sin palabras difíciles.'
        r = await pag.evaluate("(t) => { const a = analizarInstruccion(t); return { puntos: a.puntos, mejorado: a.mejorado, avisos: a.avisos }; }", bueno)
        prueba('un prompt completo saca 5 de 5 y no se reescribe', r['puntos'] == 5 and r['mejorado'] == bueno and r['avisos'] == [], r)
        r = await pag.evaluate("analizarInstruccion('hazme los deberes de mates').avisos")
        prueba('si pide que le hagan los deberes, avisa de que así no se aprende', any('deberes' in a for a in r), r)
        r = await pag.evaluate("analizarInstruccion('cuéntame algo de eso').avisos")
        prueba('detecta palabras vagas («algo», «eso»)', any('vagas' in a for a in r), r)
        r = await pag.evaluate("analizarInstruccion('Me llamo Lucía Pérez y mi correo es lucia@correo.com, explícame la fotosíntesis').avisos")
        prueba('si el prompt lleva datos personales, avisa de quitarlos', any('datos personales' in a for a in r), r)
        r = await pag.evaluate("[analizarInstruccion('').puntos, analizarInstruccion('   ').puntos, analizarInstruccion('???').puntos]")
        prueba('textos vacíos o raros no dan error y puntúan 0', r == [0, 0, 0], r)

        print('\n3. COMPROBADOR DE BULOS')
        ejemplo = await pag.evaluate("EJEMPLO_DE_BULO")
        r = await pag.evaluate("(t) => buscarSenalesDeBulo(t).map(s => s.nombre)", ejemplo)
        prueba('el mensaje de ejemplo tiene al menos 5 señales de alarma', len(r) >= 5, r)
        r = await pag.evaluate("buscarSenalesDeBulo('El Ayuntamiento ha abierto la biblioteca esta mañana, según informa el periódico local en https://ejemplo.es/noticia').length")
        prueba('una noticia con fuente y tono normal no tiene señales', r == 0, r)
        r = await pag.evaluate("[valorarBulo(['si','si','no','no','si','si'], 0).color, valorarBulo(['no','no','si','si','no','no'], 0).color, valorarBulo(['si','no','no','no','si','si'], 0).color, valorarBulo(['no-se','no-se','no-se','no-se','no-se','no-se'], 0).color, valorarBulo(['si','si','no','no','si','na'], 0).color, valorarBulo(['si','si','no','no','si','si'], 4).color]")
        prueba('el semáforo: todo bien → verde, todo mal → rojo, una duda → ámbar, todo dudas → rojo, «no lleva foto» no penaliza, muchas señales del texto lo empeoran', r == ['verde', 'rojo', 'ambar', 'rojo', 'verde', 'ambar'], r)

        print('\n4. REPASO')
        r = await pag.evaluate("""() => { const malos = []; const unicas = new Set();
          listaGlosario.forEach(e => { unicas.add(identificadorDeTermino(e)); const q = crearPreguntaDeRepaso(e); const plano = ' ' + normalizarTexto(q.enunciado) + ' ';
            e.alias.concat([normalizarTexto(nombreCortoDeTermino(e))]).forEach(a => { if (plano.indexOf(' ' + a + ' ') >= 0) malos.push(e.termino + ' deja ver «' + a + '»'); }); });
          return { total: listaGlosario.length, unicas: unicas.size, malos: malos.slice(0, 5) }; }""")
        prueba(f'en las {CIFRAS['terminos']} preguntas el enunciado no regala el nombre del término', r['total'] == CIFRAS['terminos'] and r['unicas'] == CIFRAS['terminos'] and not r['malos'], r)
        r = await pag.evaluate("""() => { let malas = 0; for (let i = 0; i < 300; i++) { const e = listaGlosario[i % listaGlosario.length]; const q = crearPreguntaDeRepaso(e);
          if (q.opciones.length !== 3 || new Set(q.opciones).size !== 3 || q.opciones.indexOf(e) < 0) malas++; } return malas; }""")
        prueba('300 preguntas: siempre 3 opciones distintas y una es la correcta', r == 0, r)
        r = await pag.evaluate("""() => { const q = crearPreguntaDeRepaso(listaGlosario.find(e => e.termino.startsWith('Prompt'))); return q.enunciado; }""")
        prueba('el enunciado de «Prompt» tapa el nombre', '«…»' in r or 'Prompt' not in r, r)
        r = await pag.evaluate("""() => { estadoJuego.repaso = {}; const fallado = listaGlosario[3], dominado = listaGlosario[4], nuevo = listaGlosario[5];
          estadoJuego.repaso[identificadorDeTermino(fallado)] = { a: 0, f: 3, u: fechaLocalIso() }; estadoJuego.repaso[identificadorDeTermino(dominado)] = { a: 3, f: 0, u: fechaLocalIso() };
          const n = { f: 0, d: 0, n: 0 }; for (let i = 0; i < 600; i++) { const el = elegirTerminosDeRepaso(5); if (el.indexOf(fallado) >= 0) n.f++; if (el.indexOf(dominado) >= 0) n.d++; if (el.indexOf(nuevo) >= 0) n.n++; }
          return n; }""")
        prueba('el término fallado sale más que uno nuevo, y uno dominado sale menos', r['f'] > r['n'] > r['d'], r)
        r = await pag.evaluate("() => { const t = elegirTerminosDeRepaso(5); return new Set(t).size === 5 && elegirTerminosDeRepaso(99).length === " + str(CIFRAS['terminos']) + "; }")
        prueba('nunca repite términos en una ronda', r is True)
        r = await pag.evaluate("""() => { estadoJuego.repaso = {}; const e = listaGlosario[0]; registrarRepaso(e, true); registrarRepaso(e, true); const a = cantidadDeTerminosDominados(); registrarRepaso(e, false); const b = cantidadDeTerminosDominados(); const reg = estadoJuego.repaso[identificadorDeTermino(e)];
          return { a, b, fallos: reg.f, seguidos: reg.a, dia: /^\\d{4}-\\d{2}-\\d{2}$/.test(reg.u) }; }""")
        prueba('2 aciertos seguidos = dominado; un fallo lo quita y cuenta el fallo', r == {'a': 1, 'b': 0, 'fallos': 1, 'seguidos': 0, 'dia': True}, r)
        r = await pag.evaluate("""() => normalizarRepaso({ 'prompt-instruccion': { a: 500, f: -3, u: 'x' }, 'algoritmo': { a: 2, f: 1, u: '2026-12-04' }, 'hack': { a: 1 }, '__proto__': { a: 1 }, 'bulo': 'texto', 'sesgo': null, 'spam': { a: '7', f: 'x', u: '2026-13-99<script>' } })""")
        prueba('el repaso guardado se sanea: se descartan claves ajenas y los números se acotan', r.get('prompt-instruccion') == {'a': 99, 'f': 0, 'u': ''} and r.get('algoritmo') == {'a': 2, 'f': 1, 'u': '2026-12-04'} and 'hack' not in r and 'bulo' not in r and 'sesgo' not in r and r.get('spam', {}).get('u') == '', r)
        r = await pag.evaluate("[normalizarRepaso(null), normalizarRepaso([1,2]), normalizarRepaso('x'), normalizarRepaso(5)].map(x => Object.keys(x).length)")
        prueba('si el repaso guardado no es un objeto, queda vacío', r == [0, 0, 0, 0], r)
        prueba('sin errores de JavaScript', not errores_pagina, errores_pagina)
        await contexto.close(); await nav.close()
asyncio.run(principal()); resumen()
