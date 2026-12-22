import { describe, expect, it } from 'vitest';
import {
  BOOL,
  ENT,
  ERRONEO,
  NADA,
  NATIVAS,
  NUM,
  PARTICULA,
  SOBRECARGADAS,
  TEXTO,
  TIPO_DE_NATIVA,
  VERSIONES,
  comoNativa,
  comoSobrecargada,
  encaja,
  esComparable,
  esNumerico,
  esPrimitivo,
  escribirTipoDeL,
  estructura,
  guardaFunciones,
  type TipoDeFuncion,
  type TipoDeL,
} from './tipos.ts';

const fn = (parametros: readonly TipoDeL[], retorno: TipoDeL): TipoDeFuncion => ({
  clase: 'funcion',
  parametros,
  retorno,
});

describe('dos tipos encajan', () => {
  const distintos = [
    ENT,
    NUM,
    BOOL,
    TEXTO,
    NADA,
    PARTICULA,
    estructura(1, 'Particula', []),
    fn([], NADA),
    fn([ENT], NADA),
    fn([NUM], NADA),
    fn([ENT], ENT),
    fn([ENT, ENT], NADA),
  ];

  it('solo si son el mismo', () => {
    for (const [i, uno] of distintos.entries()) {
      for (const [j, otro] of distintos.entries()) expect(encaja(uno, otro)).toBe(i === j);
    }
    expect(encaja(fn([PARTICULA], fn([], ENT)), fn([PARTICULA], fn([], ENT)))).toBe(true);
  });

  it('o si uno de los dos ya tiene un error, aunque sea por dentro', () => {
    for (const tipo of distintos) {
      expect([encaja(ERRONEO, tipo), encaja(tipo, ERRONEO)]).toEqual([true, true]);
    }
    expect(encaja(fn([ERRONEO], ENT), fn([NUM], ENT))).toBe(true);
    expect(encaja(fn([ERRONEO], ENT), fn([NUM], NUM))).toBe(false);
  });
});

describe('las familias de tipos', () => {
  it('se distinguen', () => {
    const todos = [ENT, NUM, BOOL, TEXTO, NADA, PARTICULA, fn([], NADA), ERRONEO];
    expect(todos.map(esNumerico)).toEqual([true, true, false, false, false, false, false, false]);
    expect(todos.map(esComparable)).toEqual([true, true, true, true, false, false, false, false]);
    expect(todos.map(guardaFunciones)).toEqual([false, false, false, false, false, false, true, false]);
    expect(guardaFunciones(estructura(1, 'A', [{ nombre: 'a', tipo: fn([], NADA) }]))).toBe(true);
    expect(esPrimitivo(ENT)).toBe(false);
  });
});

describe('escribir un tipo', () => {
  it.each([
    [ENT, 'Ent'],
    [NADA, 'Nada'],
    [PARTICULA, 'Particula'],
    [fn([], NADA), 'fn()'],
    [fn([ENT, NUM], BOOL), 'fn(Ent, Num) -> Bool'],
    [fn([fn([TEXTO], NADA)], fn([], ENT)), 'fn(fn(Texto)) -> fn() -> Ent'],
    [ERRONEO, '?'],
  ])('%o es `%s`', (tipo, escrito) => {
    expect(escribirTipoDeL(tipo)).toBe(escrito);
  });
});

describe('lo que ya viene con L', () => {
  it('es lo de la especificación', () => {
    expect(NATIVAS.map((nativa) => `${nativa}: ${escribirTipoDeL(TIPO_DE_NATIVA[nativa])}`)).toEqual([
      'escribe: fn(Texto)',
      'raiz: fn(Num) -> Num',
      'suelo: fn(Num) -> Num',
      'num: fn(Ent) -> Num',
      'ent: fn(Num) -> Ent',
    ]);
    const versiones = SOBRECARGADAS.flatMap((nombre) =>
      VERSIONES[nombre].versiones.map(({ nombre: version, parametro, retorno }) => {
        const parametros = Array.from({ length: VERSIONES[nombre].argumentos }, () => parametro);
        return `${version}: ${escribirTipoDeL(fn(parametros, retorno))}`;
      }),
    );
    expect(versiones).toEqual([
      'texto_e: fn(Ent) -> Texto',
      'texto_n: fn(Num) -> Texto',
      'texto_b: fn(Bool) -> Texto',
      'texto_t: fn(Texto) -> Texto',
      'abs_e: fn(Ent) -> Ent',
      'abs_n: fn(Num) -> Num',
      'min_e: fn(Ent, Ent) -> Ent',
      'min_n: fn(Num, Num) -> Num',
      'max_e: fn(Ent, Ent) -> Ent',
      'max_n: fn(Num, Num) -> Num',
    ]);
    expect(PARTICULA.campos.map(({ nombre, tipo }) => `${nombre}: ${escribirTipoDeL(tipo)}`)).toEqual([
      ...['id: Ent', 'x: Num', 'y: Num', 'vx: Num', 'vy: Num', 'edad: Ent'],
    ]);
  });

  it('se encuentra por su nombre', () => {
    expect([comoNativa('raiz'), comoNativa('texto'), comoNativa('x')]).toEqual(['raiz', null, null]);
    expect([comoSobrecargada('texto'), comoSobrecargada('raiz')]).toEqual(['texto', null]);
  });
});
