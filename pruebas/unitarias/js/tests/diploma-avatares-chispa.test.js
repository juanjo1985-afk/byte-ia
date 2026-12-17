// Pruebas de js_diploma.js, js_avatares.js, js_editor_avatar.js y js_chispa.js
// (asistente, sonidos y reacciones).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana', sonido: true, vibracion: true, ...extra });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}
function superarEtapa(perfil, numero, estrellasPorMision) {
  aplicacion.listaEtapas[numero - 1].misiones.forEach((m) => {
    perfil.completadas[m - 1] = true;
    perfil.estrellasPorMision[m - 1] = estrellasPorMision;
  });
  perfil.examenes = perfil.examenes || {};
  perfil.examenes[numero] = { aprobado: true, mejor: 8, ultimo: 8, intentos: 1, heredado: false, ultimoDia: '' };
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

describe('js_diploma', () => {
  it('unirLista une con comas y «y» final', () => {
    expect(aplicacion.unirLista([])).toBe('');
    expect(aplicacion.unirLista(['a'])).toBe('a');
    expect(aplicacion.unirLista(['a', 'b'])).toBe('a y b');
    expect(aplicacion.unirLista(['a', 'b', 'c'])).toBe('a, b y c');
  });

  it('traducirVisible usa BYTE_IA_TRADUCIR si existe y si no, texto tal cual', () => {
    const anterior = window.BYTE_IA_TRADUCIR;
    delete window.BYTE_IA_TRADUCIR;
    expect(aplicacion.traducirVisible('Insignias')).toBe('Insignias');
    window.BYTE_IA_TRADUCIR = (texto) => texto.replace('Insignias', 'Insígnies');
    expect(aplicacion.traducirVisible('Insignias')).toBe('Insígnies');
    if (anterior) { window.BYTE_IA_TRADUCIR = anterior; } else { delete window.BYTE_IA_TRADUCIR; }
  });

  it('medalla de oro, plata y bronce segun proporcion', () => {
    const perfil = activar();
    superarEtapa(perfil, 1, 3);
    aplicacion.pintarDiploma();
    expect(porId('medalla-disco').getAttribute('fill')).toBe('#FFC93C');
    expect(porId('estrellas-diploma').textContent).toContain('de ' + aplicacion.TOTAL_ESTRELLAS);
    expect(porId('nombre-diploma').textContent).toBe('Ana');
    expect(porId('fecha-diploma').textContent).toMatch(/^Fecha: /);
    superarEtapa(perfil, 1, 2); // 2/3 = plata
    aplicacion.pintarDiploma();
    expect(porId('medalla-disco').getAttribute('fill')).toBe('#DDE3F0');
    superarEtapa(perfil, 1, 1);
    aplicacion.pintarDiploma();
    expect(porId('medalla-disco').getAttribute('fill')).toBe('#F0B27A');
    // Sin etapas superadas tambien pinta (bronce, sin insignias)
    const limpio = activar();
    aplicacion.pintarDiploma();
    expect(porId('insignias-extra').hidden).toBe(true);
    expect(limpio.nombre).toBe('Ana');
  });

  it('insignias de misiones completadas y nombre de diploma', () => {
    const perfil = activar({ nombreDiploma: 'Ana Grande' });
    superarEtapa(perfil, 1, 3);
    const conInsignia = aplicacion.listaMisiones.filter((m) => m.insignia);
    conInsignia.forEach((m) => { perfil.completadas[m.numero - 1] = true; });
    aplicacion.pintarDiploma();
    if (conInsignia.length) {
      expect(porId('insignias-extra').hidden).toBe(false);
      expect(porId('insignias-extra').children).toHaveLength(conInsignia.length);
    }
    expect(porId('nombre-diploma').textContent).toBe('Ana Grande');
    perfil.nombreDiploma = '';
    perfil.nombre = '  ';
    aplicacion.actualizarNombreDiploma();
    expect(porId('nombre-diploma').textContent.length).toBeGreaterThan(2);
    aplicacion.estadoJuego = null;
    aplicacion.actualizarNombreDiploma();
    expect(porId('nombre-diploma').textContent.length).toBeGreaterThan(2);
  });

  it('borrarProgreso solo si se confirma', async () => {
    const perfil = activar();
    superarEtapa(perfil, 1, 3);
    // Confirmar = false en este mock puntual
    const confirmarOriginal = window.confirm;
    window.confirm = () => false;
    aplicacion.borrarProgreso();
    expect(perfil.completadas.some(Boolean)).toBe(true);
    window.confirm = () => true;
    aplicacion.borrarProgreso();
    expect(perfil.completadas.some(Boolean)).toBe(false);
    expect(perfil.estrellasPorMision.every((e) => e === 0)).toBe(true);
    window.confirm = confirmarOriginal;
    await esperar(5);
  });
});

describe('js_avatares', () => {
  it('interpretar y resolver identificadores, incluidos antiguos', () => {
    expect(aplicacion.interpretarAvatar(aplicacion.AVATAR_INICIAL)).not.toBeNull();
    expect(aplicacion.interpretarAvatar('no-vale')).toBeNull();
    expect(aplicacion.interpretarAvatar(42)).toBeNull();
    expect(aplicacion.interpretarAvatar('capucha.visor.lima.inventado')).toBeNull();
    expect(aplicacion.resolverIdentificadorAvatar(aplicacion.AVATAR_INICIAL)).toBe(aplicacion.AVATAR_INICIAL);
    expect(aplicacion.resolverIdentificadorAvatar('capucha.visor.lima.glitch')).toBe('capucha.visor.lima.interferencia');
    expect(aplicacion.resolverIdentificadorAvatar('🦊')).toBe(aplicacion.personajesAvatarAntiguos.ninja);
    expect(aplicacion.resolverIdentificadorAvatar('ninja')).toBe(aplicacion.personajesAvatarAntiguos.ninja);
    expect(aplicacion.resolverIdentificadorAvatar('basura')).toBe(aplicacion.AVATAR_INICIAL);
    expect(aplicacion.resolverIdentificadorAvatar(null)).toBe(aplicacion.AVATAR_INICIAL);
    expect(aplicacion.buscarPieza(aplicacion.cabezasAvatar, 'capucha').nombre).toBe('Capucha');
    expect(aplicacion.buscarPieza(aplicacion.cabezasAvatar, 'x')).toBeNull();
  });

  it('nivel necesario y nombre de nivel acotado', () => {
    expect(aplicacion.nivelNecesarioDeAvatar(aplicacion.AVATAR_INICIAL)).toBe(1);
    expect(aplicacion.nivelNecesarioDeAvatar('corona.visor.oro.aura')).toBe(5);
    expect(aplicacion.nivelNecesarioDeAvatar('basura')).toBe(1);
    expect(aplicacion.nombreDeNivel(1)).toBe(aplicacion.listaNivelesJugador[0].nombre);
    expect(aplicacion.nombreDeNivel(99)).toBe(aplicacion.listaNivelesJugador.at(-1).nombre);
    expect(aplicacion.nombreDeNivel(0)).toBe(aplicacion.listaNivelesJugador[0].nombre);
  });

  it('figuras y SVG de todas las piezas', () => {
    aplicacion.cabezasAvatar.forEach((cabeza) => {
      aplicacion.carasAvatar.forEach((cara) => {
        const id = [cabeza.id, cara.id, 'lima', 'ninguno'].join('.');
        const svg = aplicacion.avatarSvg(id);
        expect(svg).toContain('<svg');
        expect(svg).toContain('</svg>');
      });
    });
    aplicacion.efectosAvatar.forEach((efecto) => {
      const figuras = aplicacion.figurasDeAvatar('capucha.visor.lima.' + efecto.id);
      expect(figuras.length).toBeGreaterThan(3);
    });
    expect(aplicacion.avatarSvg('basura')).toContain('<svg');
    expect(aplicacion.atributosDeFigura({ f: '#fff', s: '#000', sw: 2, o: 0.5 })).toContain('opacity="0.5"');
    expect(aplicacion.atributosDeFigura({})).toContain('fill="none"');
    expect(aplicacion.figuraEnSvg({ t: 'rect', x: 1, y: 2, w: 3, h: 4, rx: 1, f: '#fff' })).toContain('rx="1"');
    expect(aplicacion.figuraEnSvg({ t: 'circle', cx: 1, cy: 2, r: 3 })).toContain('<circle');
    expect(aplicacion.figuraEnSvg({ t: 'ellipse', cx: 1, cy: 2, rx: 3, ry: 4 })).toContain('<ellipse');
    expect(aplicacion.figuraEnSvg({ t: 'poly', p: [[0, 0], [1, 1]] })).toContain('polygon');
    expect(aplicacion.figuraEnSvg({ t: 'path', d: 'M0 0' })).toContain('<path');
  });

  it('dibujar en lienzo con contexto falso', () => {
    const lienzo = document.createElement('canvas');
    const contexto = lienzo.getContext('2d');
    aplicacion.dibujarAvatarEnLienzo(contexto, 'corona.pantalla.oro.chispas', 0, 0, 200);
    expect(contexto.llamadas.length).toBeGreaterThan(5);
    aplicacion.figuraEnLienzo(contexto, { t: 'rect', x: 0, y: 0, w: 10, h: 10, rx: 2, f: '#fff', s: '#000', sw: 1 });
    aplicacion.figuraEnLienzo(contexto, { t: 'rect', x: 0, y: 0, w: 10, h: 10 });
    aplicacion.figuraEnLienzo(contexto, { t: 'circle', cx: 5, cy: 5, r: 3, f: '#fff' });
    aplicacion.figuraEnLienzo(contexto, { t: 'ellipse', cx: 5, cy: 5, rx: 3, ry: 2 });
    aplicacion.figuraEnLienzo(contexto, { t: 'poly', p: [[0, 0], [1, 1]], f: '#fff' });
    aplicacion.figuraEnLienzo(contexto, { t: 'path', d: 'M0 0 L1 1', s: '#000', sw: 1, o: 0.5 });
  });
});

describe('js_editor_avatar', () => {
  it('construir editor: elegir skin, pieza y bloqueo por nivel', () => {
    const contenedor = document.createElement('div');
    document.body.appendChild(contenedor);
    const cambios = [];
    aplicacion.construirEditorAvatar(contenedor, aplicacion.AVATAR_INICIAL, 1, (n) => cambios.push(n), false);
    expect(contenedor.querySelector('.editor-nombre').textContent).toBeTruthy();
    const botones = [...contenedor.querySelectorAll('button')];
    expect(botones.length).toBeGreaterThan(10);
    // Skin desbloqueada (Turbo, nivel 1)
    const turbo = botones.find((b) => b.textContent.includes('Turbo'));
    turbo.click();
    expect(cambios.at(-1)).toBe('casco.gafas.cian.ninguno');
    // Skin bloqueada (Corona, nivel 5): avisa y no cambia
    const rey = botones.find((b) => b.textContent.includes('Corona'));
    rey.click();
    expect(cambios.at(-1)).toBe('casco.gafas.cian.ninguno');
    expect(contenedor.querySelector('[role="status"]').textContent).toMatch(/nivel/i);
    // Pieza suelta desbloqueada -> personalizado
    const pieza = botones.find((b) => b.textContent.trim() === 'Capucha');
    pieza.click();
    expect(cambios.at(-1)).toBe('capucha.gafas.cian.ninguno');
    expect(contenedor.querySelector('.editor-nombre').textContent).toBe('Personalizado');
    // Color
    const color = botones.find((b) => b.textContent.trim() === 'Lima');
    color.click();
    expect(cambios.at(-1)).toContain('.lima.');
  });

  it('abrir y guardar avatar del perfil', () => {
    const perfil = activar();
    aplicacion.abrirEditorAvatar();
    expect(porId('ventana-avatar').hasAttribute('open')).toBe(true);
    expect(aplicacion.avatarEnEdicion).toBe(perfil.avatar);
    aplicacion.avatarEnEdicion = 'casco.gafas.cian.ninguno';
    aplicacion.guardarAvatar();
    expect(perfil.avatar).toBe('casco.gafas.cian.ninguno');
    expect(porId('ventana-avatar').hasAttribute('open')).toBe(false);
    expect(aplicacion.nivelActualDelJugador()).toBeGreaterThanOrEqual(1);
    aplicacion.estadoJuego = null;
    aplicacion.abrirEditorAvatar();
    aplicacion.guardarAvatar();
  });
});

describe('js_chispa', () => {
  it('frases con datos, variantes y mision', () => {
    expect(aplicacion.sustituirDatosEnFrase('Hola {nombre}, {n}', { nombre: 'Ana', n: 3 })).toBe('Hola Ana, 3');
    expect(aplicacion.sustituirDatosEnFrase('Sin datos', null)).toBe('Sin datos');
    expect(aplicacion.elegirValorDeFrase('uno')).toBe('uno');
    expect(['a', 'b']).toContain(aplicacion.elegirValorDeFrase(['a', 'b']));
    expect(aplicacion.frase('chat-saludo').length).toBeGreaterThan(5);
    expect(aplicacion.fraseMision(1, 'acierto').length).toBeGreaterThan(2);
    expect(aplicacion.fraseMision(9999, 'acierto').length).toBeGreaterThan(2);
    expect(aplicacion.elegirAlAzar(['solo'])).toBe('solo');
  });

  it('decirGuia pinta globo, anuncio y estado; sinGlobo lo oculta', async () => {
    activar();
    document.documentElement.removeAttribute('data-movimiento');
    aplicacion.chatAbierto = false;
    aplicacion.decirGuia('Hola de prueba', 'celebrando');
    expect(porId('anuncio-guia').textContent).toBe('Hola de prueba');
    expect(porId('asistente').getAttribute('data-estado')).toBe('celebrando');
    expect(porId('asistente-globo').hidden).toBe(false);
    await esperar(500); // efecto escribiendo
    expect(porId('asistente-texto').textContent).toBe('Hola de prueba');
    aplicacion.decirGuia('Sin globo', 'pensando', { sinGlobo: true });
    expect(porId('asistente-globo').hidden).toBe(true);
    aplicacion.chatAbierto = true;
    aplicacion.decirGuia('Con chat abierto', 'contento');
    expect(porId('asistente-globo').hidden).toBe(true);
    aplicacion.chatAbierto = false;
    aplicacion.ponerEstadoGuia('inventado');
    expect(porId('asistente').getAttribute('data-estado')).toBe('contento');
    aplicacion.ocultarGloboGuia();
    expect(porId('asistente-globo').hidden).toBe(true);
    aplicacion.programarOcultarGuia();
  });

  it('menos movimiento: globo directo y sin confeti', async () => {
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    expect(aplicacion.prefiereMenosMovimiento()).toBe(true);
    aplicacion.decirGuia('Directo', 'contento');
    expect(porId('asistente-texto').textContent).toBe('Directo');
    const antes = document.querySelectorAll('.confeti').length;
    aplicacion.lanzarConfeti(10);
    expect(document.querySelectorAll('.confeti').length).toBe(antes);
    document.documentElement.removeAttribute('data-movimiento');
    expect(aplicacion.prefiereMenosMovimiento()).toBe(false);
    aplicacion.lanzarConfeti(5);
    const capa = document.querySelector('.confeti');
    expect(capa.children).toHaveLength(5);
    vi.useFakeTimers();
    aplicacion.lanzarConfeti(3);
    vi.advanceTimersByTime(3000);
    vi.useRealTimers();
  });

  it('reaccionar a aciertos, racha y fallo', () => {
    const perfil = activar();
    perfil.voz = false;
    aplicacion.rachaAciertos = 0;
    aplicacion.reaccionarARespuesta(true, 1);
    expect(aplicacion.rachaAciertos).toBe(1);
    aplicacion.reaccionarARespuesta(true, 1);
    aplicacion.reaccionarARespuesta(true, 1); // racha de 3
    expect(porId('asistente').getAttribute('data-estado')).toBe('celebrando');
    aplicacion.reaccionarARespuesta(false, 1);
    expect(aplicacion.rachaAciertos).toBe(0);
    expect(registro.vibraciones.length).toBeGreaterThan(0);
  });

  it('sonar y vibrar segun ajustes del perfil', () => {
    const perfil = activar();
    const osciladoresAntes = registro.osciladores.length;
    aplicacion.sonar('acierto');
    aplicacion.sonar('fallo');
    aplicacion.sonar('logro');
    aplicacion.sonar('inventado');
    expect(registro.osciladores.length).toBeGreaterThan(osciladoresAntes);
    perfil.sonido = false;
    const despues = registro.osciladores.length;
    aplicacion.sonar('acierto');
    expect(registro.osciladores.length).toBe(despues);
    aplicacion.vibrar([10]);
    perfil.vibracion = false;
    const vibraciones = registro.vibraciones.length;
    aplicacion.vibrar([10]);
    expect(registro.vibraciones.length).toBe(vibraciones);
    aplicacion.estadoJuego = null;
    aplicacion.sonar('acierto');
    aplicacion.vibrar([10]);
    aplicacion.hablarGuia('hola');
  });

  it('hablarGuia con voz activada usa speechSynthesis', () => {
    const perfil = activar({ voz: true });
    expect(perfil.voz).toBe(true);
    const antes = registro.hablado.length;
    aplicacion.hablarGuia('Hola voz');
    expect(registro.hablado.length).toBe(antes + 1);
    expect(registro.hablado.at(-1).text).toBe('Hola voz');
    perfil.voz = false;
    aplicacion.hablarGuia('No deberia');
    expect(registro.hablado.length).toBe(antes + 1);
  });

  it('contexto de audio se reutiliza y tocarNota crea oscilador', () => {
    const contexto = aplicacion.obtenerContextoAudio();
    expect(contexto).not.toBeNull();
    expect(aplicacion.obtenerContextoAudio()).toBe(contexto);
    const antes = registro.osciladores.length;
    aplicacion.tocarNota(440, 0, 0.1);
    expect(registro.osciladores.length).toBe(antes + 1);
    expect(registro.osciladores.at(-1).frequency.value).toBe(440);
  });
});
