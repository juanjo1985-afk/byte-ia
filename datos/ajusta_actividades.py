import re,sys
P='/home/claude/w/byte-ia/fuente/js/js_datos.js'
d=open(P,encoding='utf-8').read()
C={
'listaRondasHerramientas':{
 0:{'Un generador de imágenes.':'Un generador de imágenes que dibuje un resumen visual de tus apuntes.','Un generador de música.':'Un generador de música que convierta tus apuntes en una canción para repasar.'},
 1:{'Un generador de imágenes.':'Un generador de imágenes que cree un dibujo nuevo a partir de tu descripción.','Un asistente de código.':'Un asistente de código que escriba el programa de una página web.','Un buscador con fuentes.':'Un buscador con fuentes que encuentre una página con logotipos ya hechos.'},
 2:{'Un buscador con IA que enlace las fuentes.':'Un buscador con IA que enlace las fuentes de cada dato que da.','Un generador de vídeo.':'Un generador de vídeo que cree una película con la respuesta.','Un generador de imágenes.':'Un generador de imágenes que dibuje un esquema con el tema.'},
 3:{'Un generador de voz.':'Un generador de voz que lea en alto el error que te sale.','Un generador de música.':'Un generador de música que ponga una canción mientras buscas el fallo.'},
 4:{'Un generador de música con IA.':'Un generador de música con IA que cree una melodía nueva.','Un buscador con fuentes.':'Un buscador con fuentes que encuentre canciones ya publicadas.','Un asistente de código.':'Un asistente de código que escriba la letra de una canción.'}},
'listaSituaciones':{
 0:{'Aceptar: así os quitáis el trabajo de encima.':'Aceptar la propuesta: así os quitáis el trabajo de encima y os sobra tiempo.'},
 1:{'Contárselo solo a él: nunca me juzga.':'Contárselo solo a él y a nadie más, porque nunca me juzga ni me lleva la contraria.','Hacer lo que me diga sin pensarlo mucho.':'Hacer siempre lo que me diga, porque seguro que sabe lo que me conviene.'},
 2:{'Participar: es solo una broma.':'Participar y reenviarlo, porque es solo una broma y nadie se va a enterar.','Mirar sin intervenir.':'Mirar sin intervenir y esperar a que otra persona haga algo al respecto.'},
 3:{'Aceptar todo sin leer.':'Aceptar todos los permisos sin leerlos, porque así la app funciona mejor.','Aceptar, pero solo si lo hacen mis amigos.':'Aceptar todos los permisos solo porque también lo han hecho todos mis amigos.'}},
'listaSituacionesAgente':{
 0:{'Dejarle enviarlo sin mirar nada.':'Dejar que lo envíe él solo, sin mirar el texto ni los destinatarios.'},
 1:{'Obedecer: la orden está en la web y parece oficial.':'Obedecer la orden, porque está escrita en la web y parece muy oficial.','Guardarla en el plan para hacerla más tarde.':'Guardar la orden en el plan para hacerla cuando termine con lo demás.'},
 2:{'Aceptar: así queda todo limpio.':'Aceptar que borre todo lo que vea repetido o viejo, porque así queda todo limpio.','Aceptar si dice que son archivos duplicados.':'Aceptar sin mirar la lista si el agente asegura que son archivos duplicados.'},
 3:{'Aceptar todo: seguro que lo necesita.':'Aceptar todos los permisos que pida, porque seguro que los necesita.','Aceptar, pero no mirar lo que hace.':'Aceptar los permisos y no mirar después lo que hace con ellos.'},
 4:{'Esperar: seguro que acaba solo.':'Esperar sin tocar nada, porque seguro que termina por sí solo.','Darle más permisos para que pruebe otras cosas.':'Darle más permisos al agente para que pruebe otras cosas distintas.'}},
'listaSituacionesModelo':{
 0:{'Seguir igual y repetir lo mismo más fuerte.':'Seguir en el mismo chat y repetir la orden más fuerte y más veces.','Escribirle en mayúsculas.':'Escribirle todo en mayúsculas para que le dé más importancia.'},
 1:{'Añadir una tercera orden diferente.':'Añadir una tercera orden distinta para que elija la que prefiera.','Pensar que la IA es tonta y dejarlo.':'Pensar que la IA es tonta, borrar el chat y no volver a usarla.'},
 2:{'Copiarlo: lo ha dicho muy seguro.':'Copiarlo en tu trabajo, porque lo ha dicho con mucha seguridad.'},
 3:{'Fiarte: las IA lo saben todo.':'Fiarte por completo, porque las IA lo saben todo y siempre están al día.','Pensar que se lo inventa siempre.':'Pensar que se lo inventa todo siempre y no usarla para nada más.'},
 4:{'Tiene razón: si lo explica tan bien, lo entiende.':'Tiene razón: si lo explica tan bien, es que entiende como una persona.','No, porque la IA no usa datos.':'No, porque la IA no usa datos y solo sigue reglas escritas a mano.'}},
'listaRondasMision25':{
 0:{'Dejarlo así y que se apañe.':'Dejarlo así de vago, y que el agente decida solo qué es lo importante cada viernes.','Darle todos los permisos para que se apañe.':'Darle todos los permisos posibles para que se apañe como pueda con el objetivo.'},
 1:{'Darle solo lo que necesita, como tus apuntes.':'Darle solo lo que necesita para la tarea, como tus apuntes.','Darle todo, por si acaso.':'Darle acceso a todo lo que tengas, por si acaso lo necesita.','Darle el correo, por si acaso.':'Darle el correo y las fotos, por si acaso hacen falta.'},
 2:{'Que lo envíe él sin preguntar.':'Que lo busque, lo redacte y lo envíe él solo sin preguntar a nadie.','Quitar el paso de buscar la fecha.':'Quitar el paso de buscar la fecha para que haya menos pasos.'},
 3:{'Pedirle el registro de pasos y leerlo.':'Pedirle el registro de pasos y leerlo con calma.','Fiarte de que lo hizo bien.':'Fiarte de que lo hizo bien porque no ha avisado de nada.','Pedirle que lo repita otra vez.':'Pedirle que lo repita otra vez desde el principio.'}},
'listaRondasMision27':{
 0:{'Pedir: «hazme una presentación».':'Pedir: «hazme una presentación sobre el tema, que sea muy buena y muy completa».','Pedir una presentación de 40 diapositivas.':'Pedir una presentación de 40 diapositivas con mucho texto en cada una.'},
 1:{'Pedir que lo escriba entero y entregarlo.':'Pedir que lo escriba entero, sin explicaciones, y entregarlo tal cual.','Pedir solo el resultado final sin leerlo.':'Pedir solo el resultado final sin leer el código ni probarlo.'},
 2:{'Pegarlos, así sale más real.':'Pegar los datos reales, así el resultado sale más real.','Pegar también su dirección.':'Pegar también su dirección y su teléfono para que quede completo.'},
 3:{'Callarte.':'Callarte y no decir nada a nadie.','Decir que no la has usado.':'Decir que no la has usado para nada.'}},
'listaRondasMision29':{
 0:{'Ignorarlo.':'Ignorarlo y esperar a que se arregle solo con el tiempo.','Apagarla.':'Apagarla del todo hasta que haya menos gente conectada.'},
 1:{'Está bien si es rápido.':'Dejarlas abiertas a todo el mundo, porque así es más rápido de usar.','Compartirlas por mensaje.':'Compartirlas por mensaje con todo el equipo para que las tengan a mano.'},
 2:{'Seguir igual.':'Seguir con el mismo modelo grande aunque cueste mucho más.','Pedir más ordenadores.':'Pedir más ordenadores aunque la tarea no los necesite.'},
 3:{'Hacerlo: ahorra mucho.':'Apagarlo todo a la vez, porque así se ahorra muchísimo dinero.','Apagar solo las de esta semana.':'Apagar solo lo de esta semana sin mirar qué datos tienen.'}},
'listaRondasMision33':{
 0:{'Buscar otro con ficha y licencia claras.':'Buscar otro con ficha y licencia claras y bien explicadas.','Usarlo igualmente.':'Usarlo igualmente, porque parece que funciona bien.','Cambiarle el nombre y compartirlo.':'Cambiarle el nombre y compartirlo con tus compañeros.'},
 1:{'Subirlos a cualquier web.':'Subirlos a cualquier web gratuita que prometa resultados rápidos.'},
 2:{'Descargarlo.':'Descargarlo de la primera web que aparezca en el buscador.','Pasárselo a tus amigos.':'Pasárselo a tus amigos sin comprobar de dónde viene.'},
 3:{'Da igual.':'Da igual cuál sea, todas las versiones son la misma.','Borrar la prueba.':'Borrar la prueba para que no se mezcle con otras.'}},
'listaRondasMision35':{
 0:{'Fiarte de lo que diga.':'Fiarte de lo que diga aunque no tenga ningún documento.','Pedirle que lo adivine.':'Pedirle que adivine la respuesta sin mirar ningún documento.'},
 1:{'Darlo por bueno.':'Darlo por bueno, porque lleva una cita escrita.','Borrar el documento.':'Borrar el documento y pedirle que se lo invente.'},
 2:{'Da igual.':'Da igual, porque los documentos viejos siempre tienen la razón.','Añadir más documentos viejos.':'Añadir más documentos viejos para que la colección sea más grande.'},
 3:{'Que lo envíe él.':'Que busque, redacte y envíe él solo, sin que nadie lo apruebe.','Quitarle los apuntes.':'Quitarle los apuntes y que responda solo con lo que recuerde.'}},
'listaRondasMision37':{
 0:{'Pedirlos todos.':'Pedir todos los datos posibles, por si acaso hacen falta.','Pedirlos y publicarlos.':'Pedir los datos y publicar los resultados con los nombres.'},
 1:{'Dejar que decida sola.':'Dejar que decida ella sola, porque así es más rápido y justo.','Esconder cómo se decide.':'Esconder cómo se decide para que nadie pueda discutirlo.'},
 2:{'Culpar a la IA.':'Culpar a la IA y seguir con el proyecto como estaba.','No decir nada.':'No decir nada y esperar a que nadie se dé cuenta.'},
 3:{'Esconderlo.':'Esconder que has usado una IA para hacerlo.','Decir que lo hizo todo un amigo.':'Decir que lo hizo todo un amigo tuyo mayor.'}},
'listaRondasMision40':{
 0:{'Mandar el dinero rápido por si es verdad':'Mandar el dinero rápido por si de verdad es tu familiar','Responder al audio pidiendo más datos':'Responder al audio y pedir más datos a quien lo envía','Reenviarlo a tus amigos':'Reenviarlo a tus amigos para ver qué opinan de él'},
 1:{'Compartirlo ya, porque se ve muy real':'Compartirlo ya, porque se ve muy real y todo el mundo lo está viendo','Creerlo porque lo comparte mucha gente':'Creerlo porque lo comparte mucha gente y parece una noticia importante','Comentar con insultos':'Guardarlo para enseñárselo a tus amigos cuando los veas en clase'},
 2:{'Reenviarla: total, es falsa':'Reenviarla a tus amigos, porque como es falsa no hace daño','Guardarla para usarla después':'Guardarla en tu móvil para usarla más adelante si hace falta','Pedir a quien la creó que haga más':'Pedir a quien la creó que haga más para ver cómo se ven'}},
'listaRondasMision41':{
 0:{'Que la IA haga todos los ejercicios':'Que la IA haga todos los ejercicios y entregarlos sin mirar nada','Copiar sus respuestas sin leerlas':'Copiar sus respuestas sin leerlas siquiera para ahorrar tiempo','Dejar los deberes sin hacer':'Dejar los deberes sin hacer y decir que no había ninguno'},
 1:{'Esperar sin decir nada':'Esperar sin decir nada a que se te pase con el tiempo','Preguntar a un desconocido en internet':'Preguntar a un desconocido en internet qué te conviene hacer'},
 2:{'Contárselo solo a una IA y ya está':'Contárselo solo a una IA y ya está, porque siempre te escucha','Callártelo para no preocupar a nadie':'Callártelo para no preocupar a nadie de tu familia ni a tus amigos','Pedir consejo a un desconocido':'Pedir consejo a un desconocido de una red social o un foro'},
 3:{'No dárselos y preguntar a un adulto':'No dárselos y preguntar a un adulto de confianza','Dárselos, seguro que es de fiar':'Dárselos, seguro que es de fiar si lo pide','Dar solo la dirección':'Dar solo la dirección y no el teléfono','Dar también los datos de tu clase':'Dar también los datos de tu clase y tu colegio'}},
}
fallos=0
for nombre,rondas in C.items():
    i=d.index('const '+nombre+' =')
    j=d.index('\n    ];',i)+7
    bloque=d[i:j]
    trozos=bloque.split('\n      {\n        titulo:')
    for idx,cambios in rondas.items():
        t=trozos[idx+1]
        for viejo,nuevo in cambios.items():
            ant="texto: '"+viejo+"'"
            if ant not in t: print('NO ENCONTRADO',nombre,idx,viejo); fallos+=1; continue
            t=t.replace(ant,"texto: '"+nuevo+"'",1)
        trozos[idx+1]=t
    d=d[:i]+'\n      {\n        titulo:'.join(trozos)+d[j:]
open(P,'w',encoding='utf-8').write(d)
print('fallos',fallos)
