"""Pruebas de maquetación con una tipografía ancha forzada y varias combinaciones de tamaño de pantalla y letra (hasta el 200 %): no debe haber desbordes."""
import asyncio
from playwright.async_api import async_playwright
from comun import *
ESTRES = "<style id='estres'>:root{--fuente-titulos:'DejaVu Sans',sans-serif !important}h1,h2,.heroe-saludo,.etapa-titulos h2{font-weight:900 !important;letter-spacing:0.04em !important}</style>"
JS_DESBORDE = """() => { const a=document.documentElement.clientWidth; const m=[];
  document.querySelectorAll('body *').forEach(e => { const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
    if (r.width===0||r.height===0||cs.visibility==='hidden'||e.closest('[hidden]')||e.closest('svg')||e.closest('.confeti')||e.closest('dialog:not([open])')||e.closest('.chat-sugerencias')||e.closest('.asistente')) return;
    if (r.right>a+1||r.left<-1) m.push((e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+(e.className.baseVal||e.className).toString().split(' ')[0])+' ['+Math.round(r.left)+'→'+Math.round(r.right)+']'); });
  return {scroll: document.documentElement.scrollWidth-a, m: m.slice(0,5)}; }"""
ESTADO = "() => localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify({version:3, ajustes:{desbloquearTodo:true}, perfiles:[{id:'p1', nombre:'Maximiliano', avatar:'astronauta', estrellasPorMision:[3,3,3,3,3,3,3,3,3,3,3,3,3,3], completadas:[true,true,true,true,true,true,true,true,true,true,true,true,true,true], racha:{ultimoDia:new Date().toISOString().slice(0,10), dias:12, mejor:12}}]}))"
fallos=0
# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    global fallos
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        for ancho, alto, zoom in [(320,568,'100%'),(360,640,'100%'),(390,844,'100%'),(390,844,'200%'),(768,1024,'100%')]:
            contexto = await nav.new_context(viewport={'width':ancho,'height':alto}, color_scheme='dark'); pag = await contexto.new_page()
            await pag.goto(URL); await pag.evaluate(ESTADO); await pag.reload()
            await pag.add_style_tag(content=ESTRES.split('>')[1].split('</style')[0])
            await pag.evaluate(f"document.documentElement.style.fontSize='{zoom}'")
            malos=[]
            # Mide los desbordes de la pantalla actual y los anota.
            async def medir(nombre):
                d = await pag.evaluate(JS_DESBORDE)
                if d['scroll']>0 or d['m']: malos.append((nombre, d['scroll'], d['m'][:3]))
            await medir('perfiles')
            await pag.click('.tarjeta-perfil button:has-text("Jugar")'); await pag.wait_for_timeout(250); await medir('mapa')
            for n in range(1,15):
                await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]'); await pag.wait_for_timeout(120)
                await pag.click(f'#vista-mision-{n} summary'); await medir(f'misión {n}')
                await pag.click(f'#vista-mision-{n} [data-accion="ir-mapa"]')
            await pag.click('[data-accion="ir-diploma"]'); await medir('diploma'); await pag.click('#vista-diploma [data-accion="ir-mapa"]')
            await pag.click('#heroe-jugador button:has-text("Mi avatar")'); await pag.wait_for_timeout(200); await pag.locator('#editor-avatar-dialogo summary').click(); await medir('Mi avatar'); await pag.keyboard.press('Escape')
            for pestana in ['datos', 'prompts', 'bulos', 'repaso']:
                await pag.evaluate(f"abrirHerramientas('{pestana}')")
                if pestana != 'repaso': await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
                else: await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
                await medir('Herramientas: ' + pestana); await pag.keyboard.press('Escape')
            for boton in ['Glosario','Ajustes','Compartir']:
                await pag.click(f'#heroe-jugador button:has-text("{boton}")'); await pag.wait_for_timeout(200); await medir(boton); await pag.keyboard.press('Escape')
            print(f'{ancho}×{alto} letra {zoom}: ', 'SIN DESBORDES' if not malos else malos)
            fallos += len(malos); await contexto.close()
        await nav.close()
asyncio.run(principal())
print('TOTAL con desborde:', fallos)
