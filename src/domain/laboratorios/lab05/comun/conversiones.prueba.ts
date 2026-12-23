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

const array = (a: Tipo, limite: number | null): Tipo => ({ clase: 'array', limite, de: a });
const constante = (a: Tipo): Tipo => calificar(a, ['const']);

/** Cuál de los dos parámetros se queda con lo que se le da: 1, 2 o ninguno. */
const cual = (operando: Operando, uno: Tipo, otro: Tipo): number => {
  const eleccion = elegir([[pasar(operando, uno)], [pasar(operando, otro)]]);
  return eleccion.clase === 'una' ? eleccion.cual + 1 : 0;
};

describe('cuál de dos parámetros cambia menos lo que llega', () => {
  const [p, deConst] = [puntero(INT), puntero(CONST_INT)];
  const deVolatile = puntero(calificar(INT, ['const', 'volatile']));
  it.each([
    ['`int*` antes que `const int* const&`', de(p, 'lvalue'), p, ref(constante(deConst)), 1],
    ['`const int*` y `const int* const&` empatan', de(p, 'lvalue'), deConst, ref(constante(deConst)), 0],
    ['`int* const&` antes que `const int*&&`', de(p, 'xvalue'), ref(constante(p)), ref(deConst, 'rvalue'), 1],
    ['`int*&&` antes que `int* const&`', de(p, 'xvalue'), ref(p, 'rvalue'), ref(constante(p)), 1],
    ['`const int*` antes que `const volatile int*`', de(p, 'lvalue'), deConst, deVolatile, 1],
    [
      '`void*` antes que `const void*`',
      de(p, 'lvalue'),
      puntero(fundamental('void')),
      puntero(constante(fundamental('void'))),
      1,
    ],
    [
      'de un array, el `int*&&` antes que el `int (&)[3]`',
      de(array(INT, 3), 'lvalue'),
      ref(p, 'rvalue'),
      ref(array(INT, 3)),
      1,
    ],
    [
      '`int (&)[3]` antes que `int (&)[]`',
      de(array(INT, 3), 'lvalue'),
      ref(array(INT, 3)),
      ref(array(INT, null)),
      1,
    ],
    ['`int*` y `int (&)[]` empatan', de(array(INT, 3), 'lvalue'), p, ref(array(INT, null)), 0],
  ])('%s', (_, operando, uno, otro, esperado) => {
    expect(cual(operando, uno, otro)).toBe(esperado);
    expect(cual(operando, otro, uno)).toBe(esperado === 0 ? 0 : 3 - esperado);
  });
});

describe('los arrays de punteros', () => {
  const suyo = de(array(puntero(INT), 3), 'lvalue');

  it('un `int*[3]` no pasa por un `const int*[3]`, y con `const` en los dos sitios, sí', () => {
    expect(convertir(suyo, ref(array(puntero(CONST_INT), 3)), nada)).toBeNull();
    expect(convertir(suyo, ref(array(constante(puntero(CONST_INT)), 3)), nada)?.califica).toBe(true);
  });

  it('se puede olvidar cuántos hay, y no inventarlo', () => {
    expect(convertir(suyo, ref(array(puntero(INT), null)), nada)?.califica).toBe(false);
    expect(convertir(suyo, ref(array(puntero(INT), 4)), nada)).toBeNull();
    expect(convertir(de(array(INT, null), 'lvalue'), ref(array(INT, 3)), nada)).toBeNull();
  });

  it('olvidarlo detrás de dos punteros pide un `const` en medio', () => {
    const doble = (limite: number | null, cv: readonly 'const'[] = []): Tipo =>
      puntero(calificar(puntero(array(INT, limite)), cv));
    expect(convertir(de(doble(3), 'prvalue'), doble(null), nada)).toBeNull();
    expect(convertir(de(doble(3), 'prvalue'), doble(null, ['const']), nada)?.califica).toBe(true);
  });
});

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
