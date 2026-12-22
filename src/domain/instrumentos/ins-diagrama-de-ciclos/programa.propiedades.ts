/** Lo que el diagrama dice con letras, comprobado al ejecutar los mismos programas con números. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { REGISTROS, calculaLoMismo } from './programa.ts';
import type { Instruccion, Registro } from './programa.ts';

/** La dirección sale siempre de `a0`, que nadie cambia: dos direcciones escritas distinto son distintas. */
const BASE = 'a0';
const lee = fc.constantFrom(...REGISTROS);
const escribe = fc.constantFrom(...REGISTROS.filter((registro) => registro !== BASE));
const inmediato = fc.integer({ min: -3, max: 3 }).map((veces) => veces * 4);
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    operacion: fc.constantFrom('add', 'sub', 'xor'),
    rd: escribe,
    rs1: lee,
    rs2: lee,
    inmediato: fc.constant(0),
  }),
  fc.record({ operacion: fc.constant('addi'), rd: escribe, rs1: lee, rs2: fc.constant(null), inmediato }),
  fc.record({
    operacion: fc.constant('lw'),
    rd: escribe,
    rs1: fc.constant(BASE),
    rs2: fc.constant(null),
    inmediato,
  }),
  fc.record({
    operacion: fc.constant('sw'),
    rd: fc.constant(null),
    rs1: fc.constant(BASE),
    rs2: lee,
    inmediato,
  }),
);
const programa = fc.array(instruccion, { minLength: 2, maxLength: 8 });
const datos = fc.array(fc.integer(), { minLength: REGISTROS.length, maxLength: REGISTROS.length });

interface Final {
  readonly registros: ReadonlyMap<Registro, number>;
  readonly memoria: ReadonlyMap<number, number>;
}

/** Una máquina de 32 bits. Lo que nadie ha escrito en memoria es un número que depende de su dirección. */
function ejecutar(lineas: readonly Instruccion[], alEmpezar: readonly number[]): Final {
  const registros = new Map<Registro, number>(REGISTROS.map((registro, i) => [registro, alEmpezar[i] ?? 0]));
  const memoria = new Map<number, number>();
  const hay = (registro: Registro | null): number =>
    registro === null || registro === 'zero' ? 0 : (registros.get(registro) ?? 0);
  for (const { operacion, rd, rs1, rs2, inmediato: numero } of lineas) {
    const direccion = (hay(rs1) + numero) | 0;
    if (operacion === 'sw') memoria.set(direccion, hay(rs2));
    if (rd === null) continue;
    const resultado = {
      add: hay(rs1) + hay(rs2),
      sub: hay(rs1) - hay(rs2),
      xor: hay(rs1) ^ hay(rs2),
      addi: direccion,
      lw: memoria.get(direccion) ?? Math.imul(direccion ^ 0x5bd1e995, 0x01000193),
      sw: 0,
    }[operacion];
    registros.set(rd, resultado | 0);
  }
  registros.set('zero', 0);
  return { registros, memoria };
}

const conLosOperandosAlReves = (una: Instruccion): Instruccion =>
  una.rs2 === null || una.operacion === 'sw' ? una : { ...una, rs1: una.rs2, rs2: una.rs1 };

/** Lo que hace el lector: cambia de orden dos vecinas o los operandos de una. */
type Cambio = readonly ['subir' | 'girar', number];
const cambios: fc.Arbitrary<readonly Cambio[]> = fc.array(
  fc.tuple(fc.constantFrom('subir', 'girar'), fc.nat({ max: 7 })),
  { minLength: 1, maxLength: 3 },
);
const cambiar = (lineas: readonly Instruccion[], [tipo, i]: Cambio): readonly Instruccion[] => {
  const [una, otra] = [lineas[i], lineas[i + 1]];
  if (una === undefined) return lineas;
  if (tipo === 'girar') return lineas.with(i, conLosOperandosAlReves(una));
  return otra === undefined ? lineas : lineas.with(i, otra).with(i + 1, una);
};

describe('lo que se dice del resultado', () => {
  test.prop([programa, cambios, datos])(
    'si dice que dos programas calculan lo mismo, con números también',
    (original, hechos, alEmpezar) => {
      const otro = hechos.reduce(cambiar, original);
      fc.pre(calculaLoMismo(original, otro, REGISTROS));
      expect(ejecutar(otro, alEmpezar)).toEqual(ejecutar(original, alEmpezar));
    },
  );

  test.prop([programa])(
    'da igual en qué orden estén los operandos de una suma o de una O exclusiva',
    (original) => {
      const girado = original.map((una) => (una.operacion === 'sub' ? una : conLosOperandosAlReves(una)));
      expect(calculaLoMismo(original, girado, REGISTROS)).toBe(true);
    },
  );
});
