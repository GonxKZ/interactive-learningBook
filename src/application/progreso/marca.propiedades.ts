import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { marcaArbitraria } from './_pruebas/marcas.ts';
import { esMarca } from './marca.ts';

describe('reconocer una marca guardada', () => {
  test.prop([marcaArbitraria])('toda marca válida se reconoce, también tras pasar por JSON', (marca) => {
    expect(esMarca(marca)).toBe(true);
    expect(esMarca(JSON.parse(JSON.stringify(marca)))).toBe(true);
  });

  test.prop([fc.anything()])('cualquier otra cosa se examina sin romperse', (valor) => {
    expect(typeof esMarca(valor)).toBe('boolean');
  });

  test.prop([marcaArbitraria, fc.constantFrom('clase', 'elemento', 'cuando')])(
    'sin uno de sus campos comunes deja de ser una marca',
    (marca, campo) => {
      const recortada = Object.fromEntries(Object.entries(marca).filter(([nombre]) => nombre !== campo));
      expect(esMarca(recortada)).toBe(false);
    },
  );
});
