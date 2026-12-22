import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { mascara } from './bits.ts';
import { operar, OPERACIONES, recorrer, type Entrada, type Operacion } from './camino.ts';
import {
  conSigno,
  decodificar,
  FORMATOS,
  MODOS,
  NOMBRES_DE_FORMATO,
  redondear,
  valorDe,
} from './flotante.ts';
import {
  dividirRacionales,
  multiplicarRacionales,
  restarRacionales,
  sumarRacionales,
  type Racional,
} from './racional.ts';

const EXACTAS: Record<Operacion, (a: Racional, b: Racional) => Racional | null> = {
  sumar: sumarRacionales,
  restar: restarRacionales,
  multiplicar: multiplicarRacionales,
  dividir: dividirRacionales,
};

/** Dos números cualesquiera, o dos con exponentes cercanos, que es donde se cancela y se empata. */
const entrada = fc
  .record({
    nombre: fc.constantFrom(...NOMBRES_DE_FORMATO),
    operacion: fc.constantFrom(...OPERACIONES),
    modo: fc.constantFrom(...MODOS),
    subnormales: fc.boolean(),
    bruto: fc.bigInt({ min: 0n, max: mascara(64) }),
    otro: fc.bigInt({ min: 0n, max: mascara(64) }),
    lejos: fc.option(fc.integer({ min: -60, max: 60 })),
  })
  .map(({ nombre, operacion, modo, subnormales, bruto, otro, lejos }): Entrada => {
    const formato = FORMATOS[nombre];
    const a = bruto & mascara(formato.anchura);
    const b = otro & mascara(formato.anchura);
    if (lejos === null) return { formato, operacion, modo, subnormales, a, b };
    const fraccion = BigInt(formato.bitsFraccion);
    const cerca = BigInt.asUintN(
      formato.anchura - 1,
      ((((a & ~formato.bitSigno) >> fraccion) + BigInt(lejos)) << fraccion) |
        (b & mascara(formato.bitsFraccion)),
    );
    return { formato, operacion, modo, subnormales, a, b: conSigno(formato, (b & 1n) === 1n ? 1 : 0, cerca) };
  });

describe('el camino de una operación', () => {
  test.prop([entrada], { numRuns: 4000 })(
    'acaba en el número que toca redondeando la fracción exacta',
    (e) => {
      const { formato: f, operacion, modo, subnormales, a, b } = e;
      const plano = (patron: bigint): bigint =>
        !subnormales && decodificar(f, patron).clase === 'subnormal' ? patron & f.bitSigno : patron;
      const [x, y] = [valorDe(f, plano(a)), valorDe(f, plano(b))];
      const { patron, avisos } = operar(e);
      const exacto = x === null || y === null ? null : EXACTAS[operacion](x, y);
      if (exacto === null) return;
      if (exacto.num === 0n) {
        expect(patron & ~f.bitSigno).toBe(0n);
        expect(avisos.inexacta).toBe(false);
        return;
      }
      expect(patron).toBe(redondear(f, exacto, modo, subnormales));
      const guardado = valorDe(f, patron);
      expect(avisos.inexacta).toBe(guardado === null || restarRacionales(guardado, exacto).num !== 0n);
    },
  );

  test.prop([entrada])('siempre empieza separando los campos y acaba con un patrón del formato', (e) => {
    const etapas = recorrer(e);
    expect(etapas[0].etapa).toBe('separar');
    const { patron } = operar(e);
    expect(patron >= 0n && patron <= mascara(e.formato.anchura)).toBe(true);
  });
});
