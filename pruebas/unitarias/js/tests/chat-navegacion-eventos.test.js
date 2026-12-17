// Pruebas de js_chat.js, de js_navegacion.js (perfiles, vistas, mapa e
// historial) y de js_eventos.js (data-accion y formularios).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

function activar(nombre = 'Ana') {
  const perfil = aplicacion.normalizarPerfil({ nombre });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

describe('js_chat', () => {
  it('normalizar y contieneRaices', () => {
    expect(aplicacion.normalizarTexto('¡Hola, MÜNDO!')).toBe('hola mundo');
    expect(aplicacion.contieneRaices('me siento triste', ['triste'])).toBe(true);
    expect(aplicacion.contieneRaices('hola', ['triste'])).toBe(false);
  });

  it('mensajes, boton por-que y enlaces de ayuda solo en reglas de ayuda', () => {
    aplicacion.reiniciarChat();
    aplicacion.anadirMensajeChat('persona', 'hola <b>byte</b>');
    const lista = porId('chat-mensajes');
    expect(lista.lastChild.className).toBe('mensaje-persona');
    expect(lista.lastChild.querySelector('b')).toBeNull();
    const peligro = aplicacion.elegirRespuesta('quiero suicidarme');
    aplicacion.anadirMensajeChat('byte', peligro.texto, peligro.regla);
    const mensaje = lista.lastChild;
    expect(mensaje.querySelector('.enlaces-ayuda')).not.toBeNull();
    expect(mensaje.querySelectorAll('.enlace-externo').length).toBeGreaterThan(0);
    const boton = mensaje.querySelector('.por-que-byte');
    const caja = mensaje.querySelector('.explicacion-byte');
    expect(caja.hidden).toBe(true);
    boton.click();
    expect(caja.hidden).toBe(false);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    boton.click();
    expect(caja.hidden).toBe(true);
    const saludo = aplicacion.elegirRespuesta('hola');
    aplicacion.anadirMensajeChat('byte', saludo.texto, saludo.regla);
    expect(lista.lastChild.querySelector('.enlaces-ayuda')).toBeNull();
    expect(aplicacion.crearEnlacesDeAyuda().querySelectorAll('a').length).toBe(aplicacion.ENLACES_DE_AYUDA.length);
  });

  it('tope de mensajes del chat', () => {
    aplicacion.reiniciarChat();
    for (let i = 0; i < aplicacion.MAXIMO_MENSAJES_CHAT + 5; i++) {
      aplicacion.anadirMensajeChat('persona', 'mensaje ' + i);
    }
    expect(porId('chat-mensajes').children.length).toBe(aplicacion.MAXIMO_MENSAJES_CHAT);
    expect(porId('chat-mensajes').firstChild.textContent).toBe('mensaje 5');
  });

  it('abrir, cerrar, alternar y enviar pregunta', async () => {
    activar();
    aplicacion.reiniciarChat();
    aplicacion.alternarChat();
    expect(aplicacion.chatAbierto).toBe(true);
    expect(porId('chat-panel').hidden).toBe(false);
    expect(porId('chat-mensajes').children.length).toBeGreaterThan(0);
    aplicacion.enviarPregunta('   ');
    const antes = porId('chat-mensajes').children.length;
    aplicacion.enviarPregunta('hola');
    expect(porId('chat-mensajes').children.length).toBe(antes + 2); // persona + escribiendo
    await esperar(600);
    expect(porId('chat-mensajes').lastChild.className).toBe('mensaje-byte');
    aplicacion.alternarChat();
    expect(aplicacion.chatAbierto).toBe(false);
    aplicacion.cerrarChat(true); // ya cerrado: no pasa nada
    aplicacion.abrirChat();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(aplicacion.chatAbierto).toBe(false);
  });

  it('responderEnChat sin movimiento publica al instante y ejecuta despues', () => {
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    let hecho = false;
    aplicacion.responderEnChat('respuesta directa', 'contento', () => { hecho = true; });
    expect(hecho).toBe(true);
    expect(porId('chat-mensajes').lastChild.textContent).toContain('respuesta directa');
    document.documentElement.removeAttribute('data-movimiento');
  });

  it('sugerencias del chat envian su pregunta', async () => {
    aplicacion.pintarSugerenciasChat();
    const botones = porId('chat-sugerencias').querySelectorAll('button');
    expect(botones.length).toBe(8);
    botones[7].click(); // glosario
    await esperar(600);
    expect(porId('chat-mensajes').textContent.length).toBeGreaterThan(10);
  });

  it('glosario completo, filtrado y de mision', () => {
    aplicacion.abrirGlosario('');
    expect(porId('ventana-glosario').hasAttribute('open')).toBe(true);
    expect(document.querySelectorAll('.entrada-glosario').length).toBe(aplicacion.listaGlosario.length);
    expect(porId('titulo-glosario').textContent).toBe('Glosario');
    aplicacion.pintarGlosario('prompt');
    expect(document.querySelectorAll('.entrada-glosario').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.entrada-glosario').length).toBeLessThan(aplicacion.listaGlosario.length);
    aplicacion.pintarGlosario('zzz-no-existe');
    expect(document.querySelectorAll('.entrada-glosario')).toHaveLength(0);
    expect(porId('recuento-glosario').textContent.length).toBeGreaterThan(3);
    const terminos1 = aplicacion.terminosDeLaMision(1);
    expect(Array.isArray(terminos1)).toBe(true);
    expect(aplicacion.textoDeLaMision(9999)).toBe(' ');
    expect(aplicacion.textoDeLaMision(1)).toContain(' ');
    aplicacion.abrirGlosario('', 1);
    expect(porId('titulo-glosario').textContent).toContain('1');
    expect(porId('zona-glosario-mision').hidden).toBe(false);
    aplicacion.verGlosarioCompleto();
    expect(aplicacion.glosarioMision).toBe(0);
    expect(porId('titulo-glosario').textContent).toBe('Glosario');
    const nodo = document.createElement('div');
    nodo.innerHTML = '<strong>hola</strong> mundo';
    expect(aplicacion.textoDeUnNodo(nodo)).toBe('hola  mundo');
  });
});

describe('js_navegacion: perfiles', () => {
  it('crear perfil valida vacio, datos personales, repetido y maximo', () => {
    aplicacion.almacen.perfiles = [];
    aplicacion.estadoJuego = null;
    aplicacion.irAPerfiles();
    porId('campo-nuevo-nombre').value = '  ';
    aplicacion.crearPerfilNuevo();
    expect(porId('aviso-perfiles').textContent.length).toBeGreaterThan(3);
    porId('campo-nuevo-nombre').value = 'Ana García López';
    aplicacion.crearPerfilNuevo();
    expect(porId('aviso-perfiles').textContent).toMatch(/apellidos/i);
    porId('campo-nuevo-nombre').value = 'Ana';
    aplicacion.crearPerfilNuevo();
    expect(aplicacion.almacen.perfiles).toHaveLength(1);
    expect(aplicacion.estadoJuego.nombre).toBe('Ana');
    expect(porId('vista-mapa').hidden).toBe(false);
    porId('campo-nuevo-nombre').value = 'ana';
    aplicacion.crearPerfilNuevo();
    expect(porId('aviso-perfiles').textContent.length).toBeGreaterThan(3);
    const muchos = Array.from({ length: aplicacion.MAXIMO_PERFILES }, (_, i) =>
      aplicacion.normalizarPerfil({ nombre: 'P' + i }));
    aplicacion.almacen.perfiles = muchos;
    porId('campo-nuevo-nombre').value = 'Nuevo';
    aplicacion.crearPerfilNuevo();
    expect(aplicacion.almacen.perfiles).toHaveLength(aplicacion.MAXIMO_PERFILES);
    aplicacion.pintarPerfiles();
    expect(porId('zona-nuevo-perfil').hidden).toBe(true);
  });

  it('pintar, seleccionar y borrar perfiles', () => {
    const ana = aplicacion.normalizarPerfil({ nombre: 'Ana' });
    const luis = aplicacion.normalizarPerfil({ nombre: 'Luis' });
    aplicacion.almacen.perfiles = [ana, luis];
    aplicacion.estadoJuego = null;
    aplicacion.pintarPerfiles();
    expect(document.querySelectorAll('.tarjeta-perfil')).toHaveLength(2);
    const jugar = [...document.querySelectorAll('.tarjeta-perfil button')]
      .find((b) => b.textContent === 'Jugar');
    jugar.click();
    expect(aplicacion.estadoJuego).not.toBeNull();
    aplicacion.seleccionarPerfil('no-existe');
    aplicacion.borrarPerfil('no-existe');
    const confirmarOriginal = window.confirm;
    window.confirm = () => false;
    aplicacion.borrarPerfil(luis.id);
    expect(aplicacion.almacen.perfiles).toHaveLength(2);
    window.confirm = () => true;
    aplicacion.borrarPerfil(aplicacion.estadoJuego.id);
    expect(aplicacion.estadoJuego).toBeNull();
    expect(aplicacion.almacen.perfiles).toHaveLength(1);
    aplicacion.borrarTodosLosPerfiles();
    expect(aplicacion.almacen.perfiles).toEqual([]);
    aplicacion.pintarPerfiles();
    expect(porId('lista-perfiles').textContent.length).toBeGreaterThan(5);
    window.confirm = confirmarOriginal;
    aplicacion.actualizarAvatarEncabezado();
    expect(porId('boton-usuario').hidden).toBe(true);
    activar('ConAvatar');
    aplicacion.actualizarAvatarEncabezado();
    expect(porId('boton-usuario').hidden).toBe(false);
    expect(porId('avatar-usuario').innerHTML).toContain('<svg');
  });

  it('confirmacion reforzada sin PIN al exportar y borrar (caso 23)', () => {
    const ana = aplicacion.normalizarPerfil({ nombre: 'Ana' });
    aplicacion.almacen.perfiles = [ana];
    aplicacion.estadoJuego = ana;
    const confirmarOriginal = window.confirm;
    const mensajes = [];
    let respuestas = [];
    window.confirm = (mensaje) => { mensajes.push(String(mensaje)); return respuestas.shift(); };
    try {
      // Cancelar en el primer aviso: no se descarga nada ni se pide el segundo.
      let descargas = registro.descargas.length;
      respuestas = [false];
      aplicacion.exportarPerfiles();
      expect(registro.descargas).toHaveLength(descargas);
      // Cancelar en la confirmacion final: tampoco se descarga nada.
      respuestas = [true, false];
      aplicacion.exportarPerfiles();
      expect(registro.descargas).toHaveLength(descargas);
      expect(mensajes.at(-1)).toContain('Confirmación final');
      expect(mensajes.at(-2)).toContain('apodos y el progreso');
      // Aceptar los dos avisos: se descarga la copia.
      respuestas = [true, true];
      aplicacion.exportarPerfiles();
      expect(registro.descargas).toHaveLength(descargas + 1);
      // Borrar un perfil y borrar todos: cancelar en el segundo aviso no borra nada.
      respuestas = [true, false];
      aplicacion.borrarPerfil(ana.id);
      expect(aplicacion.almacen.perfiles).toHaveLength(1);
      respuestas = [true, false];
      aplicacion.borrarTodosLosPerfiles();
      expect(aplicacion.almacen.perfiles).toHaveLength(1);
      respuestas = [true, true];
      aplicacion.borrarTodosLosPerfiles();
      expect(aplicacion.almacen.perfiles).toEqual([]);
    } finally {
      window.confirm = confirmarOriginal;
    }
    // Aviso de dispositivo compartido visible en perfiles, sin tapar la entrada (lista y crear perfil siguen ahi).
    aplicacion.pintarPerfiles();
    expect(porId('aviso-dispositivo').textContent).toContain('dispositivo es compartido');
    expect(porId('aviso-dispositivo').textContent).toContain('podrá ver los apodos');
    expect(porId('lista-perfiles')).not.toBeNull();
    expect(porId('zona-nuevo-perfil').hidden).toBe(false);
  });

  it('exportar e importar perfiles con fusion', async () => {
    const ana = activar('Ana');
    ana.estrellasPorMision[0] = 2;
    aplicacion.exportarPerfiles();
    expect(registro.descargas.at(-1).download).toBe('byte-ia-perfiles.json');
    // Importar: mismo id con mas estrellas + uno nuevo + uno invalido
    const copia = JSON.parse(JSON.stringify(aplicacion.almacen));
    copia.perfiles[0].estrellasPorMision[0] = 3;
    copia.perfiles[0].completadas[0] = true;
    copia.perfiles.push({ nombre: 'Nuevo Importado Lopez' });
    copia.perfiles.push({ nombre: '' });
    const archivo = new File([JSON.stringify(copia)], 'copia.json', { type: 'application/json' });
    aplicacion.importarPerfiles(archivo);
    await vi.waitFor(() => expect(ana.estrellasPorMision[0]).toBe(3), { timeout: 5000 });
    expect(ana.completadas[0]).toBe(true);
    expect(aplicacion.almacen.perfiles.map((p) => p.nombre)).toContain('Jugador');
    expect(porId('aviso-herramientas').textContent).toMatch(/nuevo|actualizado/i);
    // Archivo corrupto y enorme y nulo
    aplicacion.importarPerfiles(new File(['{roto'], 'roto.json'));
    await vi.waitFor(
      () => expect(porId('aviso-herramientas').className).toContain('mal'), { timeout: 5000 });
    const enorme = new File(['x'], 'enorme.json');
    Object.defineProperty(enorme, 'size', { value: 2 * 1024 * 1024 });
    aplicacion.importarPerfiles(enorme);
    expect(porId('aviso-herramientas').className).toContain('mal');
    aplicacion.importarPerfiles(null);
    aplicacion.importarPerfiles(new File([JSON.stringify({ sin: 'perfiles' })], 'x.json'));
    await esperar(50);
  });

  it('avisos mostrar/limpiar', () => {
    aplicacion.mostrarAviso('aviso-perfiles', 'bien', true);
    expect(porId('aviso-perfiles').className).toContain('bien');
    aplicacion.mostrarAviso('aviso-perfiles', 'mal', false);
    expect(porId('aviso-perfiles').className).toContain('mal');
    aplicacion.limpiarAviso('aviso-perfiles');
    expect(porId('aviso-perfiles').textContent).toBe('');
    aplicacion.prepararAvatares();
    expect(aplicacion.avatarElegido).toBe(aplicacion.AVATAR_INICIAL);
  });
});

describe('js_navegacion: vistas, mapa e historial', () => {
  it('sin perfil solo se ve perfiles; mision bloqueada vuelve al mapa', () => {
    aplicacion.estadoJuego = null;
    aplicacion.mostrarVista('vista-mapa');
    expect(porId('vista-perfiles').hidden).toBe(false);
    aplicacion.irAMision(1);
    expect(porId('vista-perfiles').hidden).toBe(false);
    aplicacion.irAlMapa();
    expect(porId('vista-perfiles').hidden).toBe(false);
    aplicacion.irAlDiploma();
    const perfil = activar();
    aplicacion.irAMision(aplicacion.listaEtapas[3].misiones[0]); // bloqueada
    expect(porId('vista-mapa').hidden).toBe(false);
    aplicacion.irAMision(1);
    expect(porId('vista-mision-1').hidden).toBe(false);
    expect(aplicacion.misionActual).toBe(1);
    aplicacion.irAlMapa();
    expect(porId('vista-mapa').hidden).toBe(false);
    aplicacion.irAlDiploma(); // aun no disponible
    expect(porId('vista-mapa').hidden).toBe(false);
    expect(perfil.nombre).toBe('Ana');
  });

  it('mapa con heroe, etapas, grupo y recursos', () => {
    const perfil = activar();
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 2, mejor: 2 };
    perfil.nivelAvatarVisto = 0;
    aplicacion.pintarMapa();
    expect(porId('heroe-jugador').textContent).toContain('Hola, Ana');
    expect(porId('heroe-jugador').textContent).toContain('Racha: 2');
    expect(document.querySelectorAll('.tarjeta-mision').length).toBe(aplicacion.TOTAL_MISIONES);
    expect(porId('grupo-academias')).not.toBeNull();
    expect(porId('nota-ruta').textContent).toContain('1');
    const indice = document.querySelector('.indice-etapas button');
    indice.click();
    const irRecomendada = porId('boton-ir-recomendada');
    if (irRecomendada) { irRecomendada.click(); }
    porId('grupo-academias').querySelector('summary').click();
    // Tarjeta bloqueada y hecha
    const bloqueada = aplicacion.crearTarjetaMision(aplicacion.listaMisiones[10], false);
    expect(bloqueada.querySelector('button').disabled).toBe(true);
    perfil.completadas[0] = true;
    perfil.estrellasPorMision[0] = 3;
    const hecha = aplicacion.crearTarjetaMision(aplicacion.listaMisiones[0], true);
    expect(hecha.className).toContain('hecha');
    aplicacion.pintarRecursos();
    expect(document.querySelectorAll('.recurso').length).toBeGreaterThan(0);
    aplicacion.actualizarAvisoConexion();
  });

  it('historial: empujar, volver atras a vistas y cerrar dialogos', () => {
    activar();
    document.querySelectorAll('dialog[open]').forEach((d) => d.removeAttribute('open'));
    aplicacion.cerrarChat(false);
    const volver = (vista) => { aplicacion.retrocesosPorIgnorar = 0; aplicacion.alVolverAtras({ state: vista ? { vista } : null }); };
    aplicacion.empujarHistorial('vista-mapa');
    aplicacion.empujarHistorial('vista-mapa'); // repetida: no empuja
    volver('vista-mision-1');
    expect(porId('vista-mision-1').hidden).toBe(false);
    volver('vista-mapa');
    expect(porId('vista-mapa').hidden).toBe(false);
    volver('vista-diploma');
    volver('vista-reto');
    volver('vista-rapido');
    volver('vista-inventada');
    volver(null);
    aplicacion.retrocesosPorIgnorar = 0; aplicacion.alVolverAtras({});
    // Con dialogo abierto, atras solo lo cierra
    aplicacion.abrirDialogo('ventana-glosario');
    volver('vista-mapa');
    expect(porId('ventana-glosario').hasAttribute('open')).toBe(false);
    aplicacion.alVolverAtras({ state: { vista: 'vista-mapa' } }); // retroceso ignorado
    aplicacion.estadoJuego = null;
    volver('vista-mapa');
    expect(porId('vista-perfiles').hidden).toBe(false);
  });
});

describe('js_eventos: data-accion y formularios', () => {
  function pulsarAccion(accion, datos = {}) {
    const boton = document.createElement('button');
    boton.setAttribute('data-accion', accion);
    Object.entries(datos).forEach(([k, v]) => boton.setAttribute('data-' + k, String(v)));
    document.body.appendChild(boton);
    boton.click();
    boton.remove();
  }

  it('acciones de navegacion y ventanas', async () => {
    activar();
    pulsarAccion('cerrar-globo');
    pulsarAccion('saltar-contenido');
    pulsarAccion('ir-mapa');
    expect(porId('vista-mapa').hidden).toBe(false);
    pulsarAccion('ir-mision', { numero: 1 });
    expect(porId('vista-mision-1').hidden).toBe(false);
    pulsarAccion('ir-diploma');
    pulsarAccion('ir-examen', { etapa: 1 });
    pulsarAccion('examen-siguiente');
    pulsarAccion('examen-anterior');
    pulsarAccion('examen-salir');
    pulsarAccion('cambiar-tema');
    pulsarAccion('abrir-glosario');
    expect(porId('ventana-glosario').hasAttribute('open')).toBe(true);
    pulsarAccion('glosario-completo');
    pulsarAccion('cerrar-glosario');
    pulsarAccion('ir-mision-desde-glosario', { numero: 1 });
    pulsarAccion('abrir-ajustes');
    pulsarAccion('cerrar-ajustes');
    pulsarAccion('abrir-privacidad');
    pulsarAccion('cerrar-privacidad');
    pulsarAccion('abrir-familias');
    pulsarAccion('cerrar-familias');
    pulsarAccion('cancelar-salida');
    pulsarAccion('abrir-herramientas');
    pulsarAccion('cerrar-herramientas');
    pulsarAccion('abrir-avatar');
    pulsarAccion('cerrar-avatar');
    pulsarAccion('abrir-compartir');
    pulsarAccion('cerrar-compartir');
    pulsarAccion('abrir-video');
    pulsarAccion('cerrar-video');
    pulsarAccion('imprimir-diploma');
    expect(registro.impreso).toBe(true);
    pulsarAccion('exportar-perfiles');
    pulsarAccion('ir-perfiles');
    expect(porId('vista-perfiles').hidden).toBe(false);
    document.body.click(); // sin data-accion
    await esperar(10);
  });

  it('chat por formulario, orbe y cerrar', async () => {
    activar();
    porId('asistente-orbe').click();
    expect(aplicacion.chatAbierto).toBe(true);
    porId('chat-campo').value = 'hola';
    porId('chat-formulario').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(porId('chat-campo').value).toBe('');
    await esperar(600);
    porId('chat-cerrar').click();
    expect(aplicacion.chatAbierto).toBe(false);
  });

  it('glosario por campo, crear perfil con Enter y desbloquear todo', () => {
    aplicacion.abrirGlosario('');
    porId('campo-glosario').value = 'prompt';
    porId('campo-glosario').dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelectorAll('.entrada-glosario').length).toBeGreaterThan(0);
    aplicacion.cerrarDialogo('ventana-glosario');
    aplicacion.almacen.perfiles = [];
    aplicacion.estadoJuego = null;
    porId('campo-nuevo-nombre').value = 'Enter';
    porId('campo-nuevo-nombre').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(aplicacion.almacen.perfiles.map((p) => p.nombre)).toContain('Enter');
    porId('campo-nuevo-nombre').dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    const casilla = porId('casilla-desbloquear');
    casilla.checked = true;
    casilla.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.almacen.ajustes.desbloquearTodo).toBe(true);
    casilla.checked = false;
    casilla.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.almacen.ajustes.desbloquearTodo).toBe(false);
  });

  it('nombre del diploma por campo y clic fuera de dialogo', () => {
    const perfil = activar();
    porId('campo-nombre').value = 'Nombre Diploma';
    porId('campo-nombre').dispatchEvent(new Event('input', { bubbles: true }));
    expect(perfil.nombreDiploma).toBe('Nombre Diploma');
    aplicacion.estadoJuego = null;
    porId('campo-nombre').dispatchEvent(new Event('input', { bubbles: true }));
    const dialogo = porId('ventana-ajustes');
    aplicacion.abrirDialogo('ventana-ajustes');
    dialogo.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialogo.hasAttribute('open')).toBe(false);
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('pagehide'));
  });
});
