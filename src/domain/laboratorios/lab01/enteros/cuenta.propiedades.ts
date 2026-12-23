import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { leerConSigno, mascara, patronDe } from '../comun/bits.ts';
import { avanzar, empezar, giroDe, invarianteDeLaCuenta } from './cuenta.ts';
import type { AnchuraC } from './lenguaje.ts';
import { INSTRUCCIONES, ejecutar, type Banderas } from './maquina.ts';

const APAGADAS: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };
const M64 = mascara(64);

/** Valores al azar y, a menudo, los extremos, donde se equivocan las cuentas. */
const patronArb = fc.oneof(
  fc.bigInt({ min: 0n, max: M64 }),
  fc.constantFrom(0n, 1n, 2n, 0x7fn, 0x80n, 0xffn, 0x8000_0000n, 0xffff_ffffn, 1n << 63n, M64),
);

describe('la cuenta paso a paso', () => {
  test.prop(
    [fc.constantFrom(...INSTRUCCIONES), fc.constantFrom<AnchuraC>(8, 16, 32, 64), patronArb, patronArb],
    { numRuns: 600 },
  )('acaba donde acaba el procesador y cumple su invariante en cada paso', (operacion, anchura, x, y) => {
    const [a, b] = [patronDe(x, anchura), patronDe(y, anchura)];
    const hasta = operacion === 'movsx' || operacion === 'movzx' ? 64 : anchura;
    const real = ejecutar(operacion, anchura, a, b, APAGADAS, hasta);
    let cuenta = empezar({ operacion, anchura, a, b, hasta });
    // Con 8 y 16 bits se puede pedir un desplazamiento de hasta 31 posiciones, más que bits hay.
    const maximo = Math.max(anchura, 31) + 2;
    for (let pasos = 0; pasos <= maximo; pasos += 1) {
      expect(invarianteDeLaCuenta(cuenta, anchura, a, b)).toBe(true);
      const paso = avanzar(cuenta, anchura);
      cuenta = paso.cuenta;
      if (paso.final !== null) {
        expect(paso.final).toEqual({
          resultado: real.resultado,
          otraMitad: real.alto,
          excepcion: real.excepcion,
        });
        expect(invarianteDeLaCuenta(cuenta, anchura, a, b)).toBe(true);
        return;
      }
    }
    throw new Error('la cuenta no termina');
  });

  test.prop([fc.constantFrom('add', 'sub'), fc.constantFrom<AnchuraC>(8, 16, 32, 64), patronArb, patronArb])(
    'las dos lecturas de la aguja caen siempre en el mismo sitio del círculo',
    (operacion, anchura, x, y) => {
      const [a, b] = [patronDe(x, anchura), patronDe(y, anchura)];
      let cuenta = empezar({ operacion, anchura, a, b });
      for (;;) {
        const giro = giroDe(cuenta, anchura);
        if (giro === null) throw new Error('una suma siempre gira');
        expect(patronDe(giro.sinSigno, anchura)).toBe(patronDe(giro.conSigno, anchura));
        const paso = avanzar(cuenta, anchura);
        cuenta = paso.cuenta;
        if (paso.final !== null) break;
      }
      const giro = giroDe(cuenta, anchura);
      const [sa, sb] = [leerConSigno(a, anchura), leerConSigno(b, anchura)];
      expect(giro?.conSigno).toBe(operacion === 'add' ? sa + sb : sa - sb);
    },
  );
});
