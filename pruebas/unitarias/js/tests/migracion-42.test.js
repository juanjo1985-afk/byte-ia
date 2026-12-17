// Estructural 1 (caso 14): migración de progreso 41 → 42 misiones.
// La antigua misión 5 se partió en dos (nuevas 5 y 6); las antiguas 6–41
// pasan a 7–42 sin pérdida silenciosa, al cargar y al importar.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

function perfil41() {
  const estrellas = new Array(41).fill(0);
  const completadas = new Array(41).fill(false);
  estrellas[4] = 3; completadas[4] = true;   // antigua 5 completada
  estrellas[5] = 2; completadas[5] = true;   // antigua 6 → nueva 7
  estrellas[40] = 1; completadas[40] = true; // antigua 41 → nueva 42
  return {
    nombre: 'Ana', estrellasPorMision: estrellas, completadas,
    actividadEnCurso: { mision: 5, indice: 3, aciertos: 2, semilla: 7, fallosSeguidos: 0, dia: '2026-12-17' },
  };
}

describe('migración 41 → 42', () => {
  it('duplica la antigua 5 en 5 y 6 y desplaza el resto', () => {
    const migrado = aplicacion.migrarPerfil41a42(perfil41(), 3);
    expect(migrado.estrellasPorMision).toHaveLength(42);
    expect(migrado.estrellasPorMision[4]).toBe(3);
    expect(migrado.estrellasPorMision[5]).toBe(3);
    expect(migrado.completadas[4]).toBe(true);
    expect(migrado.completadas[5]).toBe(true);
    expect(migrado.estrellasPorMision[6]).toBe(2);
    expect(migrado.estrellasPorMision[41]).toBe(1);
    expect(migrado.completadas[41]).toBe(true);
    // La actividad a medias de la antigua 5 (clasificar mensajes) pasa a la 6.
    expect(migrado.actividadEnCurso.mision).toBe(6);
    expect(migrado.actividadEnCurso.indice).toBe(3);
  });

  it('no remigra un perfil ya en versión 4 ni uno de 42', () => {
    const nuevo = perfil41();
    nuevo.estrellasPorMision = new Array(42).fill(0);
    nuevo.completadas = new Array(42).fill(false);
    expect(aplicacion.migrarPerfil41a42(nuevo, 4)).toBe(nuevo);
    expect(aplicacion.migrarPerfil41a42(perfil41(), 4).estrellasPorMision).toHaveLength(41);
  });

  it('ramas defensivas: datos ausentes, listas parciales y actividad fuera de rango', () => {
    expect(aplicacion.migrarPerfil41a42(null, 3)).toBeNull();
    expect(aplicacion.migrarPerfil41a42('Ana', 3)).toBe('Ana');
    const parcial = perfil41();
    parcial.completadas = 'no es una lista';
    delete parcial.actividadEnCurso;
    const migradoParcial = aplicacion.migrarPerfil41a42(parcial, 3);
    expect(migradoParcial.estrellasPorMision).toHaveLength(42);
    expect(migradoParcial.completadas).toEqual(new Array(42).fill(false));
    const fuera = perfil41();
    fuera.actividadEnCurso = { mision: 42, indice: 0 };
    expect(aplicacion.migrarPerfil41a42(fuera, 3).actividadEnCurso.mision).toBe(42);
    const actividadInvalida = perfil41();
    actividadInvalida.actividadEnCurso = 'a medias';
    expect(aplicacion.migrarPerfil41a42(actividadInvalida, 3).actividadEnCurso)
      .toBe('a medias');
  });

  it('el almacén nuevo es versión 4 y hay 42 reiniciadores', () => {
    expect(aplicacion.almacen.version).toBe(4);
    expect(Object.keys(aplicacion.reiniciadoresMision)).toHaveLength(42);
    expect(aplicacion.listaTarjetasReglasDatos.length).toBeGreaterThan(0);
  });
});
