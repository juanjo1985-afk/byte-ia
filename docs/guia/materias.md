# Añadir una materia nueva (solo JSON + manifiesto)

Una materia nueva se añade **sin tocar código**: se crean dos archivos de
texto en una carpeta nueva, se comprueban con el validador y se vuelve a
ensamblar la web. No hace falta saber programar; sí hace falta copiar el
ejemplo de esta guía y cambiar sus textos por los tuyos, con calma.

Lo que obtienes: una página `materia-<id>.html` propia, enlazada desde el
mapa de `index.html`, con sus etapas y misiones en castellano y catalán,
examen, diploma imprimible y progreso (estrellas y examen aprobado)
guardado en el navegador de cada alumno. Selector ES | CA incluido.

Si nunca has usado la terminal, empieza por
[La terminal y Python, paso a paso](terminal-y-python.md): ahí se explica
cómo abrirla, cómo entrar en la carpeta del proyecto y qué debe verse al
ejecutar las dos órdenes que usa esta guía. En Windows, donde aquí dice
`python3`, escribe `py`.

## El recorrido, en cuatro pasos

1. **Crear**: la carpeta `contenido/materias/<id>/` con `manifiesto.json`
   y `datos.json` (paso 1 y ejemplo completo más abajo).
2. **Validar**: `python3 herramientas/validar_contenido.py` comprueba que
   la materia se puede jugar de principio a fin y, si algo falta, lo dice
   en castellano llano.
3. **Ensamblar**: `python3 herramientas/ensamblar.py --publico` genera
   `materia-<id>.html` y el enlace desde el mapa.
4. **Probar**: abrir `materia-<id>.html`, jugar las misiones en los dos
   idiomas y aprobar el examen hasta ver el diploma.

La materia de prueba que ya viene en el proyecto
(`contenido/materias/prueba/`, página `materia-prueba.html`) es otro
ejemplo completo y copiable, con los dos tipos de actividad.

## Paso 1 · Crear la carpeta y los dos archivos

Elige un identificador corto para tu materia: minúsculas, números y
guiones, sin espacios ni acentos (por ejemplo `ejemplo-guia`, `mates` o
`historia-local`). Ese identificador es el nombre de la carpeta y
aparecerá en la dirección de la página: `materia-ejemplo-guia.html`.

Dentro de `contenido/materias/` crea la carpeta con ese nombre y, dentro,
estos dos archivos:

```
contenido/materias/ejemplo-guia/manifiesto.json
contenido/materias/ejemplo-guia/datos.json
```

- `manifiesto.json` es la ficha de la materia: cómo se llama, en qué
  idiomas está y dónde se guarda su progreso.
- `datos.json` es el contenido: textos de la pantalla, etapas, misiones,
  examen, diploma y glosario.

Los dos son archivos JSON: texto ordenado con llaves `{ }`, corchetes
`[ ]` y comillas. Reglas que no se pueden romper al editarlos:

- Cada texto visible va en los dos idiomas, siempre con esta forma:
  `{ "es": "Texto en castellano", "ca": "Text en català" }`. El catalán
  lleva el mismo contenido que el castellano, no un resumen.
- Las comillas son rectas (`"`), nunca tipográficas (`“ ”`).
- Después de cada elemento de una lista va una coma, **excepto** después
  del último.
- `true` y `false` van sin comillas; los números, también sin comillas
  (y los decimales con punto: `0.5`, no `0,5`).
- Si un texto lleva comillas dentro, hay que escribirlas `\"`.

## Ejemplo completo y copiable

Este ejemplo es una materia entera y jugable, «Los colores», con una
etapa, dos misiones (una de cada tipo de actividad), examen de dos
preguntas, diploma y glosario. Copia cada bloque en su archivo, valida y
ensambla: debe funcionar tal cual. Después cambia los textos por los de
tu materia, poco a poco, validando tras cada cambio grande.

### `manifiesto.json` del ejemplo

```json
{
 "id": "ejemplo-guia",
 "version": 1,
 "nombre": {
  "es": "Los colores",
  "ca": "Els colors"
 },
 "descripcion": {
  "es": "Materia de ejemplo de la guía: dos misiones cortas sobre colores cálidos y fríos.",
  "ca": "Matèria d'exemple de la guia: dues missions curtes sobre colors càlids i freds."
 },
 "claveAlmacen": "byte-materia-ejemplo-guia-progreso",
 "estrellasPorMision": 3,
 "idiomas": [
  "es",
  "ca"
 ],
 "archivoDatos": "datos.json"
}
```

### `datos.json` del ejemplo

```json
{
 "textos": {
  "volver": {
   "es": "Volver a Byte IA Academy",
   "ca": "Tornar a Byte IA Academy"
  },
  "misiones": {
   "es": "Misiones",
   "ca": "Missions"
  },
  "empezar": {
   "es": "Empezar",
   "ca": "Començar"
  },
  "repetir": {
   "es": "Repetir",
   "ca": "Repetir"
  },
  "bloqueada": {
   "es": "Bloqueada: completa la misión anterior.",
   "ca": "Bloquejada: completa la missió anterior."
  },
  "acierto": {
   "es": "¡Correcto!",
   "ca": "Correcte!"
  },
  "fallo": {
   "es": "Esa no es. Prueba otra vez.",
   "ca": "Aquesta no és. Prova-ho una altra vegada."
  },
  "siguiente": {
   "es": "Siguiente",
   "ca": "Següent"
  },
  "terminar": {
   "es": "Terminar misión",
   "ca": "Acabar la missió"
  },
  "completada": {
   "es": "Misión completada. Estrellas: {n} de 3.",
   "ca": "Missió completada. Estrelles: {n} de 3."
  },
  "volverMapa": {
   "es": "Volver a las misiones",
   "ca": "Tornar a les missions"
  },
  "examen": {
   "es": "Examen de la materia",
   "ca": "Examen de la matèria"
  },
  "examenBloqueado": {
   "es": "Completa todas las misiones para abrir el examen.",
   "ca": "Completa totes les missions per obrir l'examen."
  },
  "entregar": {
   "es": "Entregar examen",
   "ca": "Entregar l'examen"
  },
  "resultadoExamen": {
   "es": "Aciertos: {n} de {total}.",
   "ca": "Encerts: {n} de {total}."
  },
  "diploma": {
   "es": "Diploma de Los colores",
   "ca": "Diploma d'Els colors"
  },
  "diplomaTexto": {
   "es": "Has completado las misiones de Los colores.",
   "ca": "Has completat les missions d'Els colors."
  },
  "imprimir": {
   "es": "Imprimir diploma",
   "ca": "Imprimir el diploma"
  },
  "progreso": {
   "es": "Estrellas: {n} de {total}",
   "ca": "Estrelles: {n} de {total}"
  },
  "idioma": {
   "es": "Idioma",
   "ca": "Idioma"
  },
  "glosario": {
   "es": "Glosario",
   "ca": "Glossari"
  },
  "escuchar": {
   "es": "Escuchar la teoría",
   "ca": "Escoltar la teoria"
  },
  "textoGrande": {
   "es": "Texto grande",
   "ca": "Text gran"
  },
  "sinResponder": {
   "es": "Te quedan preguntas sin responder: {n}. Respóndelas antes de entregar.",
   "ca": "Et queden preguntes sense respondre: {n}. Respon-les abans d'entregar."
  },
  "examenAprobado": {
   "es": "Examen aprobado.",
   "ca": "Examen aprovat."
  },
  "examenNoAprobado": {
   "es": "Todavía no: repasa las misiones y vuelve a intentarlo.",
   "ca": "Encara no: repassa les missions i torna-ho a provar."
  },
  "tuNombre": {
   "es": "Tu nombre para el diploma",
   "ca": "El teu nom per al diploma"
  },
  "diplomaFecha": {
   "es": "Fecha: {n}",
   "ca": "Data: {n}"
  },
  "progresoRecuperado": {
   "es": "El progreso guardado no se podía leer entero: se ha conservado todo lo que era válido.",
   "ca": "El progrés desat no es podia llegir sencer: s'ha conservat tot el que era vàlid."
  }
 },
 "etapas": [
  {
   "numero": 1,
   "nombre": {
    "es": "Primera etapa",
    "ca": "Primera etapa"
   },
   "resumen": {
    "es": "Dos misiones cortas: clasificar colores y mezclarlos.",
    "ca": "Dues missions curtes: classificar colors i barrejar-los."
   },
   "misiones": [
    1,
    2
   ]
  }
 ],
 "misiones": [
  {
   "numero": 1,
   "etapa": 1,
   "titulo": {
    "es": "Colores cálidos y fríos",
    "ca": "Colors càlids i freds"
   },
   "resumen": {
    "es": "Di si cada color es cálido o frío.",
    "ca": "Digues si cada color és càlid o fred."
   },
   "teoria": [
    {
     "es": "Los colores cálidos recuerdan al fuego y al sol: rojo, naranja y amarillo.",
     "ca": "Els colors càlids recorden el foc i el sol: vermell, taronja i groc."
    },
    {
     "es": "Los colores fríos recuerdan al agua y al hielo: azul, verde y violeta.",
     "ca": "Els colors freds recorden l'aigua i el gel: blau, verd i violeta."
    },
    {
     "tipo": "lista",
     "texto": {
      "es": "Cálidos: rojo, naranja, amarillo. Fríos: azul, verde, violeta.",
      "ca": "Càlids: vermell, taronja, groc. Freds: blau, verd, violeta."
     }
    }
   ],
   "actividad": {
    "tipo": "tarjetas",
    "instruccion": {
     "es": "Clasifica cada color.",
     "ca": "Classifica cada color."
    },
    "opciones": [
     {
      "valor": "calido",
      "texto": {
       "es": "Cálido",
       "ca": "Càlid"
      }
     },
     {
      "valor": "frio",
      "texto": {
       "es": "Frío",
       "ca": "Fred"
      }
     }
    ],
    "tarjetas": [
     {
      "nombre": {
       "es": "El rojo",
       "ca": "El vermell"
      },
      "categoria": "calido",
      "explicacion": {
       "es": "El rojo recuerda al fuego.",
       "ca": "El vermell recorda el foc."
      }
     },
     {
      "nombre": {
       "es": "El azul",
       "ca": "El blau"
      },
      "categoria": "frio",
      "explicacion": {
       "es": "El azul recuerda al agua.",
       "ca": "El blau recorda l'aigua."
      }
     },
     {
      "nombre": {
       "es": "El amarillo",
       "ca": "El groc"
      },
      "categoria": "calido",
      "explicacion": {
       "es": "El amarillo recuerda al sol.",
       "ca": "El groc recorda el sol."
      }
     },
     {
      "nombre": {
       "es": "El verde",
       "ca": "El verd"
      },
      "categoria": "frio",
      "explicacion": {
       "es": "El verde se agrupa con los fríos.",
       "ca": "El verd s'agrupa amb els freds."
      }
     }
    ]
   }
  },
  {
   "numero": 2,
   "etapa": 1,
   "titulo": {
    "es": "Mezclar colores",
    "ca": "Barrejar colors"
   },
   "resumen": {
    "es": "Qué color sale al mezclar dos pinturas.",
    "ca": "Quin color surt en barrejar dues pintures."
   },
   "teoria": [
    {
     "tipo": "titulo",
     "texto": {
      "es": "Mezclas con pintura",
      "ca": "Barreges amb pintura"
     }
    },
    {
     "es": "Al mezclar pintura azul y amarilla sale verde. Al mezclar roja y amarilla sale naranja.",
     "ca": "En barrejar pintura blava i groga surt verd. En barrejar vermella i groga surt taronja."
    }
   ],
   "actividad": {
    "tipo": "elecciones",
    "instruccion": {
     "es": "Elige la respuesta correcta.",
     "ca": "Tria la resposta correcta."
    },
    "rondas": [
     {
      "pregunta": {
       "es": "¿Qué sale al mezclar azul y amarillo?",
       "ca": "Què surt en barrejar blau i groc?"
      },
      "opciones": [
       {
        "texto": {
         "es": "Verde",
         "ca": "Verd"
        },
        "correcta": true,
        "comentario": {
         "es": "Sí: azul y amarillo dan verde.",
         "ca": "Sí: blau i groc donen verd."
        }
       },
       {
        "texto": {
         "es": "Naranja",
         "ca": "Taronja"
        },
        "correcta": false,
        "comentario": {
         "es": "El naranja sale de rojo y amarillo.",
         "ca": "El taronja surt de vermell i groc."
        }
       },
       {
        "texto": {
         "es": "Violeta",
         "ca": "Violeta"
        },
        "correcta": false,
        "comentario": {
         "es": "El violeta sale de rojo y azul.",
         "ca": "El violeta surt de vermell i blau."
        }
       }
      ]
     },
     {
      "pregunta": {
       "es": "¿Qué sale al mezclar rojo y amarillo?",
       "ca": "Què surt en barrejar vermell i groc?"
      },
      "opciones": [
       {
        "texto": {
         "es": "Verde",
         "ca": "Verd"
        },
        "correcta": false,
        "comentario": {
         "es": "El verde sale de azul y amarillo.",
         "ca": "El verd surt de blau i groc."
        }
       },
       {
        "texto": {
         "es": "Naranja",
         "ca": "Taronja"
        },
        "correcta": true,
        "comentario": {
         "es": "Sí: rojo y amarillo dan naranja.",
         "ca": "Sí: vermell i groc donen taronja."
        }
       }
      ]
     }
    ]
   }
  }
 ],
 "examen": {
  "preguntas": [
   {
    "pregunta": {
     "es": "¿Cuál de estos colores es cálido?",
     "ca": "Quin d'aquests colors és càlid?"
    },
    "opciones": [
     {
      "texto": {
       "es": "Azul",
       "ca": "Blau"
      },
      "correcta": false
     },
     {
      "texto": {
       "es": "Rojo",
       "ca": "Vermell"
      },
      "correcta": true
     },
     {
      "texto": {
       "es": "Verde",
       "ca": "Verd"
      },
      "correcta": false
     }
    ]
   },
   {
    "pregunta": {
     "es": "¿Qué sale al mezclar azul y amarillo?",
     "ca": "Què surt en barrejar blau i groc?"
    },
    "opciones": [
     {
      "texto": {
       "es": "Verde",
       "ca": "Verd"
      },
      "correcta": true
     },
     {
      "texto": {
       "es": "Naranja",
       "ca": "Taronja"
      },
      "correcta": false
     },
     {
      "texto": {
       "es": "Gris",
       "ca": "Gris"
      },
      "correcta": false
     }
    ]
   }
  ],
  "umbralAprobado": 0.5
 },
 "diploma": {
  "titulo": {
   "es": "Diploma de Los colores",
   "ca": "Diploma d'Els colors"
  }
 },
 "glosario": [
  {
   "termino": {
    "es": "Color cálido",
    "ca": "Color càlid"
   },
   "definicion": {
    "es": "Color que recuerda al fuego o al sol, como el rojo.",
    "ca": "Color que recorda el foc o el sol, com el vermell."
   }
  },
  {
   "termino": {
    "es": "Color frío",
    "ca": "Color fred"
   },
   "definicion": {
    "es": "Color que recuerda al agua o al hielo, como el azul.",
    "ca": "Color que recorda l'aigua o el gel, com el blau."
   }
  }
 ]
}
```

## Tabla de campos · `manifiesto.json`

| Campo | Qué es | Reglas |
|---|---|---|
| `id` | Identificador de la materia. | Igual al nombre de la carpeta, minúsculas, números y guiones. |
| `version` | Versión de la ficha. | Número entero desde 1. Déjalo en 1. |
| `nombre` | Nombre visible en el mapa. | `{es, ca}` con ambos textos. |
| `descripcion` | Frase que describe la materia. | `{es, ca}` con ambos textos. |
| `claveAlmacen` | Nombre bajo el que el navegador guarda el progreso. | Texto propio y único: si otra materia usa la misma clave, los progresos se mezclan y el validador lo rechaza. Convenio: `byte-materia-<id>-progreso`. |
| `estrellasPorMision` | Estrellas máximas por misión. | Debe ser `3`; con otro número el mapa se rompe. |
| `idiomas` | Idiomas de la materia. | Exactamente `["es", "ca"]`. |
| `archivoDatos` | Nombre del archivo de datos. | Normalmente `datos.json`, y debe coincidir con el archivo presente. Solo puede haber un archivo de datos junto al manifiesto. |

## Tabla de campos · `datos.json`

En la raíz van seis piezas, todas obligatorias:

| Pieza | Qué es |
|---|---|
| `textos` | Los textos fijos de la pantalla (botones, avisos, diploma…). |
| `etapas` | Los bloques en que se agrupan las misiones en el mapa. |
| `misiones` | Cada misión: teoría y una actividad. |
| `examen` | Preguntas finales y nota para aprobar. |
| `diploma` | Título del diploma. |
| `glosario` | Términos con su definición. |

### `textos`: los 29 textos obligatorios

Cada uno es `{es, ca}`. Puedes cambiar la redacción, pero no quitar
ninguno: el motor los busca por su clave. Los que llevan `{n}` o
`{total}` son huecos que la web rellena con un número; déjalos tal cual.

| Clave | Para qué sirve |
|---|---|
| `volver` | Enlace para volver a Byte IA Academy. |
| `misiones` | Título de la lista de misiones. |
| `empezar` / `repetir` | Botón de una misión nueva / ya completada. |
| `bloqueada` | Aviso de misión aún cerrada. |
| `acierto` / `fallo` | Respuesta al acertar o fallar en la actividad. |
| `siguiente` / `terminar` | Avanzar dentro de la actividad / cerrarla. |
| `completada` | Mensaje al terminar, con `{n}` estrellas. |
| `volverMapa` | Botón para volver a la lista. |
| `examen` / `examenBloqueado` | Título del examen / aviso de examen cerrado. |
| `entregar` | Botón de entregar el examen. |
| `resultadoExamen` | «Aciertos: {n} de {total}.» |
| `diploma` / `diplomaTexto` | Título y frase del diploma. |
| `imprimir` | Botón de imprimir el diploma. |
| `progreso` | «Estrellas: {n} de {total}» en el mapa. |
| `idioma` / `glosario` | Etiquetas del selector y del glosario. |
| `escuchar` / `textoGrande` | Botones de accesibilidad. |
| `sinResponder` | Aviso con `{n}` preguntas sin responder. |
| `examenAprobado` / `examenNoAprobado` | Resultado del examen. |
| `tuNombre` / `diplomaFecha` | Nombre para el diploma y «Fecha: {n}». |
| `progresoRecuperado` | Aviso si el progreso guardado estaba dañado y se ha recuperado lo válido. |

### `etapas`

| Campo | Reglas |
|---|---|
| `numero` | 1, 2, 3… sin huecos ni repetidos. |
| `nombre`, `resumen` | `{es, ca}` completos. |
| `misiones` | Lista con los números de sus misiones. Ninguna etapa puede quedar vacía, cada misión va en una sola etapa y ninguna puede quedar fuera: la que no esté en una etapa no sale en el mapa. |

### `misiones`

| Campo | Reglas |
|---|---|
| `numero` | 1, 2, 3… sin huecos ni repetidos, en orden: cada misión se desbloquea al completar la anterior. |
| `etapa` | El número de su etapa; debe coincidir con la etapa que la lista. |
| `titulo`, `resumen` | `{es, ca}` completos. |
| `teoria` | Lista no vacía de bloques (ver abajo). |
| `actividad` | Una actividad de tipo `tarjetas` o `elecciones`. |

Bloques de teoría que sabe pintar el motor:

- Un texto suelto `{es, ca}`: un párrafo.
- `{ "tipo": "titulo", "texto": {es, ca} }`: un encabezado.
- `{ "tipo": "lista", "texto": {es, ca} }`: un bloque destacado.

Cualquier otro tipo (vídeo, imagen…) no existe en el motor genérico y el
validador lo rechaza.

### Actividad `tarjetas` (clasificar)

| Campo | Reglas |
|---|---|
| `tipo` | `"tarjetas"`. |
| `instruccion` | `{es, ca}`: qué hay que hacer. |
| `opciones` | Al menos 2 categorías; cada una con `valor` único (texto corto sin espacios, no se ve) y `texto` `{es, ca}` (lo que se ve). |
| `tarjetas` | Al menos 1; cada una con `nombre` y `explicacion` `{es, ca}` y `categoria` igual a uno de los `valor` de las opciones. |

### Actividad `elecciones` (preguntas)

| Campo | Reglas |
|---|---|
| `tipo` | `"elecciones"`. |
| `instruccion` | `{es, ca}`. |
| `rondas` | Al menos 1 pregunta; cada una con `pregunta` `{es, ca}` y `opciones`. |
| `opciones` de cada ronda | Al menos 2, sin textos repetidos, exactamente una con `"correcta": true` y el resto `false` (sin comillas). Cada opción lleva `texto` y `comentario` `{es, ca}`: el comentario se muestra al elegirla, acierte o falle. |

### `examen`, `diploma` y `glosario`

| Campo | Reglas |
|---|---|
| `examen.preguntas` | Al menos 2 preguntas. Cada una: `pregunta` `{es, ca}` y `opciones` como en `elecciones`, pero sin `comentario`: `texto` `{es, ca}` y `correcta` true/false, exactamente una correcta y sin textos repetidos. |
| `examen.umbralAprobado` | Fracción de aciertos para aprobar: número mayor que 0 y como máximo 1. `0.5` aprueba con la mitad; `1` exige todo correcto. |
| `diploma.titulo` | `{es, ca}`; sin diploma la materia no se puede terminar. |
| `glosario` | Al menos 1 término, sin repetidos; cada uno con `termino` y `definicion` `{es, ca}`. |

## Paso 2 · Validar

Con la terminal dentro de la carpeta del proyecto:

```bash
python3 herramientas/validar_contenido.py
```

**Lo que debe verse:** una línea `OK` por pieza, incluida la de tu
materia («materias/ejemplo-guia: materia semánticamente válida…»),
algún `AVISO` conocido y al final `FALLOS: 0` y `RESULTADO: VÁLIDO`.
Los avisos no son errores.

**Si hay fallos**, cada línea `FALLO` dice qué archivo y qué campo están
mal y cómo arreglarlo, en castellano llano. Arregla el primero, guarda y
vuelve a validar: a veces un solo despiste (una coma de más, una comilla
tipográfica) produce varios fallos seguidos. Errores frecuentes:

- **Falta un texto obligatorio o un `{es, ca}` incompleto**: compara con
  el ejemplo; casi siempre es una clave borrada o un idioma vacío.
- **Misión fuera de etapa o etapa vacía**: revisa `etapas[].misiones`
  frente a los `numero` de `misiones`.
- **Clave de almacenamiento repetida**: cambia `claveAlmacen` por una
  propia, con el convenio `byte-materia-<id>-progreso`.
- **Umbral imposible**: `umbralAprobado` debe estar entre 0 y 1, con
  punto decimal.
- **El archivo no se puede leer como JSON**: suele ser una coma tras el
  último elemento o comillas tipográficas pegadas desde un procesador de
  textos. Edita con un editor de texto plano.

## Paso 3 · Ensamblar

```bash
python3 herramientas/ensamblar.py --publico
```

**Lo que debe verse:** la lista de páginas generadas, entre ellas
`materia-ejemplo-guia.html`. El mapa de `index.html` gana un enlace a tu
materia con su nombre en el idioma activo. Nunca edites
`materia-<id>.html` ni `index.html` a mano: se regeneran y el siguiente
ensamblado pisaría tus cambios. Se edita el JSON y se reensambla.

## Paso 4 · Probar como alumna o alumno

1. Abre `materia-<id>.html` con doble clic.
2. Juega cada misión en castellano y en catalán (selector ES | CA).
3. Comprueba que el examen se abre solo al completar las misiones, que
   aprobarlo muestra el diploma y que al recargar la página las
   estrellas siguen ahí.
4. Si algo se ve mal, corrige el JSON, valida y reensambla.

El progreso guardado se normaliza al cargar, igual que el de la materia
principal: las estrellas se acotan por misión y, si los datos están
corruptos o a medias, se conserva todo lo válido, el original queda
apartado con fecha (`<claveAlmacen>-corrupto-AAAA-MM-DD`, caduca a los 30
días) y el mapa avisa de la recuperación con `textos.progresoRecuperado`.
Nada se pierde en silencio.

## Límites (sin decisiones de producto nuevas)

- Sin chat de Byte, sin herramientas de IA y sin actividades a medida:
  para eso hace falta código nuevo, no solo JSON. Los dos tipos de
  actividad son `tarjetas` y `elecciones`.
- Las respuestas correctas genéricas van en el JSON público, igual que
  los bancos de misiones actuales; es el residual documentado de SEG-03
  y la decisión sigue siendo de Juanjo.
- El catalán de una materia nueva también necesita firma de persona
  catalanohablante antes de darse por validado.
- Añadir una materia no publica nada: la puerta legal está abierta
  (`LICENCIA_PUBLICADA=true` desde la aprobación del responsable del
  17 dic 2026, sin revisión jurídica externa), pero desplegar sigue
  siendo un paso aparte y autorizado.
