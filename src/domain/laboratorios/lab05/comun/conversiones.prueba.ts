import { describe, expect, it } from 'vitest';
import { convertir, elegir, ligar, promocionarBits, tipoComun } from './conversiones.ts';
import type { Categoria, Conversion, Operando } from './conversiones.ts';
import { calificar, escribirTipo, fundamental } from './tipos.ts';
import type { Tipo } from './tipos.ts';

const INT = fundamental('int');
const CONST_INT = calificar(INT, ['const']);
const LONG = fundamental('long');
const ref = (a: Tipo, valor: 'lvalue' | 'rvalue' = 'lvalue'): Tipo => ({ clase: 'referencia', valor, a });
const puntero = (a: Tipo): Tipo => ({ clase: 'puntero', a, cv: [] });
const de = (tipo: Tipo, categoria: Categoria, bits: number | null = null): Operando => ({
  tipo,
  categoria,
  nulo: false,
  bits,
});
const nada = () => [];
const pasar = (operando: Operando, hacia: Tipo): Conversion => {
  const suya = convertir(operando, hacia, nada);
  if (suya === null) throw new Error(`No se puede pasar a ${escribirTipo(hacia)}`);
  return suya;
};

describe('los campos de bits', () => {
  it.each([
    ['unsigned int', 3, 'int'],
    ['unsigned int', 31, 'int'],
    ['unsigned int', 32, 'unsigned int'],
    ['int', 32, 'int'],
    ['long', 3, 'int'],
    ['long', 32, 'int'],
    ['long', 33, 'long'],
    ['unsigned long', 32, 'unsigned int'],
    ['unsigned long', 40, 'unsigned long'],
    ['bool', 1, 'int'],
    ['char', 8, 'int'],
  ])('un `%s` de %i bits entra en las cuentas como `%s`', (nombre, bits, esperado) => {
    expect(escribirTipo(promocionarBits(fundamental(nombre), bits))).toBe(esperado);
  });

  it('sin bits, cada tipo promociona como siempre', () => {
    expect(escribirTipo(promocionarBits(fundamental('unsigned int'), null))).toBe('unsigned int');
    expect(escribirTipo(promocionarBits(fundamental('short'), undefined))).toBe('int');
    expect(escribirTipo(promocionarBits(fundamental('float'), 3))).toBe('float');
  });

  it.each([
    ['int&', ref(INT), null],
    ['const int&', ref(CONST_INT), true],
    ['const volatile int&', ref(calificar(INT, ['const', 'volatile'])), null],
    ['int', INT, undefined],
  ])('ligar uno a `%s`', (_, hacia, aUnTemporal) => {
    const suya = ligar(de(INT, 'lvalue', 3), hacia, nada);
    if (aUnTemporal === null) expect(suya).toBeNull();
    else expect(suya?.enlace?.aUnTemporal).toBe(aUnTemporal);
  });

  it('uno que ya es un xvalue se liga a `int&&` copiándolo', () => {
    expect(ligar(de(INT, 'xvalue', 3), ref(INT, 'rvalue'), nada)?.enlace?.aUnTemporal).toBe(true);
    expect(ligar(de(INT, 'xvalue'), ref(INT, 'rvalue'), nada)?.enlace?.aUnTemporal).toBe(false);
  });

  it('al elegir entre versiones no se mira si lo es', () => {
    expect(convertir(de(INT, 'lvalue', 3), ref(INT), nada)?.enlace?.aUnTemporal).toBe(false);
  });

  it('cuenta como promoción llegar al tipo con el que entra en las cuentas', () => {
    const suyo = de(fundamental('unsigned int'), 'lvalue', 3);
    expect(pasar(suyo, INT).rango).toBe('promocion');
    expect(pasar(suyo, LONG).rango).toBe('conversion');
    expect(pasar(de(fundamental('unsigned int'), 'lvalue'), INT).rango).toBe('conversion');
  });
});

describe('elegir', () => {
  const exacta = pasar(de(INT, 'lvalue'), INT);
  const conversion = pasar(de(INT, 'lvalue'), LONG);

  it('gana la que no es peor en nada y es mejor en algo', () => {
    expect(elegir([])).toEqual({ clase: 'ninguna' });
    expect(elegir([[conversion]])).toEqual({ clase: 'una', cual: 0 });
    expect(elegir([[conversion], [exacta]])).toEqual({ clase: 'una', cual: 1 });
    expect(
      elegir([
        [exacta, conversion],
        [conversion, exacta],
        [conversion, conversion],
      ]),
    ).toEqual({ clase: 'ambigua', entre: [0, 1] });
  });

  it('a igualdad, gana la que se ha tenido que retocar menos', () => {
    expect(elegir([[exacta], [exacta]])).toEqual({ clase: 'ambigua', entre: [0, 1] });
    expect(elegir([[exacta], [exacta]], [1, 0])).toEqual({ clase: 'una', cual: 1 });
    expect(elegir([[exacta], [exacta]], [0, 2])).toEqual({ clase: 'una', cual: 0 });
    expect(elegir([[exacta], [conversion]], [2, 0])).toEqual({ clase: 'una', cual: 0 });
    expect(elegir([[exacta], [exacta]], [1, 1])).toEqual({ clase: 'ambigua', entre: [0, 1] });
  });

  it('para un xvalue es mejor `int&&` que `const int&`, y para un lvalue es mejor `int&`', () => {
    const versiones = [ref(INT), ref(CONST_INT), ref(INT, 'rvalue')];
    const elegida = (operando: Operando) => {
      const validas = versiones.filter((version) => convertir(operando, version, nada) !== null);
      const eleccion = elegir(validas.map((version) => [pasar(operando, version)]));
      return eleccion.clase === 'una' ? escribirTipo(validas[eleccion.cual] ?? INT) : eleccion.clase;
    };
    expect(elegida(de(INT, 'lvalue'))).toBe('int &');
    expect(elegida(de(INT, 'xvalue'))).toBe('int &&');
    expect(elegida(de(INT, 'prvalue'))).toBe('int &&');
    expect(elegida(de(CONST_INT, 'xvalue'))).toBe('const int &');
  });
});

describe('las conversiones que ya había', () => {
  it('de un puntero a otro solo se añade `const`', () => {
    const dePuntero = de(puntero(INT), 'prvalue');
    expect(pasar(dePuntero, puntero(CONST_INT))).toMatchObject({ rango: 'exacta', califica: true });
    expect(convertir(de(puntero(CONST_INT), 'prvalue'), puntero(INT), nada)).toBeNull();
    // Por aquí se colaría la dirección de un `const int` en un `int*`.
    expect(convertir(de(puntero(puntero(INT)), 'prvalue'), puntero(puntero(CONST_INT)), nada)).toBeNull();
    expect(pasar(dePuntero, fundamental('bool')).dePunteroABool).toBe(true);
  });

  it.each([
    ['int', 'unsigned int', 'unsigned int'],
    ['long', 'unsigned int', 'long'],
    ['long long', 'unsigned long', 'unsigned long long'],
    ['short', 'char', 'int'],
    ['float', 'long', 'float'],
    ['float', 'double', 'double'],
  ])('entre `%s` y `%s` se calcula con `%s`', (uno, otro, comun) => {
    expect(escribirTipo(tipoComun(fundamental(uno), fundamental(otro)))).toBe(comun);
    expect(escribirTipo(tipoComun(fundamental(otro), fundamental(uno)))).toBe(comun);
  });
});
