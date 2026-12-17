// Lógica pura del inventario de actividades (QA-07).
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const requerir = createRequire(import.meta.url);
const logica = requerir('../../../../herramientas/inventario_logica.js');

describe('inventario_logica', () => {
  it('misionDeNombre extrae el número o devuelve vacío', () => {
    expect(logica.misionDeNombre('listaTarjetasMision22')).toBe(22);
    expect(logica.misionDeNombre('listaMensajesSpam')).toBe('');
  });

  it('hayDuplicados sin distinguir mayúsculas', () => {
    expect(logica.hayDuplicados(['a', 'B'])).toBe(false);
    expect(logica.hayDuplicados(['a', ' A '])).toBe(true);
  });

  it('indiceMasLarga solo si es única', () => {
    expect(logica.indiceMasLarga(['a', 'abc', 'ab'])).toBe(1);
    expect(logica.indiceMasLarga(['ab', 'cd'])).toBe(-1);
  });

  it('celdaCsv entrecomilla y escapa', () => {
    expect(logica.celdaCsv('a"b\nc')).toBe('"a""b c"');
  });
});
