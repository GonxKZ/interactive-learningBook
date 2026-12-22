import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { leerPatron, mitadDeAbajo, patronDe } from './valores.ts';

describe('doblar un entero', () => {
  test.prop([fc.integer({ min: -(2 ** 31), max: 2 ** 31 - 1 })])(
    'deja lo mismo que guardarlo en una tabla de enteros de la mitad de bits',
    (numero) => {
      const patron = patronDe('int32', String(numero));
      if ('error' in patron) throw new Error(patron.error);
      expect(leerPatron('int16', mitadDeAbajo(patron)).valor).toBe(String(new Int16Array([numero])[0]));
      expect(leerPatron('uint16', mitadDeAbajo(patron)).valor).toBe(String(new Uint16Array([numero])[0]));
    },
  );
});
