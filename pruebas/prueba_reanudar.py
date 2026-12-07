"""Reanudar actividades interrumpidas (P-17, D-37 y D-38) y reglas R-01 a R-05: el avance se guarda en el perfil, se retoma tras recargar,
se borra al terminar, los perfiles antiguos siguen valiendo y los datos manipulados no se aceptan ni contaminan nada."""
import asyncio, json
from comun import *

async def jugar_y_abrir(pag, numero):
    await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(250)
    await pag.click(f'[data-accion="ir-mision"][data-numero="{numero}"]'); await pag.wait_for_selector(f'#juego-mision-{numero} .afirmacion')

async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        print('\n1. SE GUARDA Y SE RETOMA TRAS RECARGAR')
        contexto, pag, errores = await abrir(nav, estado(0))
        await pag.click('[data-accion="ir-mision"][data-numero="3"]'); await pag.wait_for_selector('#juego-mision-3 .afirmacion')
        await pag.locator('#juego-mision-3 .afirmacion[data-correcta="si"]').click()
        await pag.locator('#juego-mision-3 .zona-siguiente .boton-primario').click(); await pag.wait_for_timeout(200)
        contador = await pag.locator('#juego-mision-3 .contador-tarjeta').inner_text()
        prueba('tras pasar de ronda se ve «Ronda 2 de 3»', 'Ronda 2 de 3' in contador, contador)
        guardado = await pag.evaluate("() => JSON.parse(localStorage.getItem('chispa-ia-perfiles-v3')).perfiles[0].actividadEnCurso")
        prueba('el avance queda guardado en el perfil (misión 3, ronda 1, 1 acierto)', bool(guardado) and guardado['mision'] == 3 and guardado['indice'] == 1 and guardado['aciertos'] == 1, guardado)
        prueba('la clave de almacenamiento sigue siendo chispa-ia-perfiles-v3 (R-01)', await pag.evaluate("() => localStorage.getItem('chispa-ia-perfiles-v3') !== null"))
        await pag.reload(); await jugar_y_abrir(pag, 3)
        contador = await pag.locator('#juego-mision-3 .contador-tarjeta').inner_text()
        prueba('tras recargar se retoma en la ronda 2 y no desde la 1', 'Ronda 2 de 3' in contador, contador)
        await pag.locator('#juego-mision-3 .afirmacion[data-correcta="si"]').click()
        await pag.locator('#juego-mision-3 .zona-siguiente .boton-primario').click(); await pag.wait_for_timeout(200)
        await pag.locator('#juego-mision-3 .afirmacion[data-correcta="si"]').click()
        await pag.locator('#juego-mision-3 .zona-siguiente .boton-primario').click(); await pag.wait_for_timeout(300)
        final = await pag.evaluate("() => ({ avance: estadoJuego.actividadEnCurso, hecha: estadoJuego.completadas[2], estrellas: estadoJuego.estrellasPorMision[2] })")
        prueba('al terminar la actividad el avance se borra y la misión queda completada', final['avance'] is None and final['hecha'] is True, final)
        prueba('sin errores de página', not errores, errores)
        await contexto.close()

        print('\n2. PERFIL ANTIGUO SIN EL CAMPO (R-03) Y COPIA DE SEGURIDAD')
        contexto, pag, errores = await abrir(nav, estado())
        v = await pag.evaluate("() => ({ avance: estadoJuego.actividadEnCurso, perfiles: almacen.perfiles.length })")
        prueba('un perfil guardado sin «actividadEnCurso» carga con valor vacío', v['avance'] is None and v['perfiles'] == 1, v)
        await pag.evaluate("() => registrarActividadEnCurso({ mision: 3, indice: 1, aciertos: 1, semilla: 7, fallosSeguidos: 0 })")
        copia = await pag.evaluate("() => JSON.parse(JSON.stringify(almacen.perfiles))")
        prueba('el avance a medias entra en la copia de seguridad (decisión D-38)', copia[0]['actividadEnCurso']['mision'] == 3, copia[0].get('actividadEnCurso'))
        prueba('sin errores de página', not errores, errores)
        await contexto.close()

        print('\n3. DATOS MANIPULADOS (R-02 y R-04)')
        contexto, pag, errores = await abrir(nav, estado())
        casos = {
            'misión como texto peligroso': {'mision': '__proto__', 'indice': 1, 'aciertos': 0, 'dia': '2099-01-01'},
            'ronda enorme': {'mision': 3, 'indice': 1e9, 'aciertos': 0, 'dia': '2099-01-01'},
            'ronda como texto': {'mision': 3, 'indice': 'x', 'aciertos': 0, 'dia': '2099-01-01'},
            'más aciertos que rondas': {'mision': 3, 'indice': 1, 'aciertos': 5, 'dia': '2099-01-01'},
            'día enorme': {'mision': 3, 'indice': 1, 'aciertos': 1, 'dia': 'x' * 100000},
            'misión fuera de rango': {'mision': 999, 'indice': 1, 'aciertos': 1, 'dia': '2099-01-01'},
            'una lista': [3, 1, 1],
            'un número': 12345,
            'texto enorme': 'A' * 100000,
        }
        for nombre, valor in casos.items():
            r = await pag.evaluate("(v) => { const p = normalizarPerfil({ nombre: 'Eva', actividadEnCurso: v }); return p ? p.actividadEnCurso : 'perfil-nulo'; }", valor)
            prueba(f'se rechaza: {nombre}', r is None, r)
        r = await pag.evaluate("""() => { const p = normalizarPerfil(JSON.parse('{"nombre":"Eva","actividadEnCurso":{"mision":3,"indice":1,"aciertos":1,"dia":"2099-01-01","semilla":5,"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":2}}}}'));
          return { avance: p.actividadEnCurso, contaminado: ({}).polluted !== undefined, claves: Object.keys(p.actividadEnCurso || {}) }; }""")
        prueba('un avance válido con claves peligrosas se acepta solo con sus campos y no contamina Object.prototype', r['avance'] is not None and not r['contaminado'] and set(r['claves']) == {'mision', 'indice', 'aciertos', 'semilla', 'fallosSeguidos', 'dia'}, r)
        caducado = await pag.evaluate("""() => { estadoJuego.actividadEnCurso = { mision: 3, indice: 1, aciertos: 1, semilla: 1, fallosSeguidos: 0, dia: '2000-01-01' };
          return { leido: leerActividadEnCurso(3), despues: estadoJuego.actividadEnCurso }; }""")
        prueba('un avance de un día anterior no se retoma y se borra', caducado['leido'] is None and caducado['despues'] is None, caducado)
        otra = await pag.evaluate("""() => { registrarActividadEnCurso({ mision: 7, indice: 1, aciertos: 1, semilla: 1, fallosSeguidos: 0 }); return leerActividadEnCurso(3); }""")
        prueba('el avance de otra misión no se aplica a esta', otra is None, otra)
        prueba('sin errores de página', not errores, errores)
        await contexto.close(); await nav.close()
    resumen()

asyncio.run(principal())
