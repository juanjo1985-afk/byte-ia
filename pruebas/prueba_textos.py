"""Busca erratas en los textos de la web: signos de apertura, espacios dobles, palabras en inglés, etc. (incluye las herramientas)."""
import asyncio, re
from playwright.async_api import async_playwright
from comun import *
INGLES = ['click','level','streak','share','download','loading','submit','reset','login','settings','badge','score','game','play ','next ','back ','home','username','password']
# Ejecuta todas las comprobaciones de esta prueba.
async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        contexto = await nav.new_context(viewport={'width':390,'height':844}); pag = await contexto.new_page(); await pag.goto(URL)
        await pag.fill('#campo-nuevo-nombre','Eva'); await pag.click('#boton-crear-perfil')
        await pag.evaluate("document.documentElement.style.fontSize='200%'"); await pag.wait_for_timeout(300)
        malos = await pag.evaluate("""() => { const a=document.documentElement.clientWidth; const m=[]; document.querySelectorAll('main *').forEach(e => { const r=e.getBoundingClientRect(); if (r.width===0||e.closest('[hidden]')||e.closest('svg')||e.closest('.chat-sugerencias')) return; if (r.right>a+1) m.push((e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+(e.className.toString().split(' ')[0]))+' →'+Math.round(r.right)+' «'+(e.textContent||'').trim().slice(0,28)+'»'); }); return m.slice(0,8); }""")
        print('Elementos que se salen con la letra al 200 %:'); [print('  ', x) for x in malos]
        await contexto.close()

        # ---- Revisión de textos: se recorren todas las pantallas y se recoge todo el texto visible ----
        contexto = await nav.new_context(viewport={'width':1280,'height':900}); pag = await contexto.new_page(); await pag.goto(URL)
        await pag.evaluate("localStorage.setItem('chispa-ia-perfiles-v3', JSON.stringify({version:3, ajustes:{desbloquearTodo:true}, perfiles:[{id:'p1', nombre:'Eva', avatar:'robot', estrellasPorMision:[], completadas:[]}]}))")
        await pag.reload(); await pag.click('.tarjeta-perfil button:has-text(\"Jugar\")')
        textos = {}
        textos['mapa'] = await pag.inner_text('#vista-mapa')
        for n in range(1,15):
            await pag.click(f'[data-accion="ir-mision"][data-numero="{n}"]'); await pag.wait_for_timeout(100)
            textos[f'misión {n}'] = await pag.inner_text(f'#vista-mision-{n}')
            await pag.click(f'#vista-mision-{n} [data-accion="ir-mapa"]')
        await pag.click('#heroe-jugador button:has-text("Glosario")'); textos['glosario'] = await pag.inner_text('#ventana-glosario'); await pag.keyboard.press('Escape')
        await pag.click('#heroe-jugador button:has-text("Ajustes")'); textos['ajustes'] = await pag.inner_text('#ventana-ajustes'); await pag.keyboard.press('Escape')
        for pestana in ['datos', 'prompts', 'bulos', 'repaso']:
            await pag.evaluate(f"abrirHerramientas('{pestana}')")
            if pestana != 'repaso': await pag.click('#panel-herramienta button:has-text("Probar con un ejemplo")')
            else: await pag.click('#panel-herramienta button:has-text("Empezar una ronda")')
            textos['herramientas: ' + pestana] = await pag.inner_text('#ventana-herramientas'); await pag.keyboard.press('Escape')
        # y todas las frases que puede decir Byte
        frases = await pag.evaluate("(()=>{const f=[]; const rec=(o)=>{ if(typeof o==='string') f.push(o); else if(Array.isArray(o)) o.forEach(rec); else if(o&&typeof o==='object') Object.values(o).forEach(rec); }; rec(frasesDeByte); rec(consejosMision); return f;})()")
        textos['frases de Byte'] = '\n'.join(frases)
        # todo el contenido de datos
        datos = await pag.evaluate("(()=>{const f=[]; const rec=(o)=>{ if(typeof o==='string') f.push(o.replace(/<[^>]+>/g,' ')); else if(Array.isArray(o)) o.forEach(rec); else if(o&&typeof o==='object') Object.values(o).forEach(rec); }; [listaMensajesSpam,listaTarjetasEntrenamiento,listaTarjetasPrivacidadPrimaria,listaTarjetasPrivacidadSecundaria,listaTarjetasVidaDiaria,listaRondasInvento,listaRondasBulos,listaRondasHerramientas,listaRondasDuelo,listaSituaciones,listaGlosario,listaHerramientasIA,listaRecursos].forEach(rec); return f;})()")
        textos['datos'] = '\n'.join(datos)
        problemas = []
        for sitio, t in textos.items():
            for linea in re.split(r'[\n]', t):
                l = linea.strip()
                if not l: continue
                for frase in re.split(r'(?<=[.!?])\s+', l):
                    if '?' in frase and '¿' not in frase and not re.search(r'«.*\?.*»', frase) and len(frase) > 12: problemas.append((sitio,'pregunta sin «¿»', frase[:90]))
                    if re.search(r'(?<!¡)\b\w+!(?!\w)', frase) and '¡' not in frase and len(frase) > 12: problemas.append((sitio,'exclamación sin «¡»', frase[:90]))
                if '  ' in l: problemas.append((sitio,'doble espacio', l[:80]))
                if re.search(r'\s[,.;:]', l): problemas.append((sitio,'espacio antes de signo', l[:80]))
                # «DeepLearning.AI» es un nombre propio con punto: no cuenta como falta de espacio
                if re.search(r'[a-záéíóúñ][.!?][A-ZÁÉÍÓÚÑ]', l.replace('DeepLearning.AI', 'DeepLearningAI')): problemas.append((sitio,'falta espacio tras el punto', l[:80]))
                for palabra in INGLES:
                    if re.search(r'\b'+palabra.strip()+r'\b', l, re.I) and 'Streak' not in l: problemas.append((sitio,f'¿inglés suelto «{palabra.strip()}»?', l[:80]))
        vistos=set(); 
        for p_ in problemas:
            if p_ not in vistos: vistos.add(p_); print('  ', p_)
        print('Total de avisos de texto:', len(vistos))
        await nav.close()
asyncio.run(principal())
