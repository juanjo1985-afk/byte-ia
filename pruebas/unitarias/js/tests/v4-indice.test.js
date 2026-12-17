// Pruebas de la ronda v4 en la página índice: idioma sin perder vista,
// tarjetas que retoman, glosario con Escape, diploma, herramientas y guía.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
const porId = (id) => document.getElementById(id);

function activar() {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana' });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

beforeAll(async () => {
  localStorage.clear();
  sessionStorage.clear();
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('v4: idioma conserva perfil y vista (UX3-01)', () => {
  it('guardar y restaurar misión, diploma, reto, rápido y mapa', () => {
    const perfil = activar();
    aplicacion.seleccionarPerfil(perfil.id);
    aplicacion.irAMision(1);
    aplicacion.guardarVistaParaIdioma();
    aplicacion.estadoJuego = null;
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(true);
    expect(aplicacion.estadoJuego.id).toBe(perfil.id);
    expect(porId('vista-mision-1').hidden).toBe(false);
    for (const vista of ['vista-reto', 'vista-rapido', 'vista-mapa']) {
      sessionStorage.setItem('byte-ia-vista-idioma',
        JSON.stringify({ perfil: perfil.id, vista }));
      expect(aplicacion.restaurarVistaTrasIdioma()).toBe(true);
    }
    sessionStorage.setItem('byte-ia-vista-idioma',
      JSON.stringify({ perfil: perfil.id, vista: 'vista-diploma' }));
    aplicacion.restaurarVistaTrasIdioma();
    sessionStorage.removeItem('byte-ia-vista-idioma');
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(false);
    sessionStorage.setItem('byte-ia-vista-idioma', '{roto');
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(false);
    sessionStorage.setItem('byte-ia-vista-idioma',
      JSON.stringify({ perfil: 'no-existe', vista: 'vista-mapa' }));
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(false);
    aplicacion.estadoJuego = null;
    aplicacion.guardarVistaParaIdioma();
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(false);
  });
});

describe('v4: tarjetas retoman posición (UX3-05) y H1 (ACC-07r)', () => {
  it('misión 1 guarda tarjeta y al volver retoma; título es H1', () => {
    const perfil = activar();
    aplicacion.seleccionarPerfil(perfil.id);
    aplicacion.irAMision(1);
    expect(document.querySelector('#vista-mision-1 h1')).toBeTruthy();
    const contenedor = porId('juego-mision-1');
    // Acierta la primera tarjeta probando opciones hasta el botón siguiente.
    for (const boton of [...contenedor.querySelectorAll('[data-valor]')]) {
      if (!boton.disabled) { boton.click(); }
      if (contenedor.querySelector('.zona-siguiente button')) { break; }
    }
    contenedor.querySelector('.zona-siguiente button').click();
    expect(perfil.actividadEnCurso.indice).toBe(1);
    aplicacion.irAlMapa();
    aplicacion.irAMision(1);
    expect(contenedor.textContent).toContain('2 de');
  });

  it('diploma y examen de bloque tienen H1', () => {
    expect(document.querySelector('#vista-diploma h1')).toBeTruthy();
    expect(document.querySelector('#vista-examen h1')).toBeTruthy();
  });
});

describe('v4: glosario Escape, diploma aviso, guía docente', () => {
  it('Escape en el buscador cierra el glosario (UX3-04)', () => {
    activar();
    aplicacion.abrirGlosario('', 0);
    const campo = porId('campo-glosario');
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(porId('ventana-glosario').hasAttribute('open')).toBe(false);
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  });

  it('aviso si el nombre del diploma pasa de dos palabras (UX3-06)', () => {
    activar();
    const campo = porId('campo-nombre');
    campo.value = 'Ana María Pérez';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(porId('aviso-nombre-diploma').hidden).toBe(false);
    campo.value = 'Ana María';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(porId('aviso-nombre-diploma').hidden).toBe(true);
  });

  it('guía docente pinta progresión y rúbrica una sola vez', () => {
    aplicacion.abrirFamilias();
    expect(porId('progresion-curricular').textContent).toContain('misiones 1 a 15');
    expect(porId('rubrica-docente').textContent).toContain('Rúbrica');
    const antes = porId('progresion-curricular').childElementCount;
    aplicacion.pintarGuiaDocente();
    expect(porId('progresion-curricular').childElementCount).toBe(antes);
  });
});

describe('v4: ramas límite de idioma y diploma', () => {
  it('guardar vista sin almacenamiento de sesión no rompe', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('sin sesión'); };
    try { aplicacion.guardarVistaParaIdioma(); } finally {
      Storage.prototype.setItem = original;
    }
    const perfil = activar();
    aplicacion.vistaDelHistorial = null;
    aplicacion.guardarVistaParaIdioma();
    sessionStorage.setItem('byte-ia-vista-idioma',
      JSON.stringify({ perfil: perfil.id }));
    expect(aplicacion.restaurarVistaTrasIdioma()).toBe(true);
  });

  it('nombre del diploma sin aviso en el DOM no rompe', () => {
    activar();
    const aviso = porId('aviso-nombre-diploma');
    aviso.remove();
    const campo = porId('campo-nombre');
    campo.value = 'Ana';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    document.body.appendChild(aviso);
  });

  it('cambiarIdioma guarda la vista antes de recargar', () => {
    const perfil = activar();
    aplicacion.seleccionarPerfil(perfil.id);
    try { window.cambiarIdioma('ca'); } catch (e) { /* jsdom no navega */ }
    const guardado = JSON.parse(sessionStorage.getItem('byte-ia-vista-idioma'));
    expect(guardado.perfil).toBe(perfil.id);
  });

  it('iniciarAplicacion retoma la vista guardada tras idioma', () => {
    const perfil = activar();
    aplicacion.guardarProgreso();
    sessionStorage.setItem('byte-ia-vista-idioma',
      JSON.stringify({ perfil: perfil.id, vista: 'vista-mapa' }));
    aplicacion.iniciarAplicacion();
    expect(aplicacion.estadoJuego.id).toBe(perfil.id);
  });
});

describe('v4: herramientas con fecha y etiqueta docente (C-13/C-19)', () => {
  it('cada ficha muestra comprobación fechada y las de adulto, etiqueta', () => {
    activar();
    aplicacion.irAMision(15);
    const texto = document.body.textContent;
    expect(texto).toContain('17 de diciembre de 2026');
    expect(texto).toContain('Para tu docente');
  });

  it('recursos docentes llevan etiqueta visible', () => {
    aplicacion.pintarRecursos();
    const docente = document.querySelector('[data-recursos="docente"]');
    expect(docente.textContent).toContain('Para tu docente');
  });
});
