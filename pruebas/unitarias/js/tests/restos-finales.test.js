// Pruebas de las últimas líneas que faltaban por cubrir en la página
// principal.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, botonCorrecto, botonIncorrecto, botonTarjeta } from '../ayuda/cargar.js';

let aplicacion;
const porId = (id) => document.getElementById(id);

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana', ...extra });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('restos finales: lineas que faltaban', () => {
  it('completar mision subiendo de nivel', () => {
    const perfil = activar();
    const minimo = aplicacion.listaNivelesJugador[1].minimo;
    perfil.estrellasPorMision[1] = minimo - 3;
    aplicacion.completarMision(1, 3);
    expect(aplicacion.totalEstrellasGanadas()).toBe(minimo);
    expect(aplicacion.nivelDelJugador(minimo).indice).toBe(1);
  });

  it('cerebro: seguimiento sin recordar, examen inexistente y sin respuesta', () => {
    activar();
    aplicacion.memoriaByte.turnos = 5;
    aplicacion.recordarContexto({ regla: { id: 'seguimiento-ejemplo' } });
    expect(aplicacion.memoriaByte.turnos).toBe(0);
    expect(aplicacion.respuestaDeAbrirExamen(99).estado).toBe('pensando');
    const ultima = aplicacion.reglasDeByte.pop();
    try {
      const r = aplicacion.elegirRespuesta('zxqwkj asdfgh');
      expect(r.regla.id).toBe('sin-respuesta');
    } finally {
      aplicacion.reglasDeByte.push(ultima);
    }
    expect(aplicacion.explicarRegla({
      id: 'otra', descripcion: 'Descripcion', coincidencias: [],
      posicion: 1, total: 10
    })).toContain('Descripcion');
  });

  it('audio suspendido se reanuda al tocar una nota', () => {
    activar();
    const oscilador = {
      frequency: {}, connect: vi.fn(), start: vi.fn(), stop: vi.fn()
    };
    const ganancia = {
      gain: {
        setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn()
      },
      connect: vi.fn()
    };
    aplicacion.contextoAudio = {
      state: 'suspended', currentTime: 0, destination: {},
      resume: vi.fn(),
      createOscillator: () => oscilador,
      createGain: () => ganancia
    };
    aplicacion.tocarNota(440, 0, 0.1, 'sine', 0.1);
    expect(aplicacion.contextoAudio.resume).toHaveBeenCalled();
    expect(oscilador.start).toHaveBeenCalled();
    aplicacion.contextoAudio = null;
  });

  it('mejoras: foco visible que lanza marca la etiqueta', () => {
    const etiqueta = document.createElement('label');
    etiqueta.className = 'opcion';
    const entrada = document.createElement('input');
    entrada.type = 'checkbox';
    etiqueta.appendChild(entrada);
    document.body.appendChild(etiqueta);
    entrada.matches = () => { throw new Error('sin focus-visible'); };
    entrada.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(true);
    entrada.dispatchEvent(new Event('focusout', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(false);
    etiqueta.remove();
  });

  it('motores: responder dos veces por evento y taller reiniciar con seleccion', () => {
    activar();
    aplicacion.reiniciadoresMision[1](true);
    const juego = porId('juego-mision-1');
    const correcta = botonTarjeta(juego);
    correcta.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    correcta.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(juego.querySelectorAll('.zona-siguiente button')).toHaveLength(1);

    aplicacion.reiniciadoresMision[3](true);
    const elecciones = porId('juego-mision-3');
    const opcion = botonCorrecto(elecciones, '.afirmacion');
    opcion.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    opcion.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(elecciones.querySelectorAll('.zona-siguiente button')).toHaveLength(1);

    aplicacion.reiniciadoresMision[2](true);
    const taller = porId('juego-mision-2');
    taller.querySelector('.grupo-seleccion .ficha').click();
    aplicacion.reiniciadoresMision[2](true);
    expect(taller.querySelector('.vista-previa-instruccion').textContent)
      .toContain('[personaje]');
  });

  it('navegacion: atras con dialogo e history.forward que lanza; recomendada ausente', () => {
    activar();
    aplicacion.retrocesosPorIgnorar = 0;
    const dialogo = porId('ventana-ajustes');
    dialogo.setAttribute('open', '');
    const forward = history.forward.bind(history);
    history.forward = () => { throw new Error('sin adelante'); };
    try {
      window.dispatchEvent(new window.PopStateEvent('popstate', { state: { vista: 'vista-mapa' } }));
    } finally {
      history.forward = forward;
    }
    expect(dialogo.hasAttribute('open')).toBe(false);
    expect(aplicacion.retrocesosPorIgnorar).toBe(0);

    aplicacion.pintarMapa();
    const ir = porId('boton-ir-recomendada');
    if (ir) {
      document.querySelectorAll('.tarjeta-mision').forEach((t) => t.remove());
      ir.click();
      aplicacion.pintarMapa();
    }
  });
});
