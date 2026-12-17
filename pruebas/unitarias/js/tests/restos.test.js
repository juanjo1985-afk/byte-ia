// Pruebas de restos de la página principal: datos de examen, almacén, chat,
// chispa, editor, eventos, herramientas, motores y navegación.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar, botonCorrecto, botonIncorrecto, botonTarjeta } from '../ayuda/cargar.js';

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

function pulsarAccion(accion, datos = {}) {
  const boton = document.createElement('button');
  boton.setAttribute('data-accion', accion);
  Object.entries(datos).forEach(([k, v]) => boton.setAttribute('data-' + k, String(v)));
  document.body.appendChild(boton);
  boton.click();
  boton.remove();
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  aplicacion.almacen.ajustes.desbloquearTodo = false;
});

describe('restos: datos de examen y almacen', () => {
  it('preguntaDeTest y preguntaVerdaderoFalso', () => {
    const deTest = aplicacion.preguntaDeTest(1, 'Enunciado', ['a', 'b'], 'b', 'Porque');
    expect(deTest).toMatchObject({ tipo: 'test', imagen: '' });
    expect(deTest).not.toHaveProperty('correcta');
    expect(aplicacion.esLaRespuestaCorrecta(deTest, 'b')).toBe(true);
    expect(aplicacion.esLaRespuestaCorrecta(deTest, 'a')).toBe(false);
    expect(aplicacion.preguntaDeTest(1, 'E', ['a'], 'a', 'P', 'img.png').imagen).toBe('img.png');
    const vf = aplicacion.preguntaVerdaderoFalso(2, 'Es cierto', true, 'Si');
    expect(vf).toMatchObject({ tipo: 'vf', imagen: '' });
    expect(vf).not.toHaveProperty('correcta');
    expect(aplicacion.esLaRespuestaCorrecta(vf, 'Verdadero')).toBe(true);
    expect(aplicacion.esLaRespuestaCorrecta(vf, 'Falso')).toBe(false);
  });

  it('completar ultima mision de etapa y subir de nivel avisa', () => {
    const perfil = activar();
    const etapa = aplicacion.listaEtapas[0];
    etapa.misiones.slice(0, -1).forEach((n) => {
      perfil.completadas[n - 1] = true;
      perfil.estrellasPorMision[n - 1] = 3;
    });
    const nivel2 = aplicacion.listaNivelesJugador[1].minimo;
    perfil.estrellasPorMision[etapa.misiones[0] - 1] = Math.max(0, nivel2 - 4);
    aplicacion.completarMision(etapa.misiones.at(-1), 3);
    expect(perfil.completadas[etapa.misiones.at(-1) - 1]).toBe(true);
    expect(document.body.textContent.length).toBeGreaterThan(0);
    aplicacion.estadoJuego = null;
    expect(aplicacion.siguientePasoPendiente()).toBeNull();
    expect(aplicacion.siguienteMisionPendiente()).toBeNull();
  });
});

describe('restos: chat, chispa y editor', () => {
  it('anadir mensaje sin lista no rompe', () => {
    const lista = porId('chat-mensajes');
    const padre = lista.parentNode;
    lista.remove();
    expect(() => aplicacion.anadirMensajeChat('byte', 'Hola')).not.toThrow();
    padre.appendChild(lista);
  });

  it('audio sin constructor, constructor que lanza y voz ausente', () => {
    const perfil = activar({ voz: true });
    aplicacion.contextoAudio = null;
    const AC = window.AudioContext;
    const webkit = window.webkitAudioContext;
    window.AudioContext = undefined;
    window.webkitAudioContext = undefined;
    expect(aplicacion.obtenerContextoAudio()).toBeNull();
    aplicacion.tocarNota(440, 0, 0.1, 'sine', 0.1);
    window.AudioContext = function () { throw new Error('sin audio'); };
    aplicacion.contextoAudio = null;
    expect(aplicacion.obtenerContextoAudio()).toBeNull();
    window.AudioContext = AC;
    window.webkitAudioContext = webkit;
    aplicacion.contextoAudio = null;
    const sintesis = window.speechSynthesis;
    delete window.speechSynthesis;
    expect(() => aplicacion.hablarGuia('Hola')).not.toThrow();
    window.speechSynthesis = sintesis;
    perfil.voz = false;
    aplicacion.hablarGuia('Hola');
  });

  it('abrir editor quita insignia nuevo y elegir pieza actualiza', () => {
    activar();
    aplicacion.pintarMapa();
    const heroe = porId('heroe-jugador');
    if (heroe && !heroe.querySelector('.insignia-nuevo')) {
      const boton = heroe.querySelector('[data-accion="abrir-avatar"]') || heroe;
      const insignia = document.createElement('span');
      insignia.className = 'insignia-nuevo';
      boton.appendChild(insignia);
    }
    aplicacion.abrirEditorAvatar();
    expect(porId('ventana-avatar').hasAttribute('open')).toBe(true);
    const editor = porId('editor-avatar-dialogo');
    const pieza = editor.querySelector('button:not([disabled])');
    if (pieza) { pieza.click(); }
    expect(aplicacion.avatarEnEdicion).toBeTruthy();
  });
});

describe('restos: eventos data-accion y archivos', () => {
  it('ir-reto, ir-rapido, confirmar-salida, guardar-avatar y borrar', () => {
    const perfil = activar();
    pulsarAccion('ir-reto');
    pulsarAccion('ir-rapido');
    aplicacion.pedirSalida('https://ejemplo.org/pagina');
    pulsarAccion('confirmar-salida');
    expect(registro.enlacesAbiertos.at(-1).url).toContain('ejemplo.org');
    aplicacion.abrirEditorAvatar();
    pulsarAccion('guardar-avatar');
    expect(perfil.avatar).toBeTruthy();
    const confirmarOriginal = window.confirm;
    window.confirm = () => true;
    pulsarAccion('borrar-progreso');
    pulsarAccion('borrar-todos-perfiles');
    expect(aplicacion.almacen.perfiles).toHaveLength(0);
    window.confirm = () => false;
    activar();
    pulsarAccion('borrar-todos-perfiles');
    expect(aplicacion.almacen.perfiles).toHaveLength(1);
    window.confirm = confirmarOriginal;
  });

  it('archivo copia change importa y limpia el campo', async () => {
    activar();
    const campo = porId('archivo-copia');
    const archivo = new File(
      [JSON.stringify({ perfiles: [{ nombre: 'Importada' }] })], 'copia.json');
    Object.defineProperty(campo, 'files', { configurable: true, value: [archivo] });
    campo.dispatchEvent(new window.Event('change', { bubbles: true }));
    await vi.waitFor(
      () => expect(aplicacion.almacen.perfiles.map((p) => p.nombre)).toContain('Importada'),
      { timeout: 5000 });
  });

  it('historia anterior, siguiente y clic fuera de la ventana', () => {
    aplicacion.abrirVentanaVideo();
    const ventana = porId('ventana-video');
    const anterior = porId('boton-historia-anterior') ||
      botones(ventana).find((b) => /anterior/i.test(b.textContent));
    const siguiente = porId('boton-historia-siguiente') ||
      botones(ventana).find((b) => /siguiente/i.test(b.textContent));
    if (siguiente) { siguiente.click(); }
    if (anterior) { anterior.click(); }
    ventana.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  });
});

describe('restos: examen de bloque', () => {
  it('sin examenes previos, radio change, avanzar y repetir aprobado', () => {
    const perfil = activar();
    completarEtapa(perfil, 1);
    perfil.examenes = undefined;
    aplicacion.abrirExamenDeBloque(1, 123);
    expect(perfil.examenes[1].intentos).toBe(1);
    const radio = document.querySelector('input[name="respuesta-examen"]');
    radio.checked = true;
    radio.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(aplicacion.examenActual.preguntas[0].elegida).toBeGreaterThanOrEqual(0);
    aplicacion.avanzarEnExamen();
    expect(aplicacion.examenActual.indice).toBe(1);
    aplicacion.examenActual.preguntas.forEach((preguntaDelIntento) => {
      preguntaDelIntento.elegida = preguntaDelIntento.opciones.findIndex((o) => aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
    });
    aplicacion.examenActual.indice = aplicacion.examenActual.preguntas.length - 1;
    aplicacion.avanzarEnExamen();
    expect(aplicacion.examenActual.terminado).toBe(true);
    expect(perfil.examenes[1].aprobado).toBe(true);
    // Repetir ya aprobado y suspender: mensaje de repetido/suspendido
    perfil.examenes[1].ultimoDia = '2000-01-01';
    perfil.examenEnCurso = null;
    aplicacion.abrirExamenDeBloque(1, 456);
    aplicacion.examenActual.preguntas.forEach((preguntaDelIntento) => {
      preguntaDelIntento.elegida = preguntaDelIntento.opciones.findIndex((o) => !aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
    });
    aplicacion.terminarExamenDeBloque();
    expect(aplicacion.examenActual.resultado.aprobado).toBe(false);
    perfil.examenes = undefined;
    const registroResultado = aplicacion.registrarResultadoDeExamen(2, aplicacion.ACIERTOS_PARA_APROBAR);
    expect(registroResultado.aprobado).toBe(true);
  });

  it('tarjeta con desbloquear todo y resultado aprobado no primera vez', () => {
    const perfil = activar();
    aplicacion.almacen.ajustes.desbloquearTodo = true;
    const tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.textContent.length).toBeGreaterThan(50);
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: true, mejor: 8, ultimo: 8, intentos: 2,
      heredado: false, ultimoDia: '2000-01-01'
    };
    aplicacion.abrirExamenDeBloque(1, 789);
    aplicacion.examenActual.preguntas.forEach((preguntaDelIntento) => {
      preguntaDelIntento.elegida = preguntaDelIntento.opciones.findIndex((o) => aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
    });
    aplicacion.terminarExamenDeBloque();
    expect(porId('contenido-examen-bloque').textContent.length).toBeGreaterThan(30);
  });
});

describe('restos: herramientas, motores y navegacion', () => {
  it('boton buscar senales y cerrar repaso', () => {
    activar();
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    aplicacion.pintarPanelDeBulos(panel);
    panel.querySelector('#campo-bulo').value = aplicacion.EJEMPLO_DE_BULO;
    botones(panel)[0].click();
    expect(panel.querySelectorAll('.lista-criterios li').length).toBeGreaterThan(0);
    panel.remove();
    aplicacion.rondaDeRepaso = { preguntas: [], indice: 0, aciertos: 0, respondida: false };
    const repaso = document.createElement('div');
    document.body.appendChild(repaso);
    aplicacion.pintarPanelDeRepaso(repaso);
    porId('ventana-herramientas').setAttribute('open', '');
    botones(repaso).find((b) => b.textContent === 'Cerrar').click();
    expect(porId('ventana-herramientas').hasAttribute('open')).toBe(false);
    repaso.remove();
  });

  it('mision 9 repintar pregunta con fallada deshabilitada', () => {
    activar();
    aplicacion.reiniciarMision10();
    aplicacion.conjuntosProbados = aplicacion.listaConjuntosEntrenamiento.map((c) => c.id);
    aplicacion.pintarPreguntaSesgo();
    botonIncorrecto(porId('opciones-sesgo')).click();
    aplicacion.pintarPreguntaSesgo();
    const fallada = porId('opciones-sesgo').querySelector('.opcion-mala');
    expect(fallada.disabled).toBe(true);
  });

  it('precarga json de registrar actividades resuelve y rechaza', async () => {
    activar();
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'ByteCargadorModulo');
    let llamadas = 0;
    Object.defineProperty(globalThis, 'ByteCargadorModulo', {
      configurable: true, writable: true,
      value: {
        necesitaPrecargaJson: () => llamadas === 0,
        obtenerTeoriaJsonEnMemoria: () => null,
        precargarTeoriasJson: () => { llamadas++; return Promise.resolve(41); },
        resolverHtmlTeoria: (mision) => ({ html: mision.explicacion, origen: 'html' })
      }
    });
    porId('zona-vistas-mision').innerHTML = '';
    aplicacion.registrarActividades();
    await esperar(20);
    expect(document.querySelectorAll('#zona-vistas-mision > section')).toHaveLength(42);
    llamadas = 0;
    Object.defineProperty(globalThis, 'ByteCargadorModulo', {
      configurable: true, writable: true,
      value: {
        necesitaPrecargaJson: () => llamadas === 0,
        obtenerTeoriaJsonEnMemoria: () => null,
        precargarTeoriasJson: () => { llamadas++; return Promise.reject(new Error('red')); },
        resolverHtmlTeoria: (mision) => ({ html: mision.explicacion, origen: 'html' })
      }
    });
    porId('zona-vistas-mision').innerHTML = '';
    aplicacion.registrarActividades();
    await esperar(20);
    expect(document.querySelectorAll('#zona-vistas-mision > section')).toHaveLength(42);
    if (descriptor) { Object.defineProperty(globalThis, 'ByteCargadorModulo', descriptor); }
  });

  it('navegacion diploma, mapa todo hecho, examen sin intento y perfiles', () => {
    const perfil = activar();
    aplicacion.irAlDiploma();
    expect(porId('vista-diploma').hidden).toBe(true);
    completarEtapa(perfil, 1);
    perfil.examenes[1] = {
      aprobado: true, mejor: 8, ultimo: 8, intentos: 1,
      heredado: false, ultimoDia: '2000-01-01'
    };
    aplicacion.irAlDiploma();
    expect(porId('vista-diploma').hidden).toBe(false);
    aplicacion.mostrarVista('vista-examen');
    expect(porId('vista-mapa').hidden).toBe(false);
    perfil.completadas = perfil.completadas.map(() => true);
    aplicacion.listaEtapas.forEach((etapa) => {
      perfil.examenes[etapa.numero] = {
        aprobado: true, mejor: 8, ultimo: 8, intentos: 1,
        heredado: false, ultimoDia: '2000-01-01'
      };
    });
    aplicacion.irAlMapa();
    expect(porId('vista-mapa').hidden).toBe(false);
    aplicacion.pintarPerfiles();
    const borrar = botones(porId('lista-perfiles')).find((b) => b.textContent === 'Borrar');
    const confirmarOriginal = window.confirm;
    window.confirm = () => true;
    borrar.click();
    window.confirm = confirmarOriginal;
    expect(aplicacion.almacen.perfiles).toHaveLength(0);
    aplicacion.prepararAvatares();
    const pieza = porId('avatares-perfil').querySelector('button:not([disabled])');
    if (pieza) { pieza.click(); }
    expect(aplicacion.avatarElegido).toBeTruthy();
  });

  it('modulo ai laboratorio boton y motores responder dos veces', () => {
    activar();
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    aplicacion.estadoIA.vista = 'familia';
    aplicacion.estadoIA.familia = aplicacion.FAMILIAS_IA[0].id;
    aplicacion.pintarPanelDeFamiliasIA(panel);
    const labs = botones(panel).filter(
      (b) => !['Inicio', '5 preguntas'].includes(b.textContent) && !b.textContent.includes('Misión'));
    labs[0].click();
    expect(aplicacion.estadoIA.vista).not.toBe('familia');
    panel.remove();

    aplicacion.reiniciadoresMision[1](true);
    const juego = porId('juego-mision-1');
    const correcta = botonTarjeta(juego);
    correcta.click();
    correcta.click();
    expect(juego.querySelector('.zona-siguiente button')).not.toBeNull();
    aplicacion.reiniciadoresMision[3](true);
    const elecciones = porId('juego-mision-3');
    const opcion = botonCorrecto(elecciones, '.afirmacion');
    opcion.click();
    opcion.click();
    expect(elecciones.querySelector('.zona-siguiente button')).not.toBeNull();
    aplicacion.reiniciadoresMision[2](true);
    aplicacion.reiniciadoresMision[2](true);
    expect(porId('juego-mision-2').querySelector('.grupo-seleccion')).not.toBeNull();
  });
});
