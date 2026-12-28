import { describe, expect, it, test } from 'vitest';
import { tipoComun } from '../../laboratorios/lab05/comun/conversiones.ts';
import { fundamental } from '../../laboratorios/lab05/comun/tipos.ts';
import { deTexto, racional } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  comoNumero,
  convertir,
  declarar,
  enElPapel,
  limitesDe,
  mezclar,
  operar,
  promocionar,
  TIPOS,
} from './mezcla.ts';
import type { Regla, Tipo } from './mezcla.ts';
import { iniciar, motor, porQueNoVale } from './motor.ts';

const de = (texto: string): Racional => {
  const numero = deTexto(texto);
  if (numero === null) throw new Error(`«${texto}» no es un número`);
  return numero;
};
const comun = (a: Tipo, b: Tipo, plataforma: 'linux' | 'windows' = 'linux') =>
  mezclar(promocionar(a), promocionar(b), plataforma);

describe('el tipo de los dos', () => {
  it('es el mismo que da la mesa de conversiones del laboratorio, en todas las parejas', () => {
    const distintas = TIPOS.flatMap((a) =>
      TIPOS.flatMap((b) => {
        const [aqui, alli] = [comun(a, b).comun, tipoComun(fundamental(enC(a)), fundamental(enC(b)))];
        return alli.clase === 'fundamental' && alli.nombre === enC(aqui) ? [] : [`${a} y ${b}: ${aqui}`];
      }),
    );
    expect(distintas).toEqual([]);
  });

  it('no depende de cuál va delante', () => {
    for (const plataforma of ['linux', 'windows'] as const)
      for (const a of TIPOS)
        for (const b of TIPOS) expect(comun(a, b, plataforma)).toEqual(comun(b, a, plataforma));
  });

  // Las parejas de Windows se comprobaron con `clang++ --target=x86_64-pc-windows-msvc` y `static_assert`.
  test.each<[Tipo, Tipo, Tipo, Regla]>([
    ['long', 'unsigned', 'unsigned long', 'ninguno-sirve'],
    ['int', 'unsigned long', 'unsigned long', 'sin-signo'],
    ['long long', 'unsigned long', 'long long', 'caben'],
    ['long long', 'unsigned', 'long long', 'caben'],
    ['long', 'int', 'long', 'rango'],
    ['unsigned long long', 'float', 'float', 'real'],
  ])('en Windows, un %s y un %s van a %s', (a, b, tipo, regla) => {
    expect(comun(a, b, 'windows')).toEqual({ comun: tipo, regla });
  });

  test.each<[Tipo, Tipo, Tipo, Regla]>([
    ['int', 'unsigned', 'unsigned', 'sin-signo'],
    ['long', 'unsigned', 'long', 'caben'],
    ['long long', 'unsigned long', 'unsigned long long', 'ninguno-sirve'],
    ['long', 'long long', 'long long', 'rango'],
    ['char', 'char', 'int', 'iguales'],
    ['char', 'long', 'long', 'rango'],
    ['float', 'double', 'double', 'real'],
  ])('en Linux, un %s y un %s van a %s', (a, b, tipo, regla) => {
    expect(comun(a, b)).toEqual({ comun: tipo, regla });
  });
});

/** El nombre completo que usa el laboratorio. */
const enC = (tipo: Tipo): string => (tipo === 'unsigned' ? 'unsigned int' : tipo);

describe('lo que queda en una variable', () => {
  test.each<[Tipo, string, string | null]>([
    ['int', '−1', '−1'],
    ['unsigned', '−1', '4\u202F294\u202F967\u202F295'],
    ['char', '300', '44'],
    ['int', '3000000000', '−1\u202F294\u202F967\u202F296'],
    ['int', '2,9', '2'],
    ['int', '−2,9', '−2'],
    ['int', '3000000000,5', null],
    [
      'unsigned long long',
      '18446744073709551615',
      '18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F615',
    ],
    ['long long', '18446744073709551616', null],
    ['float', '16777217', '16\u202F777\u202F216'],
    ['float', '0,1', '0,10000000149011611…'],
    ['double', '16777217', '16\u202F777\u202F217'],
    ['float', '1e39', null],
  ])('%s x = %s', (tipo, escrito, queda) => {
    const valor = declarar(tipo, de(escrito), 'linux');
    expect(valor === null ? null : comoNumero(valor)).toBe(queda);
  });

  it('un `long` de Windows se queda con 32 bits', () => {
    expect(declarar('long', de('4294967296'), 'windows')).toEqual(racional(0n));
    expect(declarar('long', de('4294967296'), 'linux')).toEqual(racional(4_294_967_296n));
    expect(limitesDe('unsigned long', 'windows')).toEqual({ menor: 0n, mayor: 4_294_967_295n });
  });

  it('al pasar al tipo común, el −1 se va al otro extremo', () => {
    expect(convertir(racional(-1n), 'unsigned long', 'linux')).toEqual(racional(2n ** 64n - 1n));
    expect(convertir(racional(-1n), 'long', 'linux')).toEqual(racional(-1n));
  });
});

describe('lo que se cuenta al convertir un −1', () => {
  const alConvertir = (b: Tipo): string => {
    let estado = iniciar({
      plataforma: 'linux',
      operacion: '<',
      a: { tipo: 'int', numero: '−1' },
      b: { tipo: b, numero: '1' },
    });
    for (const _ of ['promoción', 'elección']) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
    return motor
      .reducir(estado, { tipo: 'seguir' })
      .sucesos.map((suceso) => motor.narrar(suceso).texto)
      .join(' ');
  };

  it('a otro que mide lo mismo, los bits no cambian', () => {
    expect(alConvertir('unsigned')).toContain('Los bits de `a` son los mismos');
  });

  it('a uno más largo, los nuevos se rellenan con unos', () => {
    expect(alConvertir('unsigned long')).toContain('se alarga primero a 64 bits');
    expect(alConvertir('unsigned long')).not.toContain('los mismos');
  });

  it('un entero de más de 64 bits no es de ningún tipo, y uno con decimales puede no caber en el suyo', () => {
    expect(porQueNoVale('int', de('99999999999999999999'))).toContain('ningún entero');
    expect(porQueNoVale('int', de('3000000000,5'))).toContain('no cabe en un `int`');
  });
});

describe('la cuenta', () => {
  const mayor = racional(2n ** 32n - 1n);

  it('se hace con lo que cabe en el tipo común', () => {
    expect(operar('<', mayor, racional(1n), 'unsigned', 'linux')).toEqual({ clase: 'cierto', valor: false });
    expect(operar('+', mayor, racional(1n), 'unsigned', 'linux')).toEqual({
      clase: 'numero',
      tipo: 'unsigned',
      valor: racional(0n),
    });
    expect(operar('-', racional(2n), racional(3n), 'unsigned long', 'windows')).toEqual({
      clase: 'numero',
      tipo: 'unsigned long',
      valor: mayor,
    });
  });

  it('un entero con signo que no cabe no tiene resultado, y en un real sale infinito', () => {
    const dosMil = racional(2_000_000_000n);
    expect(operar('+', dosMil, dosMil, 'int', 'linux')).toEqual({ clase: 'sin-definir', tipo: 'int' });
    const enorme = de('3e38');
    expect(operar('*', enorme, racional(-2n), 'float', 'linux')).toEqual({
      clase: 'infinito',
      tipo: 'float',
      negativo: true,
    });
  });

  it('en un real se redondea una vez, y es lo que da la máquina', () => {
    for (const [a, b] of [
      [0.1, 0.2],
      [1e16, 1],
      [1 / 3, 3],
    ] as const) {
      const suma = operar('+', de(exacto(a)), de(exacto(b)), 'double', 'linux');
      expect(suma).toMatchObject({ clase: 'numero', valor: de(exacto(a + b)) });
      const producto = operar('*', de(exacto(a)), de(exacto(b)), 'double', 'linux');
      expect(producto).toMatchObject({ clase: 'numero', valor: de(exacto(a * b)) });
    }
  });

  it('en un papel no hay bits', () => {
    expect(enElPapel('<', racional(-1n), racional(1n))).toBe(true);
    expect(enElPapel('==', racional(1n), racional(1n))).toBe(true);
    expect(enElPapel('*', de('0,5'), de('0,5'))).toEqual(racional(1n, 4n));
  });
});

/** El número que hay de verdad en un `double`, como fracción. */
function exacto(numero: number): string {
  let [arriba, abajo] = [numero, 1n];
  while (!Number.isInteger(arriba)) [arriba, abajo] = [arriba * 2, abajo * 2n];
  return `${String(BigInt(arriba))}/${String(abajo)}`;
}
