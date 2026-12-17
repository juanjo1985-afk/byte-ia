// Pruebas de js_extras.js (reto del día, modo rápido, tarjeta para compartir)
// y de js_mejoras.js (comodidad, privacidad y salida a otras webs).
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarArchivos, cargarPagina, esperar, botonTarjeta } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({
    nombre: 'Ana', sonido: true, vibracion: true, voz: true, ...extra
  });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

function textosCanvas(contexto) {
  return contexto.llamadas
    .filter((llamada) => llamada[0] === 'fillText')
    .map((llamada) => String(llamada[1]));
}

function responderRapido(correcta) {
  const nombre = document.querySelector('#zona-tarjeta-rapido .tarjeta-nombre')?.textContent
    || document.querySelector('#zona-tarjeta-rapido p')?.textContent;
  const tarjeta = aplicacion.construirMazoMixto(false).find((t) => t.nombre === nombre);
  const botones = [...document.querySelectorAll('#zona-tarjeta-rapido [data-valor]')];
  const boton = correcta
    ? botones.find((b) => b.getAttribute('data-valor') === tarjeta.categoria)
    : botones.find((b) => b.getAttribute('data-valor') !== tarjeta.categoria);
  boton.click();
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

afterEach(() => {
  vi.useRealTimers();
  aplicacion.detenerMinijuegoRapido();
});

describe('js_extras: dialogos y ajustes', () => {
  it('abrir/cerrar dialogo con showModal/close y con respaldo por atributo', () => {
    const dialogo = porId('ventana-ajustes');
    aplicacion.abrirDialogo('ventana-ajustes');
    expect(dialogo.hasAttribute('open')).toBe(true);
    aplicacion.cerrarDialogo('ventana-ajustes');
    expect(dialogo.hasAttribute('open')).toBe(false);

    dialogo.showModal = undefined;
    dialogo.close = undefined;
    aplicacion.abrirDialogo('ventana-ajustes');
    expect(dialogo.hasAttribute('open')).toBe(true);
    aplicacion.cerrarDialogo('ventana-ajustes');
    expect(dialogo.hasAttribute('open')).toBe(false);
    delete dialogo.showModal;
    delete dialogo.close;
  });

  it('abrirAjustes sin perfil no abre; con perfil carga casillas y comodidad', () => {
    aplicacion.estadoJuego = null;
    porId('ventana-ajustes').removeAttribute('open');
    aplicacion.abrirAjustes();
    aplicacion.guardarAjustes();
    expect(porId('ventana-ajustes').hasAttribute('open')).toBe(false);

    localStorage.setItem(aplicacion.CLAVE_COMODIDAD, JSON.stringify({ texto: true, movimiento: false }));
    const perfil = activar({ sonido: false, vibracion: true, voz: false });
    aplicacion.abrirAjustes();
    expect(porId('ventana-ajustes').hasAttribute('open')).toBe(true);
    expect(porId('casilla-sonido').checked).toBe(false);
    expect(porId('casilla-comodo').checked).toBe(true);
    expect(porId('casilla-movimiento').checked).toBe(false);
    expect(porId('casilla-vibracion').checked).toBe(true);
    expect(porId('casilla-vibracion').disabled).toBe(false);
    expect(porId('casilla-voz').checked).toBe(false);
    expect(porId('casilla-voz').disabled).toBe(false);
    expect(porId('nota-ajustes').textContent).toContain('lector de pantalla');
    expect(porId('nota-ajustes').textContent).not.toContain('no permite vibración');
    expect(perfil.nombre).toBe('Ana');
  });

  it('abrirAjustes avisa si no hay vibracion ni voz y desactiva casillas', () => {
    activar();
    const vibracionOriginal = navigator.vibrate;
    const sintesisOriginal = window.speechSynthesis;
    const locucionOriginal = window.SpeechSynthesisUtterance;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
    try {
      aplicacion.abrirAjustes();
      expect(porId('casilla-vibracion').checked).toBe(false);
      expect(porId('casilla-vibracion').disabled).toBe(true);
      expect(porId('casilla-voz').checked).toBe(false);
      expect(porId('casilla-voz').disabled).toBe(true);
      expect(porId('nota-ajustes').textContent).toContain('no permite vibración');
      expect(porId('nota-ajustes').textContent).toContain('no puede leer en voz alta');
    } finally {
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibracionOriginal });
      window.speechSynthesis = sintesisOriginal;
      window.SpeechSynthesisUtterance = locucionOriginal;
      globalThis.SpeechSynthesisUtterance = locucionOriginal;
    }
  });

  it('guardarAjustes guarda perfil, comodidad y atributos, y cierra', () => {
    const perfil = activar({ sonido: false, vibracion: false, voz: false });
    aplicacion.abrirAjustes();
    porId('casilla-sonido').checked = true;
    porId('casilla-vibracion').checked = true;
    porId('casilla-voz').checked = true;
    porId('casilla-comodo').checked = true;
    porId('casilla-movimiento').checked = true;
    aplicacion.guardarAjustes();
    expect(perfil).toMatchObject({ sonido: true, vibracion: true, voz: true });
    expect(JSON.parse(localStorage.getItem(aplicacion.CLAVE_COMODIDAD)))
      .toEqual({ texto: true, movimiento: true });
    expect(document.documentElement.getAttribute('data-texto')).toBe('comodo');
    expect(document.documentElement.getAttribute('data-movimiento')).toBe('reducido');
    expect(porId('ventana-ajustes').hasAttribute('open')).toBe(false);
    document.documentElement.removeAttribute('data-movimiento');
  });
});

describe('js_extras: semilla, generador y mazo', () => {
  it('semillaDeFecha y crearGeneradorAleatorio son deterministas', () => {
    expect(aplicacion.semillaDeFecha('')).toBe(2166136261);
    expect(aplicacion.semillaDeFecha('2026-12-16')).toBe(aplicacion.semillaDeFecha('2026-12-16'));
    expect(aplicacion.semillaDeFecha('2026-12-16')).not.toBe(aplicacion.semillaDeFecha('2026-12-17'));
    const a = aplicacion.crearGeneradorAleatorio(123);
    const b = aplicacion.crearGeneradorAleatorio(123);
    const secuenciaA = [a(), a(), a()];
    expect(secuenciaA).toEqual([b(), b(), b()]);
    secuenciaA.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    });
  });

  it('mezclarConSemilla permuta sin tocar la lista original', () => {
    const lista = [1, 2, 3, 4, 5];
    const mezclada = aplicacion.mezclarConSemilla(lista, aplicacion.crearGeneradorAleatorio(7));
    expect([...mezclada].sort()).toEqual(lista);
    expect(lista).toEqual([1, 2, 3, 4, 5]);
    expect(aplicacion.mezclarConSemilla([], Math.random)).toEqual([]);
    expect(aplicacion.mezclarConSemilla(['solo'], Math.random)).toEqual(['solo']);
  });

  it('construirMazoMixto incluye o no las de secundaria (cuatro opciones, EDU-11)', () => {
    const sin = aplicacion.construirMazoMixto(false);
    const con = aplicacion.construirMazoMixto(true);
    expect(con.length).toBe(sin.length + aplicacion.listaTarjetasPrivacidadSecundaria.length);
    expect(sin.every((t) => t.nombre && t.categoria && Array.isArray(t.opciones))).toBe(true);
    expect(con.some((t) => t.opciones.length === 4)).toBe(true);
    expect(sin.some((t) => t.opciones === aplicacion.opcionesPrivacidadSecundaria)).toBe(false);
  });
});

describe('js_extras: zona hoy y reto del dia', () => {
  it('pintarZonaHoy en estados de racha y reto hecho', () => {
    const perfil = activar({ recordRapido: 9 });
    const casos = [
      { racha: { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 1, mejor: 1 }, texto: 'Hecho hoy. Racha: 1 día.', boton: 'Repasar el reto' },
      { racha: { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 3, mejor: 3 }, texto: 'Hecho hoy. Racha: 3 días.', boton: 'Repasar el reto' },
      { racha: { ultimoDia: aplicacion.diaAnteriorIso(), descanso: '', dias: 1, mejor: 1 }, texto: 'Racha: 1 día.', boton: 'Jugar el reto' },
      { racha: { ultimoDia: aplicacion.diaAnteriorIso(), descanso: '', dias: 4, mejor: 4 }, texto: 'Racha: 4 días.', boton: 'Jugar el reto' },
      { racha: { ultimoDia: '', descanso: '', dias: 0, mejor: 0 }, texto: '5 tarjetas rápidas', boton: 'Jugar el reto' }
    ];
    casos.forEach((caso) => {
      perfil.racha = caso.racha;
      aplicacion.pintarZonaHoy();
      const zona = porId('zona-hoy');
      expect(zona.children).toHaveLength(3);
      expect(zona.textContent).toContain(caso.texto);
      expect(zona.textContent).toContain('30 segundos');
      expect(zona.textContent).toContain('récord: 9');
      expect([...zona.querySelectorAll('button')].map((b) => b.getAttribute('data-accion')))
        .toEqual(['ir-reto', 'ir-rapido', 'abrir-herramientas']);
      expect(zona.querySelector('[data-accion="ir-reto"]').textContent).toBe(caso.boton);
    });
  });

  it('irAlReto sin perfil va a perfiles; con perfil se juega y termina', async () => {
    aplicacion.estadoJuego = null;
    aplicacion.irAlReto();
    expect(porId('vista-perfiles').hidden).toBe(false);

    const perfil = activar();
    perfil.racha = { ultimoDia: '', descanso: '', dias: 0, mejor: 0 };
    aplicacion.irAlReto();
    expect(porId('vista-reto').hidden).toBe(false);
    expect(porId('texto-reto').textContent).toContain('Cinco tarjetas');
    for (let i = 0; i < 5; i++) {
      const correcta = botonTarjeta(porId('juego-reto'));
      expect(correcta).not.toBeNull();
      correcta.click();
      const siguiente = porId('juego-reto').querySelector('.zona-siguiente button');
      expect(siguiente).not.toBeNull();
      siguiente.click();
    }
    expect(porId('juego-reto').textContent).toContain('5 de 5');
    expect(porId('juego-reto').querySelector('#botones-reto [data-accion="ir-mapa"]')).not.toBeNull();
    expect(perfil.racha.ultimoDia).toBe(aplicacion.fechaLocalIso());
    expect(perfil.racha.dias).toBe(1);
    await esperar(20);
  });

  it('irAlReto ya hecho y terminarReto con racha de varios dias', () => {
    const perfil = activar();
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 3, mejor: 3 };
    aplicacion.irAlReto();
    expect(porId('texto-reto').textContent).toContain('ya has completado el reto');
    const contenedor = document.createElement('div');
    contenedor.innerHTML = '<div id="botones-reto"></div>';
    document.body.appendChild(contenedor);
    aplicacion.terminarReto({ contenedor, aciertos: 4, total: 5 });
    expect(contenedor.textContent).toContain('4 de 5');
    expect(contenedor.textContent).toContain('3 días');
    expect(contenedor.querySelector('[data-accion="ir-mapa"]')).not.toBeNull();
    contenedor.remove();
  });
});

describe('js_extras: modo rapido', () => {
  it('irAlRapido sin perfil y pantalla de inicio con botones', () => {
    aplicacion.estadoJuego = null;
    aplicacion.irAlRapido();
    expect(porId('vista-perfiles').hidden).toBe(false);
    activar({ recordRapido: 12 });
    aplicacion.irAlRapido();
    expect(porId('vista-rapido').hidden).toBe(false);
    expect(porId('juego-rapido').textContent).toContain('30');
    expect(porId('juego-rapido').textContent).toContain('12');
    const botones = [...porId('botones-rapido').querySelectorAll('button')];
    expect(botones.map((b) => b.textContent)).toContain('Empezar');
    expect(porId('boton-rapido-sin-tiempo')).not.toBeNull();
  });

  it('sin tiempo: acierto, fallo, terminar, otra vez y record intacto', () => {
    const perfil = activar({ recordRapido: 0 });
    aplicacion.pintarInicioRapido();
    porId('boton-rapido-sin-tiempo').click();
    expect(porId('juego-rapido').textContent).toContain('Sin tiempo');
    responderRapido(true);
    expect(porId('aciertos-rapido').textContent).toBe('1');
    responderRapido(false);
    expect(porId('aciertos-rapido').textContent).toBe('1');
    porId('boton-terminar-rapido').click();
    expect(porId('juego-rapido').textContent).toContain('Práctica terminada');
    expect(porId('juego-rapido').textContent).toContain('1');
    expect(perfil.recordRapido).toBe(0);
    const otra = [...porId('botones-fin-rapido').querySelectorAll('button')]
      .find((b) => b.textContent === 'Jugar otra vez');
    otra.click();
    expect(porId('boton-terminar-rapido')).not.toBeNull();
    porId('boton-terminar-rapido').click();
    expect(porId('juego-rapido').textContent).toContain('Práctica terminada');
  });

  it('con tiempo: cuenta atras, record nuevo y fin por tiempo', () => {
    vi.useFakeTimers();
    const perfil = activar({ recordRapido: 0 });
    aplicacion.pintarInicioRapido();
    [...porId('botones-rapido').querySelectorAll('button')]
      .find((b) => b.textContent === 'Empezar').click();
    responderRapido(true);
    responderRapido(false);
    vi.advanceTimersByTime(100);
    expect(Number(porId('tiempo-rapido').textContent)).toBeLessThanOrEqual(30);
    expect(porId('barra-tiempo-rapido').style.width).toContain('%');
    vi.advanceTimersByTime(30100);
    expect(porId('juego-rapido').textContent).toContain('Nuevo récord');
    expect(perfil.recordRapido).toBe(1);
  });

  it('con tiempo sin record y detenerMinijuegoRapido para el reloj', () => {
    vi.useFakeTimers();
    const perfil = activar({ recordRapido: 99 });
    aplicacion.empezarRapido(false);
    responderRapido(true);
    vi.advanceTimersByTime(30100);
    expect(porId('juego-rapido').textContent).toContain('Tiempo');
    expect(perfil.recordRapido).toBe(99);

    aplicacion.empezarRapido(false);
    aplicacion.detenerMinijuegoRapido();
    aplicacion.detenerMinijuegoRapido();
    vi.advanceTimersByTime(30100);
    expect(porId('zona-tarjeta-rapido')).not.toBeNull();
    expect(aplicacion.temporizadorRapido).toBeNull();
  });
});

describe('js_extras: tarjeta para compartir', () => {
  it('dibujarTarjetaCompartir con apodo, racha, record e insignias', () => {
    const perfil = activar({ recordRapido: 7 });
    perfil.racha = { ultimoDia: aplicacion.fechaLocalIso(), descanso: '', dias: 1, mejor: 1 };
    aplicacion.listaMisiones.forEach((mision) => {
      perfil.completadas[mision.numero - 1] = true;
      perfil.estrellasPorMision[mision.numero - 1] = 3;
    });
    const lienzo = document.createElement('canvas');
    const contexto = lienzo.getContext('2d');
    aplicacion.dibujarTarjetaCompartir(contexto, true);
    const textos = textosCanvas(contexto);
    expect(textos).toContain('Ana');
    expect(textos.some((t) => t.startsWith('Nivel '))).toBe(true);
    expect(textos.some((t) => t.includes('de ' + aplicacion.TOTAL_MISIONES + ' misiones'))).toBe(true);
    expect(textos.some((t) => t.includes('Racha de 1 día'))).toBe(true);
    expect(textos.some((t) => t.includes('Récord en modo rápido: 7'))).toBe(true);
    expect(textos).toContain('Insignias');
    expect(contexto.llamadas.length).toBeGreaterThan(40);
  });

  it('dibujarTarjetaCompartir sin apodo ni progreso y redibujar', () => {
    const perfil = activar({ recordRapido: 0 });
    perfil.racha = { ultimoDia: '', descanso: '', dias: 0, mejor: 0 };
    const lienzo = document.createElement('canvas');
    const contexto = lienzo.getContext('2d');
    aplicacion.dibujarTarjetaCompartir(contexto, false);
    const textos = textosCanvas(contexto);
    expect(textos).toContain('Mi progreso');
    expect(textos).not.toContain('Ana');
    expect(textos.some((t) => t.includes('Todavía sin insignias'))).toBe(true);
    expect(textos.some((t) => t.includes('Racha de'))).toBe(false);

    porId('casilla-apodo').checked = true;
    aplicacion.redibujarTarjetaCompartir();
    const contextoReal = porId('lienzo-compartir').getContext('2d');
    expect(textosCanvas(contextoReal)).toContain('Ana');
    window.BYTE_IA_IDIOMA = 'ca';
    aplicacion.dibujarTarjetaCompartir(document.createElement('canvas').getContext('2d'), false);
    window.BYTE_IA_IDIOMA = 'es';
  });

  it('puedeCompartirArchivos y abrirCompartir segun soporte', () => {
    aplicacion.estadoJuego = null;
    porId('ventana-compartir').removeAttribute('open');
    aplicacion.abrirCompartir();
    expect(porId('ventana-compartir').hasAttribute('open')).toBe(false);

    activar();
    expect(aplicacion.puedeCompartirArchivos()).toBe(true);
    aplicacion.abrirCompartir();
    expect(porId('ventana-compartir').hasAttribute('open')).toBe(true);
    expect(porId('casilla-apodo').checked).toBe(false);
    expect(porId('boton-compartir-sistema').hidden).toBe(false);

    const canShareOriginal = navigator.canShare;
    const shareOriginal = navigator.share;
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
    expect(aplicacion.puedeCompartirArchivos()).toBe(false);
    aplicacion.abrirCompartir();
    expect(porId('boton-compartir-sistema').hidden).toBe(true);
    Object.defineProperty(navigator, 'canShare', {
      configurable: true, value: () => { throw new Error('no'); }
    });
    expect(aplicacion.puedeCompartirArchivos()).toBe(false);
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    expect(aplicacion.puedeCompartirArchivos()).toBe(false);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined });
    expect(aplicacion.puedeCompartirArchivos()).toBe(false);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: canShareOriginal });
    Object.defineProperty(navigator, 'share', { configurable: true, value: shareOriginal });
  });

  it('descargarTarjeta y compartirTarjeta, tambien sin archivo y cancelando', async () => {
    activar();
    vi.useFakeTimers();
    const revocarOriginal = URL.revokeObjectURL;
    const revocadas = [];
    URL.revokeObjectURL = (url) => revocadas.push(url);
    const antesDescargas = registro.descargas.length;
    aplicacion.descargarTarjeta();
    expect(registro.descargas).toHaveLength(antesDescargas + 1);
    expect(registro.descargas.at(-1).download).toBe('mi-progreso-ia.png');
    vi.advanceTimersByTime(1000);
    expect(revocadas).toHaveLength(1);
    URL.revokeObjectURL = revocarOriginal;
    vi.useRealTimers();

    const antesCompartido = registro.compartido.length;
    aplicacion.compartirTarjeta();
    expect(registro.compartido).toHaveLength(antesCompartido + 1);
    expect(registro.compartido.at(-1).files[0].name).toBe('mi-progreso-ia.png');
    expect(registro.compartido.at(-1).title).toBe('Mi progreso en IA');

    const lienzo = porId('lienzo-compartir');
    lienzo.toBlob = (callback) => callback(null);
    aplicacion.descargarTarjeta();
    aplicacion.compartirTarjeta();
    expect(registro.descargas).toHaveLength(antesDescargas + 1);
    expect(registro.compartido).toHaveLength(antesCompartido + 1);
    delete lienzo.toBlob;

    const shareOriginal = navigator.share;
    Object.defineProperty(navigator, 'share', {
      configurable: true, value: () => Promise.reject(new Error('cancelado'))
    });
    aplicacion.compartirTarjeta();
    await esperar(0);
    Object.defineProperty(navigator, 'share', { configurable: true, value: shareOriginal });
  });
});

describe('js_mejoras: comodidad, privacidad, familias y salida', () => {
  it('leer/guardar/aplicar comodidad con datos validos, raros y corruptos', () => {
    localStorage.removeItem(aplicacion.CLAVE_COMODIDAD);
    expect(aplicacion.leerComodidad()).toEqual({ texto: false, movimiento: false });
    aplicacion.guardarComodidad({ texto: true, movimiento: 1 });
    expect(aplicacion.leerComodidad()).toEqual({ texto: true, movimiento: true });
    localStorage.setItem(aplicacion.CLAVE_COMODIDAD, JSON.stringify({ texto: 'si', movimiento: false }));
    expect(aplicacion.leerComodidad()).toEqual({ texto: false, movimiento: false });
    localStorage.setItem(aplicacion.CLAVE_COMODIDAD, 'null');
    expect(aplicacion.leerComodidad()).toEqual({ texto: false, movimiento: false });
    localStorage.setItem(aplicacion.CLAVE_COMODIDAD, '{roto');
    expect(aplicacion.leerComodidad()).toEqual({ texto: false, movimiento: false });

    aplicacion.aplicarComodidad({ texto: true, movimiento: true });
    expect(document.documentElement.getAttribute('data-texto')).toBe('comodo');
    expect(document.documentElement.getAttribute('data-movimiento')).toBe('reducido');
    aplicacion.aplicarComodidad({ texto: false, movimiento: false });
    expect(document.documentElement.hasAttribute('data-texto')).toBe(false);
    expect(document.documentElement.hasAttribute('data-movimiento')).toBe(false);
  });

  it('comodidad si localStorage lanza no rompe', () => {
    const getOriginal = Storage.prototype.getItem;
    const setOriginal = Storage.prototype.setItem;
    Storage.prototype.getItem = () => { throw new Error('sin acceso'); };
    Storage.prototype.setItem = () => { throw new Error('sin acceso'); };
    try {
      expect(aplicacion.leerComodidad()).toEqual({ texto: false, movimiento: false });
      expect(() => aplicacion.guardarComodidad({ texto: true, movimiento: true })).not.toThrow();
    } finally {
      Storage.prototype.getItem = getOriginal;
      Storage.prototype.setItem = setOriginal;
    }
  });

  it('privacidad, pie de origen y familias sin contacto', () => {
    aplicacion.abrirPrivacidad();
    expect(porId('ventana-privacidad').hasAttribute('open')).toBe(true);
    aplicacion.actualizarPieOrigen(true);
    expect(porId('pie-licencia').hidden).toBe(false);
    aplicacion.actualizarPieOrigen(false);
    expect(porId('pie-licencia').hidden).toBe(true);
    aplicacion.abrirFamilias();
    expect(porId('ventana-familias').hasAttribute('open')).toBe(true);
    expect(porId('apartado-contacto-ficha').hidden).toBe(true);
    expect(porId('texto-contacto-ficha').textContent).toBe('');
  });

  it('pedir/confirmar/cancelar salida solo admite https (SEG-05)', () => {
    const antes = registro.enlacesAbiertos.length;
    aplicacion.pedirSalida('javascript:alert(1)');
    aplicacion.pedirSalida('no es una url');
    expect(porId('ventana-salida').hasAttribute('open')).toBe(false);

    aplicacion.pedirSalida('https://ejemplo.org/recurso', 'Ojo: pide registro.');
    expect(porId('ventana-salida').hasAttribute('open')).toBe(true);
    expect(porId('texto-salida').textContent).toContain('ejemplo.org');
    expect(porId('aviso-salida-extra').hidden).toBe(false);
    expect(porId('aviso-salida-extra').textContent).toContain('pide registro');
    aplicacion.cancelarSalida();
    expect(porId('ventana-salida').hasAttribute('open')).toBe(false);
    expect(registro.enlacesAbiertos).toHaveLength(antes);
    aplicacion.confirmarSalida();
    expect(registro.enlacesAbiertos).toHaveLength(antes);

    // SEG-05: http ya no se admite, solo https.
    aplicacion.pedirSalida('http://ejemplo.org/otro');
    expect(porId('ventana-salida').hasAttribute('open')).toBe(false);
    aplicacion.confirmarSalida();
    expect(registro.enlacesAbiertos).toHaveLength(antes);
    aplicacion.pedirSalida('https://ejemplo.org/otro');
    aplicacion.confirmarSalida();
    expect(registro.enlacesAbiertos).toHaveLength(antes + 1);
    expect(registro.enlacesAbiertos.at(-1).url).toBe('https://ejemplo.org/otro');
    expect(aplicacion.enlacePendiente).toBe('');
  });

  it('alPulsarEnlaceExterno con eventos reales y falsos', () => {
    const enlace = document.createElement('a');
    enlace.className = 'enlace-externo';
    enlace.href = 'https://ejemplo.org/desde-clic';
    enlace.setAttribute('data-aviso', 'Aviso de prueba');
    enlace.textContent = 'fuera';
    document.body.appendChild(enlace);
    enlace.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    expect(porId('ventana-salida').hasAttribute('open')).toBe(true);
    expect(porId('texto-salida').textContent).toContain('ejemplo.org');
    aplicacion.cancelarSalida();

    enlace.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    expect(porId('ventana-salida').hasAttribute('open')).toBe(false);
    enlace.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(porId('ventana-salida').hasAttribute('open')).toBe(true);
    aplicacion.cancelarSalida();
    enlace.remove();

    let prevenido = 0;
    aplicacion.alPulsarEnlaceExterno({ target: null, type: 'click', preventDefault: () => prevenido++ });
    aplicacion.alPulsarEnlaceExterno({ target: {}, type: 'click', preventDefault: () => prevenido++ });
    aplicacion.alPulsarEnlaceExterno({
      target: { closest: () => null }, type: 'click', preventDefault: () => prevenido++
    });
    expect(prevenido).toBe(0);
  });

  it('respaldo sin :has marca elegida y foco, tambien por mutacion', async () => {
    const etiqueta = document.createElement('label');
    etiqueta.className = 'opcion';
    const entrada = document.createElement('input');
    entrada.type = 'checkbox';
    etiqueta.appendChild(entrada);
    document.body.appendChild(etiqueta);
    entrada.checked = true;
    entrada.dispatchEvent(new Event('change', { bubbles: true }));
    expect(etiqueta.classList.contains('marcada')).toBe(true);
    entrada.checked = false;
    entrada.dispatchEvent(new Event('change', { bubbles: true }));
    expect(etiqueta.classList.contains('marcada')).toBe(false);

    entrada.focus();
    entrada.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(true);
    entrada.dispatchEvent(new Event('focusout', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(false);

    const suelto = document.createElement('input');
    suelto.type = 'radio';
    document.body.appendChild(suelto);
    suelto.dispatchEvent(new Event('focusin', { bubbles: true }));
    suelto.dispatchEvent(new Event('focusout', { bubbles: true }));
    document.body.dispatchEvent(new Event('change', { bubbles: true }));
    document.body.dispatchEvent(new Event('focusin', { bubbles: true }));
    document.body.dispatchEvent(new Event('focusout', { bubbles: true }));

    entrada.checked = true;
    const marcador = document.createElement('span');
    document.body.appendChild(marcador);
    const otro = document.createElement('span');
    document.body.appendChild(otro);
    await esperar(80);
    expect(etiqueta.classList.contains('marcada')).toBe(true);
    etiqueta.remove();
    suelto.remove();
    marcador.remove();
    otro.remove();
  });
});

describe('js_mejoras: contacto de ficha y pie ausente en subconjunto', () => {
  it('con contacto de texto lo muestra; sin pie no rompe', async () => {
    const textos = {
      'label-examen-opcion-label-opcion-label-nivel': 'label.examen-opcion, label.opcion, label.nivel',
      'input-type-radio-input-type-checkbox': 'input[type="radio"], input[type="checkbox"]'
    };
    Object.defineProperty(globalThis, 'CONTACTO_DE_LA_FICHA', { configurable: true, writable: true, value: '  hola@ejemplo.org  ' });
    Object.defineProperty(globalThis, 'abrirDialogo', { configurable: true, writable: true, value: (id) => document.getElementById(id).setAttribute('open', '') });
    Object.defineProperty(globalThis, 'cerrarDialogo', { configurable: true, writable: true, value: (id) => document.getElementById(id).removeAttribute('open') });
    const { aplicacion: sub } = await cargarArchivos(
      ['js_contenido.js', 'js_mejoras.js'],
      { bloques: { 'es/textos': textos } }
    );
    document.body.insertAdjacentHTML('beforeend',
      '<div id="apartado-contacto-ficha" hidden><p id="texto-contacto-ficha"></p></div>' +
      '<dialog id="ventana-familias"></dialog>');
    sub.abrirFamilias();
    expect(porId('apartado-contacto-ficha').hidden).toBe(false);
    expect(porId('texto-contacto-ficha').textContent).toBe('hola@ejemplo.org');
    expect(porId('ventana-familias').hasAttribute('open')).toBe(true);
    expect(() => sub.actualizarPieOrigen(true)).not.toThrow();
  });

  it('con contacto no textual lo oculta', async () => {
    const textos = {
      'label-examen-opcion-label-opcion-label-nivel': 'label.examen-opcion, label.opcion, label.nivel',
      'input-type-radio-input-type-checkbox': 'input[type="radio"], input[type="checkbox"]'
    };
    Object.defineProperty(globalThis, 'CONTACTO_DE_LA_FICHA', { configurable: true, writable: true, value: 42 });
    Object.defineProperty(globalThis, 'abrirDialogo', { configurable: true, writable: true, value: (id) => document.getElementById(id).setAttribute('open', '') });
    Object.defineProperty(globalThis, 'cerrarDialogo', { configurable: true, writable: true, value: (id) => document.getElementById(id).removeAttribute('open') });
    const { aplicacion: sub } = await cargarArchivos(
      ['js_contenido.js', 'js_mejoras.js'],
      { bloques: { 'es/textos': textos } }
    );
    document.body.insertAdjacentHTML('beforeend',
      '<div id="apartado-contacto-ficha"><p id="texto-contacto-ficha">viejo</p></div>' +
      '<dialog id="ventana-familias"></dialog>');
    sub.abrirFamilias();
    expect(porId('apartado-contacto-ficha').hidden).toBe(true);
    expect(porId('texto-contacto-ficha').textContent).toBe('');
  });
});
