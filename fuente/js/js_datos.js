    'use strict';

    /* =====================================================================
       1. DATOS DEL JUEGO
       --------------------------------------------------------------------
       Constantes y listas del juego (misiones, etapas, glosario, tarjetas
       y rondas de cada actividad), leídas de contenido/es/datos.json con
       contenidoJSON. Aquí solo se les da nombre; el contenido vive en el
       JSON. Al final se registra el módulo ai-criterio en ByteModulos.
       ===================================================================== */

    // Claves del almacenamiento local del navegador
    const CLAVE_ALMACEN = contenidoJSON('es/datos').CLAVE_ALMACEN;
    const CLAVE_ALMACEN_V2 = contenidoJSON('es/datos').CLAVE_ALMACEN_V2;  // versión anterior (7 misiones)
    const CLAVE_ALMACEN_V1 = contenidoJSON('es/datos').CLAVE_ALMACEN_V1;     // versión más antigua (un solo usuario)
    const CLAVE_TEMA = contenidoJSON('es/datos').CLAVE_TEMA;

    const TOTAL_MISIONES = contenidoJSON('es/datos').TOTAL_MISIONES;
    const ESTRELLAS_POR_MISION = contenidoJSON('es/datos').ESTRELLAS_POR_MISION;
    const TOTAL_ESTRELLAS = contenidoJSON('es/datos').TOTAL_ESTRELLAS;
    const MAXIMO_PERFILES = contenidoJSON('es/datos').MAXIMO_PERFILES;
    const NOMBRE_GUIA = contenidoJSON('es/datos').NOMBRE_GUIA;
    const FECHA_REVISION_HERRAMIENTAS = contenidoJSON('es/datos').FECHA_REVISION_HERRAMIENTAS;
    const RUBRICA_DOCENTE_EXAMEN_FINAL = contenidoJSON('es/datos').rubricaDocenteExamenFinal;
    const PROGRESION_CURRICULAR = contenidoJSON('es/datos').progresionCurricular;

    // Avatar: se monta con cuatro piezas (cabeza, cara, color y efecto) y se guarda como texto «cabeza.cara.color.efecto».
    // Cada pieza se desbloquea al llegar a un nivel: 1 = NPC, 2 = Aprendiz, 3 = Pro, 4 = Crack, 5 = Leyenda.
    const AVATAR_INICIAL = contenidoJSON('es/datos').AVATAR_INICIAL;
    const cabezasAvatar = contenidoJSON('es/datos').cabezasAvatar;
    const carasAvatar = contenidoJSON('es/datos').carasAvatar;
    const coloresAvatar = contenidoJSON('es/datos').coloresAvatar;
    const efectosAvatar = contenidoJSON('es/datos').efectosAvatar;
    // Skins: combinaciones ya montadas. Se desbloquean cuando están desbloqueadas todas sus piezas.
    const aspectosAvatar = contenidoJSON('es/datos').aspectosAvatar;

    // Los perfiles de versiones anteriores guardaban un emoticono, un identificador antiguo (a01…a12) o uno de los
    // primeros personajes de píxeles; todo eso se convierte en un avatar equivalente
    const personajesAvatarAntiguos = contenidoJSON('es/datos').personajesAvatarAntiguos;
    const valoresAvatarAntiguos = contenidoJSON('es/datos').valoresAvatarAntiguos;

    // La ruta de aprendizaje: 4 etapas que se desbloquean una tras otra
    const listaEtapas = contenidoJSON('es/datos').listaEtapas;

    // Glosario: cada término lleva su equivalente en español cuando es una palabra en inglés
    // Prueba rápida de las Lecciones A, B y C (dentro de «Quiero saber más»): 4 opciones, comentario por cada opción incorrecta y sin estrellas
    const listaMiniPreguntas = contenidoJSON('es/datos').listaMiniPreguntas;

    // Contacto de la ficha «Para familias y docentes»: escribe aquí un correo o un enlace (por ejemplo, el de tu centro). Si queda vacío, el apartado «Contacto» no se muestra.
    const CONTACTO_DE_LA_FICHA = contenidoJSON('es/datos').CONTACTO_DE_LA_FICHA;
    // La línea del pie con la licencia solo sale cuando se publica el LICENSE (lo cambia herramientas/publicar_licencia.py).
    const LICENCIA_PUBLICADA = contenidoJSON('es/datos').LICENCIA_PUBLICADA;  // true desde la aprobación del responsable del 2026-12-17, sin revisión jurídica externa (ver docs/REGISTRO_REVISION_LEGAL.md)

    // Retos aplicados opcionales (dentro de «Quiero saber más»): se escribe, se revisa con una lista y no dan estrellas ni se guardan
    const listaRetosAplicados = contenidoJSON('es/datos').listaRetosAplicados;

    const listaGlosario = contenidoJSON('es/datos').listaGlosario;

    // Explicación «más fácil» de cada término, para cuando alguien no lo ha entendido a la primera
    const explicacionesFaciles = contenidoJSON('es/datos').explicacionesFaciles;
    listaGlosario.forEach(function (entrada) { entrada.facil = explicacionesFaciles[entrada.termino] || entrada.definicion; });

    // Niveles del jugador según las estrellas que lleva (hay 126 en total: los tres últimos niveles dan sentido a las etapas de agentes y academias)
    const listaNivelesJugador = contenidoJSON('es/datos').listaNivelesJugador;

    // Las 42 misiones. Cada una trae su explicación (HTML) y los textos de su actividad.
    const listaMisiones = contenidoJSON('es/datos').listaMisiones;

    /* ---------------- Datos de las actividades ---------------- */

    // Misión 1: tarjetas de entrenamiento (primaria)
    const listaTarjetasEntrenamiento = contenidoJSON('es/datos').listaTarjetasEntrenamiento;
    const opcionesEntrenamiento = contenidoJSON('es/datos').opcionesEntrenamiento;

    // Misión 2: pistas para construir la instrucción (primaria)
    const listaPersonajes = contenidoJSON('es/datos').listaPersonajes;
    const listaAcciones = contenidoJSON('es/datos').listaAcciones;
    const listaEstilos = contenidoJSON('es/datos').listaEstilos;

    // Misión 3: rondas del detector de inventos (primaria). «correcta» = la frase inventada
    const listaRondasInvento = contenidoJSON('es/datos').listaRondasInvento;

    // Misión 4: tarjetas del semáforo de la privacidad (primaria, 2 colores)
    const listaTarjetasPrivacidadPrimaria = contenidoJSON('es/datos').listaTarjetasPrivacidadPrimaria;
    const opcionesPrivacidadPrimaria = contenidoJSON('es/datos').opcionesPrivacidadPrimaria;

    // Misión 5: tarjetas de regla escrita, ejemplos etiquetados o predicción
    const listaTarjetasReglasDatos = contenidoJSON('es/datos').listaTarjetasReglasDatos;
    const opcionesReglasDatos = contenidoJSON('es/datos').opcionesReglasDatos;

    // Misión 6: mensajes para entrenar el filtro de mensajes no deseados
    const listaMensajesNoDeseados = contenidoJSON('es/datos').listaMensajesSpam;
    const opcionesNoDeseadas = contenidoJSON('es/datos').opcionesSpam;

    // Misión 7: ingredientes de la instrucción (secundaria). La tarea es siempre la misma: explicar la fotosíntesis
    const listaRoles = contenidoJSON('es/datos').listaRoles;
    const listaNiveles = contenidoJSON('es/datos').listaNiveles;
    const listaFormatos = contenidoJSON('es/datos').listaFormatos;

    // Misión 8: bulos y datos inventados (secundaria). «correcta» = la frase falsa
    const listaRondasBulos = contenidoJSON('es/datos').listaRondasBulos;

    // Misión 9: semáforo de datos (secundaria, 3 opciones)
    const listaTarjetasPrivacidadSecundaria = contenidoJSON('es/datos').listaTarjetasPrivacidadSecundaria;
    const opcionesPrivacidadSecundaria = contenidoJSON('es/datos').opcionesPrivacidadSecundaria;

    // Misión 10: asistente de voz (sesgos)
    const listaHablantesPrueba = contenidoJSON('es/datos').listaHablantesPrueba;
    // «respuestas» indica si el sistema entiende a cada una de las 4 personas de la prueba
    const listaConjuntosEntrenamiento = contenidoJSON('es/datos').listaConjuntosEntrenamiento;
    const listaOpcionesSesgo = contenidoJSON('es/datos').listaOpcionesSesgo;

    // Misión 11: mapa de las IA (información) y rondas de elección
    const listaCategoriasIA = contenidoJSON('es/datos').listaCategoriasIA;

    const listaHerramientasIA = contenidoJSON('es/datos').listaHerramientasIA;

    const listaRondasHerramientas = contenidoJSON('es/datos').listaRondasHerramientas;

    // Misión 12: ¿IA o reglas fijas? (secundaria)
    const listaTarjetasVidaDiaria = contenidoJSON('es/datos').listaTarjetasVidaDiaria;
    const opcionesVidaDiaria = contenidoJSON('es/datos').opcionesVidaDiaria;

    // Misión 13: situaciones para decidir (secundaria)
    const listaSituaciones = contenidoJSON('es/datos').listaSituaciones;

    // Misión 16: ¿robot conversacional o agente? (agentes)
    const listaTarjetasAgentes = contenidoJSON('es/datos').listaTarjetasAgentes;
    const opcionesAgentes = contenidoJSON('es/datos').opcionesAgentes;

    // Misión 17: situaciones para supervisar a un agente
    const listaSituacionesAgente = contenidoJSON('es/datos').listaSituacionesAgente;

    // Misión 18: qué puede recordar la memoria de un agente de estudio
    const listaTarjetasMemoria = contenidoJSON('es/datos').listaTarjetasMemoria;
    const opcionesMemoria = contenidoJSON('es/datos').opcionesMemoria;

    // Misión 19: las 4 D (etapa 6)
    const listaTarjetas4D = contenidoJSON('es/datos').listaTarjetas4D;
    const opciones4D = contenidoJSON('es/datos').opciones4D;

    // Misión 20: situaciones en las que un modelo se despista
    const listaSituacionesModelo = contenidoJSON('es/datos').listaSituacionesModelo;

    // Misión 21: proyecto, artefacto o skill
    const listaTarjetasOrganizar = contenidoJSON('es/datos').listaTarjetasOrganizar;
    const opcionesOrganizar = contenidoJSON('es/datos').opcionesOrganizar;

    // Misión 22: herramienta, recurso o permiso
    const listaTarjetasConexion = contenidoJSON('es/datos').listaTarjetasConexion;
    const opcionesConexion = contenidoJSON('es/datos').opcionesConexion;

    // Misión 23: Instrucciones que mejoran paso a paso
    const listaTarjetasMision23 = contenidoJSON('es/datos').listaTarjetasMision23;
    const opcionesMision23 = contenidoJSON('es/datos').opcionesMision23;

    // Misión 24: Flujos con texto, imagen y análisis
    const listaTarjetasMision24 = contenidoJSON('es/datos').listaTarjetasMision24;
    const opcionesMision24 = contenidoJSON('es/datos').opcionesMision24;

    // Misión 25: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision25 = contenidoJSON('es/datos').laboratorioMision25;

    // Misión 26: Diseñar agentes: objetivos, herramientas y permisos
    const listaRondasMision26 = contenidoJSON('es/datos').listaRondasMision26;

    // Misión 27: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision27 = contenidoJSON('es/datos').laboratorioMision27;

    // Misión 28: Rutas prácticas: público, formato y límites
    const listaRondasMision28 = contenidoJSON('es/datos').listaRondasMision28;

    // Misión 29: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision29 = contenidoJSON('es/datos').laboratorioMision29;

    // Misión 30: Rendimiento, seguridad y costes en la nube
    const listaRondasMision30 = contenidoJSON('es/datos').listaRondasMision30;

    // Misión 31: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision31 = contenidoJSON('es/datos').laboratorioMision31;

    // Misión 32: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision32 = contenidoJSON('es/datos').laboratorioMision32;

    // Misión 33: Modelos abiertos frente a modelos cerrados
    const listaTarjetasMision33 = contenidoJSON('es/datos').listaTarjetasMision33;
    const opcionesMision33 = contenidoJSON('es/datos').opcionesMision33;

    // Misión 34: Transformers y ecosistemas abiertos
    const listaRondasMision34 = contenidoJSON('es/datos').listaRondasMision34;

    // Misión 35: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision35 = contenidoJSON('es/datos').laboratorioMision35;

    // Misión 36: RAG y sistemas con agentes
    const listaRondasMision36 = contenidoJSON('es/datos').listaRondasMision36;

    // Misión 37: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision37 = contenidoJSON('es/datos').laboratorioMision37;

    // Misión 38: Habilidades tecnológicas y criterio humano
    const listaRondasMision38 = contenidoJSON('es/datos').listaRondasMision38;

    // Misión 39: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision39 = contenidoJSON('es/datos').laboratorioMision39;

    // Misión 40: laboratorio (experimento con resultados escritos a mano)
    const laboratorioMision40 = contenidoJSON('es/datos').laboratorioMision40;

    // Misión 41: Voces e imágenes falsas
    const listaRondasMision41 = contenidoJSON('es/datos').listaRondasMision41;

    // Misión 42: Cuándo no usar IA
    const listaRondasMision42 = contenidoJSON('es/datos').listaRondasMision42;

    // Misión 14: escenas con los errores típicos de las imágenes creadas con IA.
    // Los dibujos son ilustraciones propias. Cada zona se puede tocar; «error» indica si ahí hay un fallo.
    const listaEscenasUltrafalso = contenidoJSON('es/datos').listaEscenasUltrafalso;

    // Misión 15: duelo de instrucciones. «correcta» marca la instrucción que daría mejor resultado
    const listaRondasDuelo = contenidoJSON('es/datos').listaRondasDuelo;

    // Recursos externos de apoyo (se abren en otra pestaña y necesitan internet)
    const listaRecursos = contenidoJSON('es/datos').listaRecursos;



    /* === REGISTRO DEL MÓDULO ai-criterio (temario AI) (temario Byte IA Academy) ===
       El motor puede reutilizarse con otros temarios: otro archivo de datos
       registra otro id (ver modulos/README.md). */
    if (typeof ByteModulos !== 'undefined' && ByteModulos.registrar) {
      ByteModulos.registrar({
        id: 'ai-criterio',
        nombre: textoContenido('byte-ai-criterio-con-inteligencia-artificial'),
        descripcion: textoContenido('temario-de-inteligencia-artificial-para-1-o'),
        version: '2026.12',
        claveAlmacen: (typeof CLAVE_ALMACEN !== 'undefined' ? CLAVE_ALMACEN : 'chispa-ia-perfiles-v3'), // familia AI; valor antiguo para no perder progreso
        familia: 'AI',
        claveTema: (typeof CLAVE_TEMA !== 'undefined' ? CLAVE_TEMA : 'chispa-ia-tema'),
        totalMisiones: (typeof TOTAL_MISIONES !== 'undefined' ? TOTAL_MISIONES : listaMisiones.length),
        estrellasPorMision: (typeof ESTRELLAS_POR_MISION !== 'undefined' ? ESTRELLAS_POR_MISION : 3),
        etapas: listaEtapas,
        misiones: listaMisiones,
        glosario: listaGlosario,
        diploma: {
          nombreProducto: textoContenido('byte-ia-academy'),
          textoLogro: textoContenido('ha-completado-el-itinerario-de-inteligencia-artifici')
        },
        meta: {
          nombreGuia: (typeof NOMBRE_GUIA !== 'undefined' ? NOMBRE_GUIA : 'Byte'),
          fechaRevisionHerramientas: (typeof FECHA_REVISION_HERRAMIENTAS !== 'undefined' ? FECHA_REVISION_HERRAMIENTAS : ''),
          publico: textoContenido('1-o-de-eso-11-a-13'),
          ambito: 'España'
        }
      });
      ByteModulos.activar('ai-criterio');
    }
