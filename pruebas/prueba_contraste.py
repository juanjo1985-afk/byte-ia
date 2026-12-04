"""Mide el contraste del texto (WCAG: 4,5:1, o 3:1 en texto grande) en los dos temas y en las pantallas, ventanas y herramientas principales."""
import asyncio
from playwright.async_api import async_playwright
from comun import *
ESTADO = "() => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify({version:3, ajustes:{desbloquearTodo:true}, perfiles:[{id:'p1', nombre:'Lucía', avatar:'astronauta', estrellasPorMision:[3,2,3,3,3,1,0,0,0,0,0,0,0,0], completadas:[true,true,true,true,true,true,false,false,false,false,false,false,false,false], racha:{ultimoDia:new Date().toISOString().slice(0,10), dias:4, mejor:6}}]}))"
total=0
# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    global total
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        for tema in ['oscuro','claro']:
            contexto = await nav.new_context(viewport={'width':390,'height':844}, color_scheme='dark' if tema=='oscuro' else 'light'); pag = await contexto.new_page()
            await pag.goto(URL); await pag.evaluate(ESTADO); await pag.reload(); await pag.evaluate(f"aplicarTema('{tema}', false)")
            malos={}
            # Mide los contrastes de la pantalla actual y los anota con su nombre.
            async def medir(nombre):
                d = await pag.evaluate(JS_CONTRASTE)
                for k,v in d.items(): malos.setdefault(k, set()).add(nombre)
            await medir('perfiles')
            await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(300); await medir('mapa')
            for n in [1,3,5,7,9,10,12,13,14]:
                await pag.evaluate(f"irAMision({n})"); await pag.wait_for_timeout(150)
                await pag.click(f'#vista-mision-{n} summary') if await pag.locator(f'#vista-mision-{n} summary').count() else None
                await medir(f'misión {n}'); await pag.evaluate("irAlMapa()")
            await pag.click('[data-accion="ir-reto"]'); await medir('reto'); await pag.click('#vista-reto [data-accion="ir-mapa"]')
            for boton in ['Glosario','Ajustes','Compartir']:
                await pag.click(f'#heroe-jugador button:has-text("{boton}")'); await pag.wait_for_timeout(200); await medir(boton); await pag.keyboard.press('Escape')
            await pag.click('#heroe-jugador button:has-text("Mi avatar")'); await pag.wait_for_timeout(200); await pag.locator('#editor-avatar-dialogo summary').click(); await pag.locator('#editor-avatar-dialogo .aspecto-opcion').nth(5).click(force=True); await medir('Mi avatar'); await pag.keyboard.press('Escape')
            await pag.evaluate("abrirHerramientas('datos')"); await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")'); await medir('Herramientas: datos')
            await pag.evaluate("abrirHerramientas('prompts')"); await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")'); await medir('Herramientas: prompts')
            await pag.evaluate("abrirHerramientas('bulos')"); await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
            for i, v in enumerate(['no', 'no', 'si', 'si', 'no', 'no']): await pag.check(f'input[name="bulo-{i}"][value="{v}"]')
            await pag.click('#panel-herramienta button:has-text("Ver el semáforo")'); await medir('Herramientas: bulos')
            await pag.evaluate("abrirHerramientas('repaso')"); await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
            m = await pag.evaluate("() => [...document.querySelectorAll('.opcion-repaso')].map(b => b.textContent).find(t => t !== nombreCortoDeTermino(rondaDeRepaso.preguntas[0].entrada))")
            await pag.locator('.opcion-repaso', has_text=m).first.click(); await medir('Herramientas: repaso'); await pag.keyboard.press('Escape')
            await pag.click('.pie-pagina [data-accion="abrir-privacidad"]'); await medir('Privacidad'); await pag.keyboard.press('Escape')
            await pag.evaluate("irAMision(9)"); await pag.click('#vista-mision-9 summary'); await pag.locator('#vista-mision-9 .lista-recursos a', has_text='Teachable').first.click(); await pag.wait_for_selector('#ventana-salida[open]'); await medir('Aviso de salida'); await pag.keyboard.press('Escape'); await pag.evaluate("irAlMapa()")
            await pag.click('#asistente-orbe', force=True); await pag.fill('#chat-campo','que es chatgpt'); await pag.keyboard.press('Enter'); await pag.wait_for_timeout(800); await medir('chat')
            print(f'--- TEMA {tema.upper()} ---')
            if not malos: print('   todos los textos cumplen')
            for k,v in sorted(malos.items()): print('  ', k, '→', sorted(v)[:4]); total+=1
            await contexto.close()
        await nav.close()
asyncio.run(principal())
print('Elementos con contraste insuficiente:', total)
