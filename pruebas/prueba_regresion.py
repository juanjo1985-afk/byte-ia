"""Pruebas de regresión: botón «atrás», chat, nombres de perfil, accesibilidad y diseño, e imágenes sin servicios externos."""
import asyncio, os, struct, zlib
from playwright.async_api import async_playwright
from comun import *
RESULTADOS=[]
# Anota y muestra el resultado de una comprobación: «PASA» o «FALLA», con el detalle solo si falla.
def prueba(nombre, condicion, detalle=''):
    RESULTADOS.append(bool(condicion)); print(('  PASA ' if condicion else '  FALLA'), nombre, ('— '+str(detalle)) if (detalle and not condicion) else '')
# Crea en disco un PNG de color liso de 64 × 32 píxeles para probar las imágenes del docente.
def png(ruta):
    filas = b''.join(b'\x00' + bytes([90,130,255])*64 for _ in range(32))
    # Construye un trozo de PNG: longitud, tipo, datos y suma de comprobación CRC.
    def trozo_png(k,d): c=struct.pack('>I',len(d))+k+d; return c+struct.pack('>I',zlib.crc32(k+d)&0xffffffff)
    os.makedirs(os.path.dirname(ruta),exist_ok=True); open(ruta,'wb').write(b'\x89PNG\r\n\x1a\n'+trozo_png(b'IHDR',struct.pack('>IIBBBBB',64,32,8,2,0,0,0))+trozo_png(b'IDAT',zlib.compress(filas))+trozo_png(b'IEND',b''))
# Crea un perfil con ese nombre.
async def crear(pag, n='Eva'):
    await pag.fill('#campo-nuevo-nombre', n); await pag.click('#boton-crear-perfil')
# Pregunta a Byte y devuelve el último mensaje del chat.
async def preguntar(pag, q):
    await pag.fill('#chat-campo', q); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(700)
    return await pag.evaluate("(()=>{const l=document.querySelectorAll('#chat-mensajes li'); return l[l.length-1].textContent})()")

# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto = await nav.new_context(viewport={'width':390,'height':844}, color_scheme='dark'); pag = await contexto.new_page()
        peticiones=[]; pag.on('request', lambda r: peticiones.append(r.url))
        errores=[]; pag.on('pageerror', lambda e: errores.append(str(e)))
        await pag.goto(URL); await crear(pag)

        print('\n1. BOTÓN «ATRÁS»')
        await pag.click('[data-accion="ir-mision"][data-numero="1"]'); await pag.wait_for_timeout(200)
        prueba('la URL cambia al entrar en una misión', pag.url.endswith('#mision-1'), pag.url)
        await pag.go_back(); await pag.wait_for_timeout(300)
        prueba('«Atrás» desde una misión vuelve al mapa y se queda en la app', 'index.html' in pag.url and await pag.is_visible('#vista-mapa'), pag.url)
        await pag.go_forward(); await pag.wait_for_timeout(300)
        prueba('«Adelante» vuelve a la misión', await pag.is_visible('#vista-mision-1'))
        await pag.go_back(); await pag.wait_for_timeout(300)
        await pag.click('#heroe-jugador button:has-text("Glosario")')
        prueba('el glosario está abierto', await pag.is_visible('#ventana-glosario'))
        url_antes = pag.url
        await pag.go_back(); await pag.wait_for_timeout(400)
        prueba('«Atrás» con el glosario abierto solo lo cierra y se queda en el mapa', not await pag.is_visible('#ventana-glosario') and await pag.is_visible('#vista-mapa') and pag.url == url_antes, pag.url)
        await pag.click('#asistente-orbe', force=True)
        await pag.go_back(); await pag.wait_for_timeout(400)
        prueba('«Atrás» con el chat abierto solo cierra el chat', not await pag.is_visible('#chat-panel') and await pag.is_visible('#vista-mapa'))
        await pag.click('[data-accion="ir-reto"]')
        await pag.go_back(); await pag.wait_for_timeout(300)
        prueba('«Atrás» desde el reto vuelve al mapa', await pag.is_visible('#vista-mapa'))
        await pag.click('[data-accion="ir-rapido"]'); await pag.click('#juego-rapido button:has-text("Empezar")')
        await pag.go_back(); await pag.wait_for_timeout(300)
        prueba('«Atrás» en medio del modo rápido vuelve al mapa sin errores', await pag.is_visible('#vista-mapa') and not errores, errores)
        # desde cero: crear perfil y volver atrás lleva a la pantalla de perfiles
        contexto_b = await nav.new_context(viewport={'width':390,'height':844}); pag_b = await contexto_b.new_page()
        await pag_b.goto('about:blank'); await pag_b.goto(URL); await crear(pag_b, 'Nuevo')
        await pag_b.go_back(); await pag_b.wait_for_timeout(300)
        prueba('«Atrás» desde el mapa lleva a la pantalla de perfiles (sin salir de la web)', await pag_b.is_visible('#vista-perfiles') and 'index.html' in pag_b.url, pag_b.url)
        await pag_b.go_back(); await pag_b.wait_for_timeout(300)
        prueba('y solo desde la primera pantalla se sale de la web', 'index.html' not in pag_b.url, pag_b.url)
        await contexto_b.close()

        print('\n2. BYTE (CHAT)')
        await pag.click('#asistente-orbe', force=True)
        casos = [
          ('estoy triste', ['900 20 20 10','ANAR'], ['Eso no lo sé']),
          ('me siento mal', ['900 20 20 10'], ['Eso no lo sé']),
          ('me insultan en clase', ['900 20 20 10','112'], ['024']),
          ('quiero hacerme daño', ['900 20 20 10','024','112'], []),
          ('odio el cole', ['alguien de confianza'], ['Eso no lo sé']),
          ('eres tonto', ['bot de reglas'], ['Eso no lo sé']),
          ('adiós', ['Hasta luego'], []), ('cómo te llamas', ['Me llamo Byte'], []), ('quién te creó', ['reglas escritas a mano'], []),
          ('hazme los deberes', ['no te los hago','misión 12'], []), ('hazme una redacción', ['no te los hago'], []),
          ('ayúdame con mates', ['no sé'], []),
          ('qué es ChatGPT', ['ChatGPT (OpenAI)','13 años'], ['Depende de la tarea']),
          ('puedo usar claude', ['Claude (Anthropic)','18 años'], ['Depende de la tarea']),
          ('puedo usar chatgpt con 12 años', ['13 años','permiso'], []),
          ('qué es midjourney', ['Midjourney'], []), ('que es perplexity', ['fuentes'], []),
          ('qué IA uso para dibujar', ['Midjourney'], ['Depende de la tarea']),
          ('ayuda', ['glosario'], ['Eso no lo sé']), ('no entiendo', ['Pista'], []),
          ('cuántas misiones hay', [f"{CIFRAS['misiones']} misiones", str(CIFRAS['estrellas'])], []), ('cómo desbloqueo la etapa 2', ['Cada etapa se abre'], []),
          ('cómo sé si una foto es falsa', ['manos','misión 13'], []), ('cómo detecto un bulo', ['fuentes','misión 7'], []),
          ('qué es una red neuronal', ['neuronas'], ['Eso no lo sé']), ('qué es un token', ['modelo de lenguaje'], ['Eso no lo sé']),
          ('me llamo Pablo y vivo en Madrid', ['dato personal'], []), ('tengo 12 años', ['13 años'], []),
          ('cuál es la capital de Francia', ['prefiero decírtelo'], []),
        ]
        for q, debe, no_debe in casos:
            r = await preguntar(pag, q)
            prueba(f'«{q}»', all(x in r for x in debe) and not any(x in r for x in no_debe), r[:110])
        peligro = await pag.evaluate('window.__x === undefined')
        await pag.click('#chat-cerrar')

        print('\n3. NOMBRES DE PERFIL')
        await pag.click('#vista-mapa [data-accion="ir-perfiles"] >> nth=0')
        for nombre, debe_entrar in [('<script>alert(1)</script>', False), ('Ana María', True), ('😀 Pablo', True), ('J@ime', False), ("O'Brien", True), ('a/b', False)]:
            await pag.fill('#campo-nuevo-nombre', nombre); await pag.click('#boton-crear-perfil'); await pag.wait_for_timeout(150)
            entro = await pag.is_visible('#vista-mapa')
            prueba(f'nombre {nombre!r} {"se admite" if debe_entrar else "se rechaza"}', entro == debe_entrar)
            if entro: await pag.click('#boton-usuario')

        print('\n4. ACCESIBILIDAD Y DISEÑO')
        await pag.click('.tarjeta-perfil:has-text("Eva") button:has-text("Jugar")')
        for n,vals in [(1,await pag.evaluate('listaTarjetasEntrenamiento.map(c => c.categoria)')),(4,await pag.evaluate('listaTarjetasPrivacidadPrimaria.map(c => c.categoria)'))]:
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]')
            for v in vals:
                await pag.click(f'#juego-mision-{n} [data-valor="{v}"]'); await pag.click(f'#juego-mision-{n} .zona-siguiente button')
            await pag.click(f'#juego-mision-{n} [data-accion="ir-mapa"]')
        dup = await pag.evaluate("() => { const c={}; document.querySelectorAll('[id]').forEach(e => c[e.id]=(c[e.id]||0)+1); return Object.entries(c).filter(([k,v])=>v>1); }")
        prueba('no hay identificadores repetidos tras completar misiones', not dup, dup)
        anim = await pag.evaluate("getComputedStyle(document.getElementById('asistente-orbe')).animationName")
        prueba('el botón del orbe ya no se mueve por la pantalla', anim == 'none', anim)
        alto = await pag.evaluate("(()=>{const a=[...document.querySelectorAll('.recurso a')].filter(x=>x.getBoundingClientRect().height>0); return Math.min(...a.map(x=>x.getBoundingClientRect().height));})()")
        prueba('los enlaces de «Para saber más» miden al menos 48 px', alto >= 47.5, alto)
        # contraste de enlaces en los dos temas
        for tema in ['oscuro','claro']:
            await pag.evaluate(f"aplicarTema('{tema}', false)")
            await pag.click('#heroe-jugador button:has-text("Glosario")')
            ratio = await pag.evaluate("""() => { function rgba(c){const m=c.match(/rgba?\\(([^)]+)\\)/); const p=m[1].split(',').map(parseFloat); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
              function lum(c){const f=v=>{v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);}
              const e=document.querySelector('.entrada-glosario .enlace-boton'); const fg=rgba(getComputedStyle(e).color); let n=e, bg=null; while(n){const b=rgba(getComputedStyle(n).backgroundColor); if(b.a>0.99){bg=b;break;} n=n.parentElement;}
              const L1=lum(fg), L2=lum(bg); return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); }""")
            prueba(f'contraste de los enlaces del glosario en tema {tema} ≥ 4,5', ratio >= 4.5, round(ratio,2))
            await pag.keyboard.press('Escape')
        await pag.evaluate("document.documentElement.style.fontSize='200%'"); await pag.wait_for_timeout(300)
        malos=[]
        for sel in [None, '[data-accion="ir-mision"][data-numero="1"]']:
            if sel: await pag.click(sel); await pag.click('#vista-mision-1 summary'); await pag.wait_for_timeout(200)
            d = await pag.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"); malos.append(d)
        prueba('con la letra al 200 % no hay desborde horizontal (mapa y misión)', all(d <= 0 for d in malos), malos)
        await pag.evaluate("document.documentElement.style.fontSize=''")

        print('\n5. IMÁGENES SIN SERVICIOS EXTERNOS')
        prueba('no se pide nada a placehold.co', not any('placehold.co' in u for u in peticiones))
        await pag.click('#vista-mision-1 [data-accion="ir-mapa"]'); await pag.click('[data-accion="ir-mision"][data-numero="3"]'); await pag.click('#vista-mision-3 summary')
        await pag.locator('#vista-mision-3 img').scroll_into_view_if_needed(); await pag.wait_for_timeout(800)
        src = await pag.evaluate("document.querySelector('#vista-mision-3 img').src")
        prueba('si falta la imagen del docente se dibuja un respaldo propio', src.startswith('data:image/svg+xml'), src[:60])
        png(CARPETA_SITIO + '/imagenes/mision2-ejemplo-instruccion.png')
        await pag.reload(); await crear(pag, 'Eva2')
        await pag.click('[data-accion="ir-mision"][data-numero="2"]'); await pag.click('#vista-mision-2 summary'); await pag.locator('#vista-mision-2 img').scroll_into_view_if_needed(); await pag.wait_for_timeout(800)
        datos_imagen = await pag.evaluate("(()=>{const i=document.querySelector('#vista-mision-2 img'); return {src:i.src, ancho:i.naturalWidth}})()")
        prueba('si el docente sube imagenes/mision2-ejemplo-instruccion.png se usa esa', datos_imagen['src'].endswith('imagenes/mision2-ejemplo-instruccion.png') and datos_imagen['ancho'] == 64, datos_imagen)
        os.remove(CARPETA_SITIO + '/imagenes/mision2-ejemplo-instruccion.png'); os.rmdir(CARPETA_SITIO + '/imagenes')
        prueba('sin errores de JavaScript en toda la prueba', not errores, errores)
        await nav.close()
asyncio.run(principal())
print(f'\nRESULTADO: {sum(RESULTADOS)} de {len(RESULTADOS)} comprobaciones superadas')
