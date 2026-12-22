import { fc } from '@fast-check/vitest';
import { MAXIMO_DE_SENTENCIAS, REGISTROS } from '../programa.ts';
import type { Registro, Sentencia } from '../programa.ts';

export const byte = fc.integer({ min: 0, max: 255 });

export const sentenciaSobre = (registros: readonly Registro[]): fc.Arbitrary<Sentencia> => {
  const registro = fc.constantFrom(...registros);
  return fc.oneof(
    fc.record({ tipo: fc.constant('escribir' as const), registro, valor: byte }),
    fc.record({ tipo: fc.constantFrom('poner-bits' as const, 'quitar-bits' as const), registro, bits: byte }),
    fc.record({ tipo: fc.constantFrom('leer' as const, 'tirar' as const), registro }),
    fc.record({ tipo: fc.constant('esperar' as const), registro, bits: byte }),
  );
};

export const programaDe = (sentencia: fc.Arbitrary<Sentencia>): fc.Arbitrary<Sentencia[]> =>
  fc.array(sentencia, { minLength: 1, maxLength: MAXIMO_DE_SENTENCIAS });

export const programa = programaDe(sentenciaSobre(REGISTROS));
