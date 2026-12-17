// Pruebas de las acciones del cerebro de Byte: misiones, etapas, examen de
// bloque, pantallas, herramientas y ajustes pedidos en el chat.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
const porId = (id) => document.getElementById(id);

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

function responder(texto) {
  return aplicacion.elegirRespuesta(texto);
}

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

afterEach(() => {
  vi.useRealTimers();
  aplicacion.olvidarMemoriaByte();
  document.documentElement.setAttribute('data-tema', 'oscuro');
});

describe('cerebro: acciones de mision, etapa y continuar', () => {
  it('ir a mision sin perfil, inexistente, bloqueada y bien con accion', () => {
    aplicacion.estadoJuego = null;
    expect(responder('llevame a la mision 1').regla.id).toBe('accion-mision');
    expect(responder('llevame a la mision 1').estado).toBe('pensando');
    activar();
    expect(responder('llevame a la mision 99').estado).toBe('pensando');
    expect(responder('llevame a la mision 0').estado).toBe('pensando');
    const bloqueada = responder('llevame a la mision 41');
    expect(bloqueada.estado).toBe('pensando');
    vi.useFakeTimers();
    const bien = responder('llevame a la mision 1');
    expect(bien.estado).toBe('contento');
    expect(bien.texto).toContain(aplicacion.listaMisiones[0].titulo);
    bien.despues();
    vi.advanceTimersByTime(450);
    expect(porId('vista-mision-1').hidden).toBe(false);
  });

  it('mision sin verbo corto si, largo no; pregunta de informacion no', () => {
    activar();
    expect(responder('mision 1').regla.id).toBe('accion-mision');
    expect(responder('cosas sobre la mision 1 de verdad').regla.id)
      .not.toBe('accion-mision');
    expect(responder('que es la mision 1').regla.id).not.toBe('accion-mision');
  });

  it('ir a etapa: primera pendiente, todas hechas, inexistente y sin perfil', () => {
    const perfil = activar();
    perfil.completadas[0] = true;
    const r = responder('llevame a la etapa 1');
    expect(r.texto).toContain(aplicacion.listaMisiones[1].titulo);
    completarEtapa(perfil, 1);
    expect(responder('llevame a la etapa 1').texto).toContain(aplicacion.listaMisiones[0].titulo);
    expect(responder('llevame a la etapa 99').estado).toBe('pensando');
    expect(responder('llevame a la etapa 0').estado).toBe('pensando');
    aplicacion.estadoJuego = null;
    expect(responder('llevame a la etapa 1').estado).toBe('pensando');
  });

  it('continuar: sin perfil, mision pendiente, examen, espera y todo hecho', () => {
    aplicacion.estadoJuego = null;
    expect(responder('continua').regla.id).toBe('accion-continuar');
    const perfil = activar();
    expect(responder('sigue jugando por donde iba').texto)
      .toContain(aplicacion.listaMisiones[0].titulo);
    expect(responder('que es continuar').regla.id).not.toBe('accion-continuar');
    expect(responder('quiero seguir con otra cosa distinta').regla.id)
      .not.toBe('accion-continuar');
    completarEtapa(perfil, 1);
    const examen = responder('continua');
    expect(examen.regla.id).toBe('accion-continuar');
    expect(examen.estado).toBe('contento');
    perfil.examenes[1] = {
      aprobado: false, mejor: 0, ultimo: 0, intentos: 1,
      heredado: false, ultimoDia: aplicacion.fechaLocalIso()
    };
    expect(responder('continua').estado).toBe('pensando');
    perfil.completadas = perfil.completadas.map(() => true);
    perfil.examenes = {};
    aplicacion.listaEtapas.forEach((etapa) => {
      perfil.examenes[etapa.numero] = {
        aprobado: true, mejor: 10, ultimo: 10, intentos: 1,
        heredado: false, ultimoDia: '2000-01-01'
      };
    });
    const todo = responder('continua');
    expect(todo.estado).toBe('celebrando');
  });
});

describe('cerebro: examen de bloque', () => {
  it('informacion, sin perfil, no existe, no disponible y bien', () => {
    activar();
    expect(responder('como apruebo el examen del bloque 1').regla.id).toBe('examen');
    expect(responder('si suspendo el examen de bloque que pasa').regla.id).toBe('examen');
    aplicacion.estadoJuego = null;
    expect(responder('hazme el examen del bloque 1').estado).toBe('pensando');
    const perfil = activar();
    expect(responder('llevame al examen del bloque 9').estado).toBe('pensando');
    expect(responder('llevame al examen del bloque 1').estado).toBe('pensando');
    completarEtapa(perfil, 1);
    vi.useFakeTimers();
    const bien = responder('hazme el examen del bloque 1');
    expect(bien.estado).toBe('contento');
    bien.despues();
    vi.advanceTimersByTime(450);
    expect(document.querySelector('[id^="vista-examen"]')).not.toBeNull();
  });

  it('hecho hoy, reloj atrasado y en curso se puede retomar', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: false, mejor: 4, ultimo: 4, intentos: 1,
      heredado: false, ultimoDia: aplicacion.fechaLocalIso()
    };
    const hoy = responder('llevame al examen del bloque 1');
    expect(hoy.estado).toBe('pensando');
    expect(hoy.texto).toContain('4');
    perfil.examenes[1].ultimoDia = '2999-01-01';
    expect(responder('llevame al examen del bloque 1').texto).toContain('2999');
    perfil.examenes[1].ultimoDia = aplicacion.fechaLocalIso();
    perfil.examenEnCurso = {
      etapa: 1, dia: aplicacion.fechaLocalIso(), indice: 0, respuestas: [], semilla: 1
    };
    expect(responder('llevame al examen del bloque 1').estado).toBe('contento');
  });
});

describe('cerebro: pantalla y herramienta', () => {
  it('pantalla con perfil, sin perfil, no disponible y accion real', () => {
    // Regresion: PANTALLAS_DE_BYTE (JSON) no traia ir/disponible y el
    // despues de accion-pantalla lanzaba al ejecutarse. Ahora el JSON trae
    // el id y ACCIONES_DE_PANTALLA asocia la accion real en el motor.
    aplicacion.PANTALLAS_DE_BYTE.forEach((pantalla) => {
      expect(aplicacion.ACCIONES_DE_PANTALLA[pantalla.id], pantalla.id).toBeTruthy();
      expect(typeof aplicacion.ACCIONES_DE_PANTALLA[pantalla.id].ir).toBe('function');
    });
    aplicacion.estadoJuego = null;
    expect(responder('abre el mapa').estado).toBe('pensando');
    expect(responder('abre el glosario').regla.id).toBe('accion-pantalla');
    const perfil = activar();
    // Diploma aun no disponible: bloque 1 sin superar.
    expect(responder('abre el diploma').estado).toBe('pensando');
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: true, mejor: 9, ultimo: 9, intentos: 1,
      heredado: false, ultimoDia: '2000-01-01'
    };
    vi.useFakeTimers();
    const bien = responder('abre el diploma');
    expect(bien.estado).toBe('contento');
    bien.despues();
    vi.advanceTimersByTime(450);
    expect(porId('vista-diploma').hidden).toBe(false);
    const mapa = responder('abre el mapa');
    mapa.despues();
    vi.advanceTimersByTime(450);
    expect(porId('vista-mapa').hidden).toBe(false);
    expect(responder('que es el mapa').regla.id).not.toBe('accion-pantalla');
    // Un id de pantalla sin accion asociada lleva al mapa, no rompe.
    aplicacion.PANTALLAS_DE_BYTE.push(
      { id: 'inventada', nombre: 'la inventada', objetos: ['pantalla inventada'], perfil: false });
    try {
      const inventada = responder('abre la pantalla inventada');
      expect(inventada.estado).toBe('contento');
      inventada.despues();
      vi.advanceTimersByTime(450);
      expect(porId('vista-mapa').hidden).toBe(false);
    } finally {
      aplicacion.PANTALLAS_DE_BYTE.pop();
    }
  });

  it('herramienta con verbo, repaso sin verbo e informacion no', () => {
    activar();
    vi.useFakeTimers();
    const datos = responder('revisa mis datos');
    expect(datos.regla.id).toBe('accion-herramienta');
    datos.despues();
    vi.advanceTimersByTime(450);
    expect(porId('ventana-herramientas').hasAttribute('open')).toBe(true);
    expect(responder('repaso').regla.id).toBe('accion-herramienta');
    expect(responder('que es un prompt').regla.id).not.toBe('accion-herramienta');
    const prompt = responder('mejora mi prompt');
    expect(prompt.regla.id).toBe('accion-herramienta');
  });
});

describe('cerebro: ajustes', () => {
  it('tema claro, oscuro e invertir el actual', () => {
    activar();
    document.documentElement.setAttribute('data-tema', 'oscuro');
    let r = responder('pon el modo claro');
    expect(r.regla.id).toBe('accion-ajuste');
    r.despues();
    expect(document.documentElement.getAttribute('data-tema')).toBe('claro');
    r = responder('pon el modo noche');
    r.despues();
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro');
    r = responder('cambia el tema');
    r.despues();
    expect(document.documentElement.getAttribute('data-tema')).toBe('claro');
    r = responder('cambia el tema');
    r.despues();
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro');
  });

  it('texto comodo y menos movimiento con orden e inversion', () => {
    activar();
    aplicacion.guardarComodidad({ texto: false, movimiento: false });
    aplicacion.aplicarComodidad({ texto: false, movimiento: false });
    let r = responder('activa el texto comodo');
    r.despues();
    expect(aplicacion.leerComodidad().texto).toBe(true);
    r = responder('desactiva el texto comodo');
    r.despues();
    expect(aplicacion.leerComodidad().texto).toBe(false);
    r = responder('cambia el texto comodo');
    r.despues();
    expect(aplicacion.leerComodidad().texto).toBe(true);
    r = responder('quita las animaciones');
    r.despues();
    expect(aplicacion.leerComodidad().movimiento).toBe(true);
    r = responder('pon las animaciones');
    r.despues();
    expect(aplicacion.leerComodidad().movimiento).toBe(false);
    r = responder('activa menos movimiento');
    r.despues();
    expect(aplicacion.leerComodidad().movimiento).toBe(true);
    r = responder('sin confeti');
    expect(r.regla.id).toBe('accion-ajuste');
    r.despues();
    expect(aplicacion.leerComodidad().movimiento).toBe(true);
    aplicacion.guardarComodidad({ texto: false, movimiento: false });
  });

  it('sonido, vibracion y voz con perfil, sin perfil y sin soporte', () => {
    aplicacion.estadoJuego = null;
    expect(responder('apaga el sonido').estado).toBe('pensando');
    const perfil = activar({ sonido: true, vibracion: true, voz: false });
    let r = responder('apaga el sonido');
    r.despues();
    expect(perfil.sonido).toBe(false);
    r = responder('enciende el sonido');
    r.despues();
    expect(perfil.sonido).toBe(true);
    r = responder('cambia el sonido');
    r.despues();
    expect(perfil.sonido).toBe(false);
    r = responder('sin vibracion');
    r.despues();
    expect(perfil.vibracion).toBe(false);
    r = responder('activa que me leas en voz alta');
    expect(r.regla.id).toBe('accion-ajuste');
    r.despues();
    expect(perfil.voz).toBe(true);
    const vibrate = navigator.vibrate;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    expect(responder('activa la vibracion').estado).toBe('pensando');
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate });
    const sintesis = window.speechSynthesis;
    delete window.speechSynthesis;
    expect(responder('activa que me leas en voz alta').estado).toBe('pensando');
    window.speechSynthesis = sintesis;
  });
});

describe('cerebro: seguimiento, progreso y recomendaciones', () => {
  it('seguimiento de termino facil, ejemplo y mision; memoria caduca', () => {
    activar();
    const termino = responder('que es un prompt');
    expect(termino.regla.id).toBe('termino');
    expect(responder('explicalo mas facil').regla.id).toBe('seguimiento-facil');
    expect(responder('y un ejemplo').regla.id).toBe('seguimiento-ejemplo');
    expect(responder('donde lo practico').regla.id).toBe('seguimiento-mision');
    responder('hola');
    responder('gracias');
    responder('adios');
    responder('hola');
    expect(responder('y un ejemplo').regla.id).not.toBe('seguimiento-ejemplo');
  });

  it('seguimiento de herramienta precio, edad, ojo y sirve', () => {
    activar();
    const herramienta = aplicacion.listaHerramientasIA[0];
    const r = responder('que es ' + herramienta.nombre);
    expect(['herramienta-concreta', 'termino', 'seguimiento-herramienta'])
      .toContain(r.regla.id);
    aplicacion.memoriaByte.herramienta = herramienta;
    aplicacion.memoriaByte.termino = null;
    aplicacion.memoriaByte.turnos = 0;
    expect(responder('es gratis').texto.length).toBeGreaterThan(10);
    aplicacion.memoriaByte.turnos = 0;
    expect(responder('que edad hay que tener').texto).toContain(herramienta.nombre);
    aplicacion.memoriaByte.turnos = 0;
    expect(responder('que ojo hay que tener').texto).toContain(herramienta.nombre);
    aplicacion.memoriaByte.turnos = 0;
    expect(responder('para que sirve').texto).toContain(herramienta.nombre);
  });

  it('progreso con racha y sin racha, avatar y pista de mision', () => {
    const perfil = activar();
    perfil.estrellasPorMision[0] = 3;
    perfil.completadas[0] = true;
    perfil.racha = { dias: [aplicacion.fechaLocalIso()], ultimoDia: aplicacion.fechaLocalIso(), mejor: 1 };
    const progreso = responder('cuantas estrellas llevo');
    expect(progreso.regla.id).toBe('progreso');
    expect(progreso.texto).toContain('3');
    perfil.racha = { dias: [], ultimoDia: '', mejor: 0 };
    expect(responder('como voy').regla.id).toBe('progreso');
    expect(responder('como consigo piezas para mi avatar').regla.id).toBe('avatar');
    aplicacion.mostrarVista('vista-mision-1');
    expect(responder('dame una pista').texto.length).toBeGreaterThan(10);
    aplicacion.mostrarVista('vista-mapa');
    expect(responder('dame una pista').regla.id).toBe('pista');
  });

  it('herramientas por necesidad y general, datos con arroba y numero', () => {
    activar();
    ['que ia uso para programar en python',
      'que herramienta sirve para dibujar una imagen',
      'que app uso para hacer un video',
      'que ia sirve para musica y canciones',
      'que herramienta uso para estudiar y resumir apuntes',
      'que ia uso para escribir una redaccion',
      'que ia me recomiendas'].forEach((texto) => {
      const r = responder(texto);
      expect(r.regla.id, texto).toBe('herramientas-general');
      expect(r.texto.length).toBeGreaterThan(20);
    });
    expect(responder('que ia').regla.id).toBe('herramientas-general');
    expect(responder('mi usuario es @ana').regla.id).toBe('datos');
    expect(responder('mi numero es 612345678').regla.id).toBe('datos');
  });

  it('palabra parecida no confunde y alias exacto', () => {
    expect(aplicacion.palabraParecida('clave', 'clavo')).toBe(false);
    expect(aplicacion.palabraParecida('prompt', 'prompt')).toBe(true);
    expect(aplicacion.palabraParecida('casa', 'caza')).toBe(false);
    expect(aplicacion.buscarCoincidenciaDeAlias('que es un prompt', 'prompt')).toBe('prompt');
    expect(aplicacion.buscarCoincidenciaDeAlias('nada que ver', 'prompt')).toBeNull();
    expect(aplicacion.verboDeOrden(aplicacion.crearContextoDePregunta('abre el mapa'))).toBe('abre');
    expect(aplicacion.verboDeOrden(aplicacion.crearContextoDePregunta('hola'))).toBeNull();
    expect(aplicacion.numeroDeMision(aplicacion.crearContextoDePregunta('mision 12'))).toBe(12);
    expect(aplicacion.numeroDeEtapa(aplicacion.crearContextoDePregunta('etapa 3'))).toBe(3);
  });
});
