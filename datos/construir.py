"""Reconstruye fuente/js/js_datos_examenes.js a partir del banco original (/tmp/examenes.json) y de las opciones nuevas (datos/ex_*.py)."""
import json, glob, importlib.util, sys, re
RAIZ='/home/claude/w/byte-ia'
banco=json.load(open('/tmp/examenes.json'))
N={}
for f in sorted(glob.glob('/home/claude/w/datos/ex_*.py')):
    spec=importlib.util.spec_from_file_location('m',f); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); N.update(m.N)
def esc(t): return "'"+t.replace('\\','\\\\').replace("'","\\'")+"'"
nuevo={}
for b,qs in banco.items():
    out=[]
    for i,q in enumerate(qs):
        k=f'{b}.{i}'; e=N.get(k)
        if q['tipo']=='test':
            ok=q['opciones'][q['correcta']]; enun=q['enunciado']
            if e is None: opts=[ok]+[o for j,o in enumerate(q['opciones']) if j!=q['correcta']]
            elif isinstance(e,tuple): ok,ds=e; opts=[ok]+ds
            else: opts=[ok]+e
        else:
            if e is None: out.append(dict(q)); continue
            enun,ok,ds=e; opts=[ok]+ds
        assert len(opts)==4 and len(set(opts))==4, (k,opts)
        out.append(dict(mision=q['mision'],tipo='test',enunciado=enun,opciones=opts,correcta=0,explicacion=q['explicacion'].replace('Una skill es un buen prompt guardado.','Una skill son instrucciones guardadas para usarlas siempre igual.'),imagen=q.get('imagen','')))
    nuevo[b]=out
json.dump(nuevo,open('/tmp/examenes_nuevo.json','w'),ensure_ascii=False)
ruta=RAIZ+'/fuente/js/js_datos_examenes.js'
orig=open(ruta,encoding='utf-8').read().split('\n')
cab='\n'.join(orig[:23])
partes=[]
for b in sorted(nuevo,key=int):
    lineas=[]
    for q in nuevo[b]:
        if q['tipo']=='test':
            op='['+', '.join(esc(o) for o in q['opciones'])+']'
            img=(', '+esc(q['imagen'])) if q['imagen'] else ''
            lineas.append(f"        preguntaDeTest({q['mision']}, {esc(q['enunciado'])},\n          {op}, 0,\n          {esc(q['explicacion'])}{img})")
        else:
            lineas.append(f"        preguntaVerdaderoFalso({q['mision']}, {esc(q['enunciado'])}, {'true' if q['correcta'] else 'false'},\n          {esc(q['explicacion'])})")
    partes.append(f"      {b}: [\n"+',\n'.join(lineas)+"\n      ]")
cuerpo=',\n'.join(partes)
txt=cab+'\n'+'    const EXAMENES_DE_BLOQUE = {\n'+cuerpo+'\n    };\n'
# aviso de la cabecera
open(ruta,'w',encoding='utf-8').write(txt)
print('escrito', ruta, 'preguntas', sum(len(v) for v in nuevo.values()))
