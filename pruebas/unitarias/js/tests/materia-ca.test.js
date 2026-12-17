// Materia genérica en catalán y ramas de idioma/progreso (UX-08).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  localStorage.clear();
  localStorage.setItem('byte-materia-prueba-progreso', '{corrupto');
  history.replaceState(null, '', '/?idioma=ca');
  ({ aplicacion } = await cargarPagina('materia'));
});

describe('materia genérica en catalán', () => {
  it('arranca en catalán desde la dirección y progreso corrupto no bloquea', () => {
    expect(document.documentElement.lang).toBe('ca');
    expect(document.title).toContain('Matèria de prova');
    expect(aplicacion.idiomaMateria()).toBe('ca');
    expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([0, 0]);
  });

  it('progreso corrupto al arrancar: aviso visible en catalán y copia apartada', () => {
    expect(document.querySelector('.aviso-progreso-recuperado').textContent)
      .toContain('s’ha conservat tot el que era vàlid');
    const copia = Object.keys(localStorage).find((c) => c.includes('-corrupto-'));
    expect(localStorage.getItem(copia)).toBe('{corrupto');
  });

  it('aviso de recuperación sin texto en los datos usa el de reserva en catalán', () => {
    const texto = aplicacion.datosMateria.textos.progresoRecuperado;
    delete aplicacion.datosMateria.textos.progresoRecuperado;
    try {
      aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
      expect(document.querySelector('.aviso-progreso-recuperado').textContent)
        .toContain('no es podia llegir sencer');
    } finally {
      aplicacion.datosMateria.textos.progresoRecuperado = texto;
    }
  });

  it('idioma guardado e inválido', () => {
    history.replaceState(null, '', '/');
    localStorage.setItem('byte-ia-idioma', 'ca');
    expect(aplicacion.idiomaMateria()).toBe('ca');
    localStorage.setItem('byte-ia-idioma', 'xx');
    expect(aplicacion.idiomaMateria()).toBe('es');
  });

  it('sin almacenamiento, castellano', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => { throw new Error('sin sitio'); };
    try {
      expect(aplicacion.idiomaMateria()).toBe('es');
    } finally {
      Storage.prototype.getItem = original;
    }
  });

  it('selector de idioma guarda la elección', () => {
    const boton = document.querySelector('[data-idioma-opcion="es"]');
    try { boton.click(); } catch (e) { /* jsdom no navega */ }
    expect(localStorage.getItem('byte-ia-idioma')).toBe('es');
  });

  it('examen sin responder no aprueba ni rompe', () => {
    aplicacion.progresoMateria.estrellas = [3, 3];
    aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
    const examen = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.includes('Examen'));
    examen.click();
    const entregar = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.includes('Entregar'));
    entregar.click();
    expect(aplicacion.progresoMateria.examenAprobado).toBe(false);
    expect(document.querySelector('.aviso-materia').textContent).toContain('sense respondre: 2');
  });

  it('escuchar en catalán y examen aprobado con fecha en catalán', () => {
    globalThis.SpeechSynthesisUtterance = class { constructor(texto) { this.texto = texto; } };
    aplicacion.mostrarVistaMateria(aplicacion.vistaMisionMateria(aplicacion.datosMateria.misiones[0]));
    const escuchar = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.includes('Escoltar'));
    escuchar.click();
    aplicacion.mostrarVistaMateria(aplicacion.vistaExamenMateria());
    const preguntas = document.querySelectorAll('.pregunta-materia-examen');
    preguntas[0].querySelectorAll('label')[1].click();
    preguntas[1].querySelectorAll('label')[0].click();
    const entregar = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.includes('Entregar'));
    entregar.click();
    expect(aplicacion.progresoMateria.examenAprobado).toBe(true);
    expect(aplicacion.progresoMateria.fechaDiploma).toBeTruthy();
  });

  it('diploma imprimible llama a window.print', () => {
    aplicacion.progresoMateria.examenAprobado = true;
    aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    const boton = [...document.querySelectorAll('button')]
      .find((b) => b.textContent.includes('Imprimir'));
    boton.click();
    expect(imprimir).toHaveBeenCalled();
    imprimir.mockRestore();
  });
});

describe('materia genérica sin almacenamiento', () => {
  it('cargarProgresoMateria empieza de cero si leer lanza', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: { getItem() { throw new Error('sin sitio'); } }
    });
    try {
      expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([0, 0]);
    } finally {
      Object.defineProperty(window, 'localStorage', descriptor);
    }
  });
});

describe('materia genérica: progreso guardado válido', () => {
  it('cargarProgresoMateria devuelve lo guardado', () => {
    localStorage.setItem('byte-materia-prueba-progreso',
      JSON.stringify({ estrellas: [3, 2], examenAprobado: true }));
    expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([3, 2]);
  });
});
