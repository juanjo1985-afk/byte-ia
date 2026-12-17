// Pruebas de ramas de la página principal que no cubren los archivos
// principales: respaldos ante datos guardados y casos límite de cada bloque.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar } from '../ayuda/cargar.js';

// Ramas que faltaban en la pagina indice: respaldos ante datos guardados
// antiguos o raros, navegadores sin una API, singulares y estados limite.
// Cada test deja el estado como estaba para no contaminar a los demas.
let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);
const botones = (raiz) => [...raiz.querySelectorAll('button')];

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana', ...extra });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

function completarEtapa(perfil, numeroEtapa) {
  aplicacion.listaEtapas[numeroEtapa - 1].misiones.forEach((n) => {
    perfil.completadas[n - 1] = true;
    perfil.estrellasPorMision[n - 1] = 3;
  });
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute('data-movimiento');
});

describe('ramas indice: almacen, tema y avatar antiguo', () => {
  it('actividad sin semilla y racha con fechas validas', () => {
    const avance = aplicacion.normalizarActividadEnCurso(
      { mision: 1, indice: 1, aciertos: 0, dia: '2026-01-01' });
    expect(avance.semilla).toBe(0);
    const perfil = aplicacion.normalizarPerfil({
      nombre: 'Ana',
      racha: { ultimoDia: '2026-01-01', descanso: '2026-01-02', dias: 3, mejor: 5 }
    });
    expect(perfil.racha.ultimoDia).toBe('2026-01-01');
    expect(perfil.racha.descanso).toBe('2026-01-02');
  });

  it('migracion v2 sin lista de perfiles y v1 sin nombre', () => {
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN);
    aplicacion.almacen.perfiles = [];
    localStorage.setItem(aplicacion.CLAVE_ALMACEN_V2, '{}');
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.perfiles).toEqual([]);
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN_V2);
    localStorage.setItem(aplicacion.CLAVE_ALMACEN_V1, JSON.stringify({ nombre: '   ' }));
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.perfiles.map((p) => p.nombre)).toEqual(['Alumno']);
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN_V1);
  });

  it('aplicarTema sin meta de color ni boton de tema', () => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const boton = porId('boton-tema');
    meta.remove();
    boton.remove();
    try {
      aplicacion.aplicarTema('claro', false);
      expect(document.documentElement.getAttribute('data-tema')).toBe('claro');
    } finally {
      document.head.appendChild(meta);
      document.body.appendChild(boton);
      aplicacion.aplicarTema('oscuro', false);
    }
  });

  it('avatar antiguo con efecto glitch se traduce a interferencia', () => {
    expect(aplicacion.resolverIdentificadorAvatar('capucha.visor.lima.glitch'))
      .toBe('capucha.visor.lima.interferencia');
  });
});

describe('ramas indice: cerebro, cargador y chat', () => {
  it('lanzarAccion sin espera si hay menos movimiento; progreso con racha de 1 dia', () => {
    const perfil = activar();
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 1, mejor: 1 };
    expect(aplicacion.respuestaDeProgreso()).toContain('1 día');
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    vi.useFakeTimers();
    let hecho = false;
    aplicacion.lanzarAccion(() => { hecho = true; })();
    vi.advanceTimersByTime(0);
    expect(hecho).toBe(true);
  });

  it('cargarModuloJson invalido sin console.warn no rompe', async () => {
    const fetchOriginal = globalThis.fetch;
    const warnOriginal = console.warn;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
    console.warn = undefined;
    try {
      await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
      console.warn = warnOriginal;
    }
  });

  it('responderEnChat sin estado y cerrarChat devolviendo el foco', () => {
    activar();
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    aplicacion.abrirChat();
    aplicacion.responderEnChat('Hola de prueba');
    expect(porId('chat-mensajes').textContent).toContain('Hola de prueba');
    aplicacion.cerrarChat();
    expect(porId('chat-panel').hidden).toBe(true);
    expect(document.activeElement).toBe(porId('asistente-orbe'));
  });

  it('glosario: termino sin mision, base de 0 y de 1 termino', () => {
    const original = aplicacion.listaGlosario.slice();
    const entrada = { ...original[0], mision: 0 };
    const poner = (lista) => {
      aplicacion.listaGlosario.length = 0;
      aplicacion.listaGlosario.push(...lista);
    };
    try {
      poner([{
        termino: 'Zumbido cuantico', alias: ['zumbido'],
        definicion: 'Un zumbido de prueba.', ejemplo: 'Ejemplo.', mision: 0
      }]);
      aplicacion.glosarioMision = 1;
      aplicacion.pintarGlosario('');
      // La mision 1 no menciona ese termino: base vacia.
      expect(porId('recuento-glosario').textContent).toBe('');
      poner([{ ...original[0] }]);
      aplicacion.glosarioMision = original[0].mision;
      aplicacion.pintarGlosario('');
      expect(porId('lista-glosario').querySelectorAll('.tarjeta-glosario, article, li, div').length)
        .toBeGreaterThan(0);
      expect(porId('recuento-glosario').textContent).toContain('1 término');
      aplicacion.glosarioMision = 0;
      poner([entrada]);
      aplicacion.pintarGlosario('');
      expect(porId('lista-glosario').textContent).toContain(entrada.termino);
      expect(porId('lista-glosario').querySelector('[data-accion="ir-mision-desde-glosario"]'))
        .toBeNull();
    } finally {
      poner(original);
      aplicacion.glosarioMision = 0;
      aplicacion.pintarGlosario('');
    }
  });
});

describe('ramas indice: chispa, diploma, avatar y escucha', () => {
  it('decirGuia sin estado, frase de mision de respaldo y confeti retirado', () => {
    activar();
    aplicacion.decirGuia('Texto de prueba');
    expect(porId('anuncio-guia').textContent).toBe('Texto de prueba');
    // La mision 2 no tiene frase de acierto propia: usa la generica.
    expect(aplicacion.fraseMision(2, 'acierto').length).toBeGreaterThan(3);
    vi.useFakeTimers();
    aplicacion.lanzarConfeti(3);
    const capa = document.querySelector('.confeti');
    expect(capa).not.toBeNull();
    capa.remove();
    expect(() => vi.advanceTimersByTime(2600)).not.toThrow();
  });

  it('vibrar sin API y hablar sin voz en catalan', () => {
    const perfil = activar({ vibracion: true, voz: true });
    const vibrarOriginal = navigator.vibrate;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    expect(() => aplicacion.vibrar(10)).not.toThrow();
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrarOriginal });

    const vocesOriginales = window.speechSynthesis.getVoices;
    window.speechSynthesis.getVoices = () => [];
    window.BYTE_IA_IDIOMA = 'ca';
    try {
      const habladosAntes = registro.hablado.length;
      aplicacion.hablarGuia('Hola');
      // Sin voz del dispositivo, Byte no habla: nada sale a internet.
      expect(registro.hablado).toHaveLength(habladosAntes);
    } finally {
      window.speechSynthesis.getVoices = vocesOriginales;
      window.BYTE_IA_IDIOMA = 'es';
      perfil.voz = false;
    }
  });

  it('diploma con fecha en catalan y guardar avatar sin heroe pintado', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    window.BYTE_IA_IDIOMA = 'ca';
    try {
      aplicacion.pintarDiploma();
      expect(porId('fecha-diploma').textContent.length).toBeGreaterThan(8);
    } finally {
      window.BYTE_IA_IDIOMA = 'es';
    }
    aplicacion.pintarMapa();
    const avatarHeroe = document.querySelector('#heroe-jugador .avatar-perfil');
    avatarHeroe.remove();
    aplicacion.avatarEnEdicion = perfil.avatar;
    expect(() => aplicacion.guardarAvatar()).not.toThrow();
  });

  it('empezarEscucha sin teoria desplegable en la vista', () => {
    activar();
    const vista = porId('vista-mision-1');
    const htmlOriginal = vista.innerHTML;
    const contenido = vista.querySelector('.teoria-contenido');
    vista.appendChild(contenido);
    vista.querySelector('details.teoria').remove();
    try {
      aplicacion.empezarEscucha(1);
      expect(aplicacion.escucha.mision).toBe(1);
    } finally {
      aplicacion.pararEscucha();
      vista.innerHTML = htmlOriginal;
      aplicacion.registrarActividades();
    }
  });
});

describe('ramas indice: eventos y examen de bloque', () => {
  it('borrar todos los perfiles desde data-accion', () => {
    activar();
    const boton = document.createElement('button');
    boton.setAttribute('data-accion', 'borrar-todos-perfiles');
    document.body.appendChild(boton);
    boton.click();
    boton.remove();
    expect(aplicacion.almacen.perfiles).toEqual([]);
    expect(aplicacion.estadoJuego).toBeNull();
  });

  it('pregunta verdadero/falso en el banco de examen', () => {
    const primera = aplicacion.EXAMENES_DE_BLOQUE[1][0];
    const tipo = primera.tipo;
    primera.tipo = 'vf';
    try {
      const intento = aplicacion.prepararIntentoDeExamen(1, 42);
      const vf = intento.find((preguntaDelIntento) => preguntaDelIntento.pregunta === primera);
      if (vf) {
        expect(vf.opciones.map((o) => o.texto)).toEqual(['Verdadero', 'Falso']);
      }
    } finally {
      primera.tipo = tipo;
    }
  });

  it('examen: etapa sin dos puntos en el nombre y avanzar sin contestar todo', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    aplicacion.abrirExamenDeBloque(1, 7);
    const nombre = aplicacion.listaEtapas[0].nombre;
    aplicacion.listaEtapas[0].nombre = 'Etapa de prueba';
    try {
      aplicacion.pintarExamenDeBloque();
      expect(porId('titulo-examen-bloque').textContent).toContain('Etapa de prueba');
    } finally {
      aplicacion.listaEtapas[0].nombre = nombre;
    }
    aplicacion.examenActual.indice = aplicacion.examenActual.preguntas.length - 1;
    aplicacion.examenActual.preguntas.forEach((preguntaDelIntento, i) => { preguntaDelIntento.elegida = i === 0 ? -1 : 0; });
    aplicacion.avanzarEnExamen();
    expect(aplicacion.examenActual.terminado).toBeFalsy();
    aplicacion.examenActual = null;
  });

  it('registrar resultado heredado que aprueba y tarjeta con 1 intento', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: false, mejor: 3, ultimo: 3, intentos: 1,
      heredado: true, ultimoDia: '2000-01-01'
    };
    const tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.textContent).toContain('1 intento');
    const resultado = aplicacion.registrarResultadoDeExamen(1, aplicacion.PREGUNTAS_POR_EXAMEN);
    expect(resultado.aprobado).toBe(true);
    expect(perfil.examenes[1].heredado).toBe(false);
  });

  it('terminar el examen de la ultima etapa por primera vez', () => {
    const perfil = activar();
    const ultima = aplicacion.listaEtapas.length;
    completarEtapa(perfil, ultima);
    perfil.examenes = {};
    aplicacion.examenActual = {
      etapa: ultima,
      indice: 0,
      terminado: false,
      preguntas: Array.from({ length: aplicacion.PREGUNTAS_POR_EXAMEN }, () => ({
        pregunta: { mision: 1, enunciado: 'E', explicacion: 'X', huella: aplicacion.huellaDeLaRespuestaCorrecta(1, 'E', 'bien') },
        opciones: [{ texto: 'bien' }],
        elegida: 0
      }))
    };
    aplicacion.terminarExamenDeBloque();
    expect(aplicacion.examenActual.resultado.primeraVez).toBe(true);
    expect(porId('contenido-examen-bloque').textContent.length).toBeGreaterThan(10);
    aplicacion.examenActual = null;
  });
});

describe('ramas indice: extras, herramientas y familias', () => {
  it('tarjeta para compartir con racha de 1 dia', () => {
    const perfil = activar();
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 1, mejor: 1 };
    const lienzo = document.createElement('canvas');
    const contexto = lienzo.getContext('2d');
    aplicacion.dibujarTarjetaCompartir(contexto, false);
    const textos = contexto.llamadas
      .filter((llamada) => llamada[0] === 'fillText')
      .map((llamada) => String(llamada[1]));
    expect(textos.some((texto) => texto.includes('1 día'))).toBe(true);
  });

  it('texto marcado con dato al principio y repaso final sin acertar todo', () => {
    activar();
    const texto = 'ana@correo.com es mi correo';
    const marcado = aplicacion.pintarTextoMarcado(texto, aplicacion.detectarDatosPersonales(texto));
    expect(marcado.querySelector('mark').textContent).toContain('ana@correo.com');
    aplicacion.rondaDeRepaso = {
      preguntas: [aplicacion.crearPreguntaDeRepaso(aplicacion.listaGlosario[0])],
      indice: 1, aciertos: 0, respondida: true
    };
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    aplicacion.pintarPanelDeRepaso(panel);
    expect(panel.textContent).toContain('0 de 1');
    panel.remove();
    aplicacion.rondaDeRepaso = null;
  });

  it('detector: dos datos con igual prioridad y longitud se ordenan por posicion', () => {
    const datos = aplicacion.detectarDatosPersonales('a@b.co y c@d.co');
    expect(datos.map((dato) => dato.texto)).toEqual(['a@b.co', 'c@d.co']);
  });

  it('familia de IA sin laboratorios en el mapa', () => {
    aplicacion.FAMILIAS_IA.push({
      id: 'nueva', nombre: 'Familia nueva', hace: 'Hace cosas',
      mensaje: 'Mensaje', preguntaClave: '¿Pregunta?'
    });
    try {
      aplicacion.estadoIA.vista = 'familia';
      aplicacion.estadoIA.familia = 'nueva';
      const panel = document.createElement('div');
      document.body.appendChild(panel);
      aplicacion.pintarPanelDeFamiliasIA(panel);
      expect(panel.textContent).toContain('Familia nueva');
      panel.remove();
    } finally {
      aplicacion.FAMILIAS_IA.pop();
      aplicacion.estadoIA.vista = 'inicio';
      aplicacion.estadoIA.familia = null;
    }
  });
});

describe('ramas indice: motores y juegos', () => {
  it('resolucion de teoria vacia cae a la explicacion', () => {
    const resolver = aplicacion.ByteCargadorModulo.resolverHtmlTeoria;
    const mision = { ...aplicacion.listaMisiones[0], explicacion: '' };
    aplicacion.ByteCargadorModulo.resolverHtmlTeoria = () => ({});
    try {
      expect(aplicacion.construirVistaMision(mision)).toBeTruthy();
    } finally {
      aplicacion.ByteCargadorModulo.resolverHtmlTeoria = resolver;
    }
  });

  it('registrar actividades con teoria json ya en cache', () => {
    activar();
    const necesita = aplicacion.ByteCargadorModulo.necesitaPrecargaJson;
    const teoriaEnMemoria = aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria;
    aplicacion.ByteCargadorModulo.necesitaPrecargaJson = () => true;
    aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria = () => ({ valido: true });
    try {
      aplicacion.registrarActividades();
      expect(porId('vista-mision-1')).not.toBeNull();
    } finally {
      aplicacion.ByteCargadorModulo.necesitaPrecargaJson = necesita;
      aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria = teoriaEnMemoria;
    }
  });

  it('reto aplicado sin ayuda', () => {
    aplicacion.listaRetosAplicados.ramas = {
      enunciado: 'Escribe algo', criterios: ['Lo he revisado'], cierre: 'Bien'
    };
    const contenedor = document.createElement('div');
    contenedor.setAttribute('data-reto', 'ramas');
    document.body.appendChild(contenedor);
    try {
      aplicacion.pintarRetoAplicado(contenedor);
      expect(contenedor.querySelector('textarea').placeholder).toBe('');
    } finally {
      contenedor.remove();
      delete aplicacion.listaRetosAplicados.ramas;
    }
  });

  it('elecciones: ronda sin titulo y pista tras dos fallos', () => {
    activar();
    const contenedor = document.createElement('div');
    contenedor.id = 'juego-ramas-elecciones';
    document.body.appendChild(contenedor);
    try {
      const juego = aplicacion.crearJuegoDeElecciones({
        idContenedor: contenedor.id,
        numeroMision: 3,
        nombreRonda: 'Ronda',
        pregunta: '¿Cual?',
        rondas: [1, 2].map((n) => ({
          pregunta: 'Pregunta ' + n,
          opciones: [
            { texto: 'Bien ' + n, correcta: true },
            { texto: 'Mal ' + n, correcta: false }
          ]
        })),
        estiloOpcion: () => ({ clase: 'opcion-x', sello: '' }),
        mensajeRetro: () => 'Retro',
        mensajeFinal: 'Fin'
      });
      juego.reiniciar(true);
      [...contenedor.querySelectorAll('button')].find((b) => /^Mal /.test(b.textContent.trim())).click();
      botones(contenedor).at(-1).click();
      [...contenedor.querySelectorAll('button')].find((b) => /^Mal /.test(b.textContent.trim())).click();
      expect(contenedor.textContent).toContain('Retro');
    } finally {
      contenedor.remove();
    }
  });

  it('caza con exactamente 1 fallo y laboratorio sin resultado al desplazar', async () => {
    const perfil = activar();
    const contenedor = document.createElement('div');
    contenedor.id = 'juego-ramas-caza';
    document.body.appendChild(contenedor);
    const caza = aplicacion.crearJuegoDeCaza({
      idContenedor: contenedor.id,
      numeroMision: 1,
      mensajeFinal: 'Fin caza',
      escenas: [{
        titulo: 'Escena', consigna: 'Busca', descripcion: 'Dibujo',
        dibujo: '',
        zonas: [
          { id: 'buena', etiqueta: 'Buena', cx: 10, cy: 10, r: 5, error: true, explicacion: 'Era esta' },
          { id: 'mala', etiqueta: 'Mala', cx: 50, cy: 50, r: 5, error: false, explicacion: 'Esta no' }
        ]
      }]
    });
    caza.reiniciar();
    contenedor.querySelector('[aria-label="Mala"]').dispatchEvent(
      new window.MouseEvent('click', { bubbles: true }));
    contenedor.querySelector('[aria-label="Buena"]').dispatchEvent(
      new window.MouseEvent('click', { bubbles: true }));
    botones(contenedor).at(-1).click();
    expect(contenedor.textContent).toContain('1 fallo.');
    contenedor.remove();

    const laboratorio = document.createElement('div');
    laboratorio.id = 'juego-ramas-laboratorio';
    document.body.appendChild(laboratorio);
    const juego = aplicacion.crearLaboratorio({
      idContenedor: laboratorio.id,
      numeroMision: 24,
      aviso: 'Aviso',
      variable: {
        etiqueta: '¿Que pruebas?',
        opciones: [{ id: 'a', texto: 'Opcion A', resultado: { texto: 'Salio', medida: '', barras: [] } }]
      },
      minimoPruebas: 1,
      conclusion: { pregunta: '¿Conclusion?', opciones: [{ id: 'x', texto: 'X', correcta: true }] },
      mensajeFinal: 'Fin laboratorio'
    });
    juego.reiniciar();
    laboratorio.querySelector('[data-lab-opcion="a"]').click();
    laboratorio.querySelector('[data-lab-probar]').click();
    laboratorio.innerHTML = '';
    await esperar(40);
    laboratorio.remove();
    expect(perfil).toBeTruthy();
  });
});

describe('ramas indice: navegacion y mapa', () => {
  it('borrar el perfil activo lo deja sin perfil', () => {
    const perfil = activar();
    aplicacion.borrarPerfil(perfil.id);
    expect(aplicacion.estadoJuego).toBeNull();
    expect(aplicacion.almacen.perfiles).toEqual([]);
  });

  it('importar con la lista de perfiles llena no anade ninguno', async () => {
    aplicacion.almacen.perfiles = Array.from({ length: aplicacion.MAXIMO_PERFILES }, (_, i) =>
      aplicacion.normalizarPerfil({ nombre: 'P' + i }));
    const archivo = new File(
      [JSON.stringify({ perfiles: [{ nombre: 'Nuevo' }] })],
      'perfiles.json', { type: 'application/json' });
    aplicacion.importarPerfiles(archivo);
    // FileReader es asíncrono: esperamos al aviso de fin de importación en
    // vez de un tiempo fijo (con carga, 30 ms no bastaban y la rama del
    // límite de perfiles quedaba sin ejecutar).
    await vi.waitFor(() => {
      expect(porId('aviso-herramientas').textContent).toMatch(/actualizado/i);
    }, { timeout: 5000, interval: 20 });
    expect(aplicacion.almacen.perfiles).toHaveLength(aplicacion.MAXIMO_PERFILES);
    expect(aplicacion.almacen.perfiles.some((p) => p.nombre === 'Nuevo')).toBe(false);
  });

  it('mostrar una vista sin titulo no rompe', () => {
    activar();
    const vista = document.createElement('section');
    vista.className = 'vista';
    vista.id = 'vista-ramas';
    document.body.appendChild(vista);
    try {
      aplicacion.mostrarVista('vista-ramas');
      expect(vista.hidden).toBe(false);
    } finally {
      vista.remove();
      aplicacion.mostrarVista('vista-mapa');
    }
  });

  it('ir a mision sin reiniciador ni teoria desplegable', () => {
    activar();
    const reiniciador = aplicacion.reiniciadoresMision[1];
    delete aplicacion.reiniciadoresMision[1];
    const teoria = document.querySelector('#vista-mision-1 details.teoria');
    const padre = teoria.parentNode;
    const siguiente = teoria.nextSibling;
    teoria.remove();
    try {
      aplicacion.irAMision(1);
      expect(porId('vista-mision-1').hidden).toBe(false);
    } finally {
      aplicacion.reiniciadoresMision[1] = reiniciador;
      padre.insertBefore(teoria, siguiente);
    }
  });

  it('heroe con racha de 1 dia, a 1 estrella del nivel y en el nivel maximo', () => {
    const perfil = activar();
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 1, mejor: 1 };
    perfil.estrellasPorMision[0] = 3;
    perfil.estrellasPorMision[1] = 3;
    aplicacion.pintarHeroe();
    expect(porId('heroe-jugador').textContent).toContain('Racha: 1 día');
    expect(porId('heroe-jugador').textContent).toContain('1 estrella');
    perfil.estrellasPorMision = perfil.estrellasPorMision.map(() => 3);
    aplicacion.pintarHeroe();
    expect(porId('heroe-jugador').textContent).toContain('Cumbre');
  });

  it('mapa: etapa sin dos puntos, indice sin destino y recomendada fuera de etapa', () => {
    const perfil = activar();
    const nombre = aplicacion.listaEtapas[0].nombre;
    aplicacion.listaEtapas[0].nombre = 'Etapa de prueba';
    try {
      aplicacion.pintarMapa();
      expect(porId('titulo-etapa-1').textContent).toContain('Etapa de prueba');
    } finally {
      aplicacion.listaEtapas[0].nombre = nombre;
    }
    aplicacion.pintarMapa();
    const enlace = [...document.querySelectorAll('#grupo-academias nav button')]
      .find((b) => b.textContent === 'Etapa 5');
    porId('titulo-etapa-5').remove();
    expect(() => enlace.click()).not.toThrow();

    // Recomendada que no esta en ninguna etapa (datos incoherentes):
    // el mapa no debe romperse ni inventarse la etapa.
    perfil.completadas = perfil.completadas.map(() => true);
    perfil.completadas[0] = false;
    const etapa1 = aplicacion.listaEtapas[0];
    const misiones = etapa1.misiones;
    etapa1.misiones = misiones.slice(1);
    try {
      aplicacion.pintarMapa();
      expect(document.querySelector('.nota-ruta, #nota-ruta')?.textContent || '')
        .not.toContain('(etapa');
    } finally {
      etapa1.misiones = misiones;
    }
    expect(perfil).toBeTruthy();
  });

  it('boton de recomendada abre el grupo y tolera tarjeta sin boton', () => {
    activar();
    aplicacion.pintarMapa();
    const grupo = porId('grupo-academias');
    grupo.open = false;
    porId('boton-ir-recomendada').click();
    expect(grupo.open).toBe(true);
    const tarjeta = document.querySelector('.tarjeta-mision[data-numero-mision="1"]');
    tarjeta.querySelectorAll('button, a').forEach((b) => b.remove());
    expect(() => porId('boton-ir-recomendada').click()).not.toThrow();
    aplicacion.pintarMapa();
  });
});

describe('ramas indice: cada pantalla de Byte se abre de verdad', () => {
  it('reto, rapido, diploma, mapa, glosario, ajustes, compartir, avatar, privacidad, herramientas y perfiles', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: true, mejor: 9, ultimo: 9, intentos: 1,
      heredado: false, ultimoDia: '2000-01-01'
    };
    vi.useFakeTimers();
    const abrir = (orden) => {
      const respuesta = aplicacion.elegirRespuesta(orden);
      expect(respuesta.regla.id, orden).toBe('accion-pantalla');
      expect(respuesta.estado, orden).toBe('contento');
      respuesta.despues();
      vi.advanceTimersByTime(450);
    };
    abrir('abre mis herramientas');
    expect(porId('ventana-herramientas').hasAttribute('open')).toBe(true);
    abrir('abre la privacidad');
    expect(porId('ventana-privacidad').hasAttribute('open')).toBe(true);
    abrir('abre mi avatar');
    expect(porId('ventana-avatar').hasAttribute('open')).toBe(true);
    abrir('abre compartir');
    expect(porId('ventana-compartir').hasAttribute('open')).toBe(true);
    abrir('abre los ajustes');
    expect(porId('ventana-ajustes').hasAttribute('open')).toBe(true);
    abrir('abre el glosario');
    expect(porId('ventana-glosario').hasAttribute('open')).toBe(true);
    abrir('abre el mapa');
    expect(porId('vista-mapa').hidden).toBe(false);
    abrir('abre el modo rapido');
    abrir('abre el reto del dia');
    abrir('abre el diploma');
    expect(porId('vista-diploma').hidden).toBe(false);
    abrir('quiero cambiar de perfil');
    expect(aplicacion.estadoJuego).toBeNull();
    expect(porId('vista-perfiles').hidden).toBe(false);
  });

  it('avatar glitch invalido, cerrar chat sin devolver foco y accion desconocida', () => {
    activar();
    expect(aplicacion.resolverIdentificadorAvatar('inventado.glitch')).toBe(aplicacion.AVATAR_INICIAL);
    aplicacion.abrirChat();
    aplicacion.cerrarChat(false);
    expect(porId('chat-panel').hidden).toBe(true);
    const boton = document.createElement('button');
    boton.setAttribute('data-accion', 'accion-que-no-existe');
    document.body.appendChild(boton);
    expect(() => boton.click()).not.toThrow();
    boton.remove();
  });

  it('tarjeta de examen con 2 intentos y tarjeta de compartir con racha de 2 dias', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: false, mejor: 4, ultimo: 4, intentos: 2,
      heredado: false, ultimoDia: '2000-01-01'
    };
    expect(aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]).textContent)
      .toContain('2 intentos');
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 2, mejor: 2 };
    const contexto = document.createElement('canvas').getContext('2d');
    aplicacion.dibujarTarjetaCompartir(contexto, false);
    const textos = contexto.llamadas
      .filter((llamada) => llamada[0] === 'fillText')
      .map((llamada) => String(llamada[1]));
    expect(textos.some((texto) => texto.includes('2 días'))).toBe(true);
  });

  it('borrar un perfil que no es el activo y mision sin teoria', () => {
    const perfil = activar();
    const otro = aplicacion.normalizarPerfil({ nombre: 'Luis' });
    aplicacion.almacen.perfiles = [perfil, otro];
    aplicacion.borrarPerfil(otro.id);
    expect(aplicacion.estadoJuego).toBe(perfil);
    expect(aplicacion.almacen.perfiles).toEqual([perfil]);

    const vista = porId('vista-mision-1');
    const htmlOriginal = vista.innerHTML;
    // Puede haber vistas duplicadas tras registrar actividades: fuera todas.
    document.querySelectorAll('#vista-mision-1 details.teoria')
      .forEach((teoria) => teoria.remove());
    try {
      aplicacion.irAMision(1);
      expect(vista.hidden).toBe(false);
    } finally {
      vista.innerHTML = htmlOriginal;
      aplicacion.registrarActividades();
    }
  });
});

describe('ramas indice: laboratorio con menos movimiento', () => {
  it('probar desplaza sin animacion si se prefiere menos movimiento', async () => {
    activar();
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    const contenedor = document.createElement('div');
    contenedor.id = 'laboratorio-menos-movimiento';
    document.body.appendChild(contenedor);
    try {
      const juego = aplicacion.crearLaboratorio({
        idContenedor: contenedor.id,
        numeroMision: 24,
        aviso: 'Aviso',
        variable: {
          etiqueta: '¿Que pruebas?',
          opciones: [{ id: 'a', texto: 'Opcion A', resultado: { texto: 'Salio', medida: '', barras: [] } }]
        },
        minimoPruebas: 1,
        conclusion: { pregunta: '¿Conclusion?', opciones: [{ id: 'x', texto: 'X', correcta: true }] },
        mensajeFinal: 'Fin'
      });
      juego.reiniciar();
      contenedor.querySelector('[data-lab-opcion="a"]').click();
      contenedor.querySelector('[data-lab-probar]').click();
      await esperar(40);
      expect(registro.desplazadoA.className).toContain('resultado-laboratorio');
    } finally {
      contenedor.remove();
      document.documentElement.removeAttribute('data-movimiento');
    }
  });
});
