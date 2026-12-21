import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { letra, sustituirDirecciones } from './direcciones.ts';

/** Una dirección dentro de una de las zonas de memoria del programa: cuál y a qué distancia de su inicio. */
interface Hueco {
  readonly zona: number;
  readonly distancia: number;
  readonly forma: 'hex' | 'decimal';
}

const ZONAS = 4;
const hueco: fc.Arbitrary<Hueco> = fc.record({
  zona: fc.integer({ min: 0, max: ZONAS - 1 }),
  distancia: fc.integer({ min: 0, max: 0x7fff }),
  forma: fc.constantFrom('hex', 'decimal'),
});
/** Texto sin cifras ni letras que puedan leerse como hexadecimal. */
const texto = fc.stringMatching(/^[ g-wG-W:,()=\n<>]{0,12}$/u);
const plantilla = fc.array(fc.tuple(texto, hueco), { maxLength: 12 });

/**
 * Cada ejecución coloca las zonas en otro sitio, como hace Linux. Las zonas quedan muy separadas
 * para que dos direcciones coincidan solo si son la misma.
 */
const colocacion = fc.tuple(
  ...Array.from({ length: ZONAS }, (_, zona) =>
    fc.bigInt({ min: 0n, max: 0x3fffn }).map((pagina) => (BigInt(zona + 1) << 44n) + (pagina << 12n)),
  ),
);

const rellenar = (huecos: readonly (readonly [string, Hueco])[], zonas: readonly bigint[]): string =>
  huecos
    .map(([antes, { zona, distancia, forma }]) => {
      const valor = (zonas[zona] ?? 0n) + BigInt(distancia);
      return `${antes} ${forma === 'hex' ? `0x${valor.toString(16)}` : valor.toString()} `;
    })
    .join('');

describe('leyes de los nombres de las direcciones', () => {
  test.prop([plantilla, colocacion, colocacion])(
    'el mismo programa colocado en otro sitio deja exactamente el mismo texto',
    (huecos, unas, otras) => {
      const [una, otra] = sustituirDirecciones(
        { salida: rellenar(huecos, unas), errores: '' },
        { salida: rellenar(huecos, otras), errores: '' },
      );
      expect(otra).toEqual(una);
      expect(una.salida).not.toMatch(/0x[0-9a-f]{9,}/u);
    },
  );

  test.prop([plantilla, colocacion, colocacion])(
    'hay a lo sumo una letra por dirección distinta',
    (huecos, unas, otras) => {
      const [una] = sustituirDirecciones(
        { salida: rellenar(huecos, unas), errores: '' },
        { salida: rellenar(huecos, otras), errores: '' },
      );
      const letras = new Set(una.salida.match(/‹[A-Z]+/gu) ?? []);
      const distintas = new Set(huecos.map(([, { zona, distancia }]) => `${zona}:${distancia}`));
      expect(letras.size).toBeLessThanOrEqual(distintas.size);
    },
  );

  test.prop([fc.string(), fc.string()])(
    'con una sola ejecución, las dos copias salen iguales',
    (salida, errores) => {
      const [una, otra] = sustituirDirecciones({ salida, errores }, { salida, errores });
      expect(otra).toEqual(una);
    },
  );

  test.prop([fc.array(fc.oneof(texto, fc.integer({ min: 0, max: 2 ** 31 }).map(String)))])(
    'un texto sin direcciones no cambia',
    (trozos) => {
      const escrito = { salida: trozos.join(' '), errores: trozos.join('\n') };
      expect(sustituirDirecciones(escrito, escrito)).toEqual([escrito, escrito]);
    },
  );

  test.prop([fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 5000 })])(
    'cada número da una letra distinta, en orden',
    (uno, otro) => {
      expect(letra(uno) === letra(otro)).toBe(uno === otro);
      if (uno < otro) {
        const [a, b] = [letra(uno), letra(otro)];
        expect(a.length < b.length || (a.length === b.length && a < b)).toBe(true);
      }
    },
  );
});
