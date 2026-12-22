import { describe, expect, it } from 'vitest';
import { leerConSigno } from '../comun/bits.ts';
import { explicarBandera } from './banderas.ts';
import { OPERACIONES_DE_ENTEROS, type OperacionDeEnteros } from './cuenta.ts';
import type { EstadoDeEnteros } from './estado.ts';
import { ejecutar, type Banderas, type NombreDeBandera } from './maquina.ts';
import { motorDeEnteros as motor } from './motor.ts';

const CUALES: readonly NombreDeBandera[] = ['cf', 'of', 'sf', 'zf'];
const APAGADAS: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };
const ENCENDIDAS: Banderas = { cf: 1, of: 1, sf: 1, zf: 1 };
const SIN_DEFINIR: Banderas = { cf: 'indefinida', of: 'indefinida', sf: 'indefinida', zf: 'indefinida' };

/**
 * La cuenta ya terminada, sin dar los pasos: son miles de casos. El motor acaba siempre en estos mismos bits y banderas,
 * que es uno de sus invariantes.
 */
function acabar(operacion: OperacionDeEnteros, a: bigint, b: bigint, antes = APAGADAS): EstadoDeEnteros {
  const [signoA, signoB] = ['con-signo', 'con-signo'] as const;
  const recorta = operacion === 'truncar';
  const inicio = motor.iniciar({ anchura: recorta ? 16 : 8, operacion, a, b, signoA, signoB });
  if (recorta) {
    const final = { resultado: a & 0xffn, otraMitad: null, excepcion: false };
    return { ...inicio, final, banderas: antes, banderasAntes: antes };
  }
  const { resultado, alto, excepcion, banderas } = ejecutar(
    operacion,
    8,
    a,
    b,
    antes,
    inicio.anchuraResultado,
  );
  const final = { resultado, otraMitad: alto, excepcion };
  return { ...inicio, final, banderas, banderasAntes: antes };
}

/** Lo que da la cuenta sin límite de bits, hecho aquí aparte para no fiarse del motor. */
function exacta({ operacion, a, b }: EstadoDeEnteros, conSigno: boolean): bigint {
  const [x, y] = conSigno ? [leerConSigno(a, 8), leerConSigno(b, 8)] : [a, b];
  if (operacion === 'add') return x + y;
  if (operacion === 'neg') return -x;
  if (operacion === 'mul' || operacion === 'imul') return x * y;
  return x - y;
}

const cabeEn8 = (valor: bigint, conSigno: boolean): boolean =>
  conSigno ? valor >= -128n && valor <= 127n : valor >= 0n && valor <= 255n;

/** Los ocho bits del resultado, también los que CMP calcula y no guarda. */
const queda = (estado: EstadoDeEnteros): bigint =>
  estado.final?.resultado ?? BigInt.asUintN(8, exacta(estado, false));

const esDe = (estado: EstadoDeEnteros, ...operaciones: readonly OperacionDeEnteros[]): boolean =>
  operaciones.includes(estado.operacion);

const mueve = ({ b }: EstadoDeEnteros): number => Number(b % 32n);

/** El último bit que sale al mover A, contado sobre A y no paso a paso. */
function ultimoQueSale({ operacion, a, b }: EstadoDeEnteros): bigint {
  const n = Number(b % 32n);
  if (operacion === 'shl') return (a >> BigInt(8 - n)) & 1n;
  if (operacion === 'rol') return (a >> BigInt((8 - (n % 8)) % 8)) & 1n;
  if (operacion === 'ror') return (a >> BigInt((n + 7) % 8)) & 1n;
  return (leerConSigno(a, 8) >> BigInt(n - 1)) & 1n;
}

/** Cada frase que se puede leer en una bandera y lo que tiene que pasar para que sea verdad. */
const VERDADES: readonly (readonly [
  RegExp,
  (estado: EstadoDeEnteros, cual: NombreDeBandera, antes: Banderas) => boolean,
])[] = [
  [
    /^Leído sin signo, el resultado no cabía\.$/u,
    (e) => esDe(e, 'add', 'sub', 'cmp', 'neg') && !cabeEn8(exacta(e, false), false),
  ],
  [
    /^Leído sin signo, el resultado cabe\.$/u,
    (e) => esDe(e, 'add', 'sub', 'cmp', 'neg') && cabeEn8(exacta(e, false), false),
  ],
  [
    /^Leído con signo, el resultado no cabía\.$/u,
    (e) => esDe(e, 'add', 'sub', 'cmp', 'neg') && !cabeEn8(exacta(e, true), true),
  ],
  [
    /^Leído con signo, el resultado cabe\.$/u,
    (e) => esDe(e, 'add', 'sub', 'cmp', 'neg') && cabeEn8(exacta(e, true), true),
  ],
  [
    /^El producto cabe entero en la mitad baja\. CF y OF se apagan las dos a la vez\.$/u,
    (e) =>
      esDe(e, 'mul', 'imul') &&
      cabeEn8(exacta(e, e.operacion === 'imul'), e.operacion === 'imul') &&
      e.banderas.cf === 0 &&
      e.banderas.of === 0,
  ],
  [
    /^El producto no cabe en la mitad baja\. CF y OF se encienden las dos a la vez\.$/u,
    (e) =>
      esDe(e, 'mul', 'imul') &&
      !cabeEn8(exacta(e, e.operacion === 'imul'), e.operacion === 'imul') &&
      e.banderas.cf === 1 &&
      e.banderas.of === 1,
  ],
  [
    /^(?:AND|OR|XOR) la apaga siempre\.$/u,
    (e, cual) => esDe(e, 'and', 'or', 'xor') && e.banderas[cual] === 0,
  ],
  [
    /^Guarda el último bit que ha salido por el extremo\.$/u,
    (e) => mueve(e) > 0 && e.banderas.cf === Number(ultimoQueSale(e)),
  ],
  [
    /^El bit más alto ha cambiado al mover los bits una posición\.$/u,
    (e) => mueve(e) === 1 && e.a >> 7n !== queda(e) >> 7n,
  ],
  [
    /^El bit más alto sigue siendo el mismo después de mover los bits una posición\.$/u,
    (e) => mueve(e) === 1 && e.a >> 7n === queda(e) >> 7n,
  ],
  [/^El bit más alto del resultado es 1\. Leído con signo, es negativo\.$/u, (e) => queda(e) >> 7n === 1n],
  [/^El bit más alto del resultado es 0\. Leído con signo, no es negativo\.$/u, (e) => queda(e) >> 7n === 0n],
  [/^Todos los bits del resultado son 0\.$/u, (e) => queda(e) === 0n],
  [/^Algún bit del resultado es 1\.$/u, (e) => queda(e) !== 0n],
  [
    /^La división ha fallado y las banderas no se han tocado\.$/u,
    (e, cual, antes) => e.final?.excepcion === true && e.banderas[cual] === antes[cual],
  ],
  [
    /^Si no se mueve ningún bit, (?:SHL|SHR|SAR|ROL|ROR) no toca las banderas\. Sigue como estaba\.$/u,
    (e, cual, antes) => mueve(e) === 0 && antes[cual] !== 'indefinida' && e.banderas[cual] === antes[cual],
  ],
  [
    /^(?:NOT|MOVSX|MOVZX|Quedarse con los bits de abajo) no toca esta bandera\. Sigue como estaba\.$/u,
    (e, cual, antes) => antes[cual] !== 'indefinida' && e.banderas[cual] === antes[cual],
  ],
  [
    /^(?:ROL|ROR) no toca esta bandera\. Sigue como estaba\.$/u,
    (e, cual, antes) =>
      mueve(e) > 0 &&
      (cual === 'sf' || cual === 'zf') &&
      antes[cual] !== 'indefinida' &&
      e.banderas[cual] === antes[cual],
  ],
  [
    /^No se sabe cuánto vale\. Una cuenta anterior la dejó sin definir y .+ no la toca\.$/u,
    (e, cual, antes) =>
      antes[cual] === 'indefinida' &&
      e.banderas[cual] === 'indefinida' &&
      (esDe(e, 'not', 'movsx', 'movzx', 'truncar') ||
        (esDe(e, 'shl', 'shr', 'sar', 'rol', 'ror') && mueve(e) === 0) ||
        (esDe(e, 'rol', 'ror') && (cual === 'sf' || cual === 'zf'))),
  ],
  [
    /^El manual de Intel solo define esta bandera cuando se mueve una posición\. Con más, puede valer cualquier cosa\.$/u,
    (e, cual) => mueve(e) > 1 && cual === 'of' && e.banderas.of === 'indefinida',
  ],
  [
    /^El manual de Intel no define esta bandera si se mueven tantas posiciones como bits hay, o más\. Puede valer cualquier cosa\.$/u,
    (e, cual) => esDe(e, 'shl', 'shr') && mueve(e) >= 8 && cual === 'cf' && e.banderas.cf === 'indefinida',
  ],
  [
    /^Después de (?:MUL|IMUL|DIV|IDIV), el manual de Intel no promete nada sobre esta bandera\. Puede valer cualquier cosa\.$/u,
    (e, cual) => esDe(e, 'mul', 'imul', 'div', 'idiv') && e.banderas[cual] === 'indefinida',
  ],
];

const VALORES = [0n, 1n, 2n, 3n, 0x40n, 0x7fn, 0x80n, 0x81n, 0xaan, 0xf0n, 0xfen, 0xffn];
const CUENTAS = [...Array.from({ length: 11 }, (_, k) => BigInt(k)), 16n, 31n, 32n, 33n, 40n, 0xffn];
const MUEVEN: readonly OperacionDeEnteros[] = ['shl', 'shr', 'sar', 'rol', 'ror'];

describe('lo que se lee en cada bandera', () => {
  it.each(OPERACIONES_DE_ENTEROS)('después de %s, cada frase es verdad', (operacion) => {
    const mentiras: string[] = [];
    for (const antes of [APAGADAS, ENCENDIDAS, SIN_DEFINIR])
      for (const a of VALORES)
        for (const b of MUEVEN.includes(operacion) ? CUENTAS : VALORES) {
          const estado = acabar(operacion, a, b, antes);
          for (const cual of CUALES) {
            const frase = explicarBandera(estado, cual);
            const suya = VERDADES.find(([forma]) => forma.test(frase));
            if (suya?.[1](estado, cual, antes) !== true) mentiras.push(`${a} y ${b}, ${cual}: ${frase}`);
          }
        }
    expect(mentiras.slice(0, 5)).toEqual([]);
  });

  it('240 × 254 sin signo no habla del signo', () => {
    expect(explicarBandera(acabar('mul', 0xf0n, 0xfen), 'of')).toBe(
      'El producto no cabe en la mitad baja. CF y OF se encienden las dos a la vez.',
    );
  });

  it('un NOT después de una bandera sin definir no se lleva la culpa', () => {
    expect(explicarBandera(acabar('not', 1n, 0n, SIN_DEFINIR), 'sf')).toBe(
      'No se sabe cuánto vale. Una cuenta anterior la dejó sin definir y NOT no la toca.',
    );
  });

  it('mientras la cuenta no acaba, no dice nada del resultado', () => {
    const estado = { ...acabar('add', 1n, 1n), final: null };
    expect(CUALES.map((cual) => explicarBandera(estado, cual))).toEqual(
      CUALES.map(() => 'Sigue como estaba antes de empezar. Se decide al terminar la cuenta.'),
    );
  });
});
