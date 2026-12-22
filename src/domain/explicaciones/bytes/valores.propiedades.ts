import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { decodificar, exacto, vecino } from './coma-flotante.ts';
import { FLOTANTES } from './formatos.ts';
import { enEspanol, leerPatron, mitadDeAbajo, patronDe } from './valores.ts';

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

describe('el hueco hasta el siguiente', () => {
  const formato = FLOTANTES.float16;
  /** El valor de un `float16` contado en unidades del número más pequeño que tiene. */
  const enUnidades = (patron: bigint): bigint => {
    const { negativo, mantisa, exponente } = decodificar(patron, formato);
    return (negativo ? -mantisa : mantisa) << BigInt(exponente + 24);
  };

  test.prop([fc.bigInt({ min: 0n, max: 0xffffn })], { numRuns: 2000 })(
    'es la resta exacta de los dos',
    (bits) => {
      const siguiente = vecino(bits, formato, 1);
      fc.pre(decodificar(bits, formato).clase === 'normal' && siguiente !== null);
      const { nota } = leerPatron('float16', { bits, anchura: 16 });
      if (siguiente === null || decodificar(siguiente, formato).clase === 'infinito')
        expect(nota).toContain('Es el mayor que cabe');
      else if (vecino(bits, formato, -1) === 0xfc00n) expect(nota).toContain('Es el menor que cabe');
      else
        expect(nota).toBe(
          `De aquí al siguiente float16 hay ${enEspanol(exacto(enUnidades(siguiente) - enUnidades(bits), -24, 3))}.`,
        );
    },
  );
});
