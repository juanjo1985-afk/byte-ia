import json,sys
d=json.load(open('/tmp/examenes_nuevo.json'))
tot=tests=vf=larga=pend=0; malos=[]
for b,qs in d.items():
    for i,q in enumerate(qs):
        tot+=1
        if q['tipo']!='test': vf+=1; continue
        tests+=1; ok=q['opciones'][0]; ds=q['opciones'][1:]
        L=len(ok); M=max(map(len,ds)); m=min(map(len,ds))
        if L>M: larga+=1
        if L>1.25*M or m>1.25*L or L<0.6*m: malos.append((f'{b}.{i}',L,[len(x) for x in ds]))
print(f'total {tot} test {tests} vf {vf} | correcta mas larga {larga} ({100*larga//max(1,tests)}%) | desequilibradas {len(malos)}')
if len(sys.argv)>1:
    for k,L,ds in malos: print(k,L,ds)
