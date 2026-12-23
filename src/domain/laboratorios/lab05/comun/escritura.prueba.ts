import { describe, expect, it } from 'vitest';
import { pideParentesis, prohibicionDe, textoDeTrozos, tipoDeCapas, trozosDe } from './escritura.ts';
import type { CapaElegida } from './escritura.ts';
import { fundamental } from './tipos.ts';

const PUNTERO: CapaElegida = { clase: 'puntero', cv: [] };
const CONSTANTE: CapaElegida = { clase: 'puntero', cv: ['const'] };
const LVALUE: CapaElegida = { clase: 'referencia', valor: 'lvalue' };
const RVALUE: CapaElegida = { clase: 'referencia', valor: 'rvalue' };
const MIEMBRO: CapaElegida = { clase: 'miembro', de: 'S' };
const ARRAY: CapaElegida = { clase: 'array', limite: 3 };
const FUNCION: CapaElegida = { clase: 'funcion', parametros: ['int', 'char'] };

const escribir = (...capas: CapaElegida[]): string => textoDeTrozos(trozosDe('x', capas, 'int'));

describe('de las capas al código', () => {
  it.each([
    [[], 'int x;'],
    [[PUNTERO], 'int *x;'],
    [[CONSTANTE], 'int *const x;'],
    [[LVALUE], 'int &x;'],
    [[RVALUE], 'int &&x;'],
    [[MIEMBRO], 'int S::*x;'],
    [[ARRAY, PUNTERO], 'int *x[3];'],
    [[PUNTERO, ARRAY], 'int (*x)[3];'],
    [[PUNTERO, FUNCION], 'int (*x)(int, char);'],
    [[MIEMBRO, FUNCION], 'int (S::*x)(int, char);'],
    [[LVALUE, ARRAY, ARRAY], 'int (&x)[3][3];'],
    [[FUNCION, PUNTERO, FUNCION], 'int (*x(int, char))(int, char);'],
    [[CONSTANTE, PUNTERO], 'int **const x;'],
  ])('%j es %s', (capas, texto) => {
    expect(escribir(...capas)).toBe(texto);
  });

  it('sin tipo base, deja su sitio con puntos suspensivos', () => {
    expect(textoDeTrozos(trozosDe('x', [ARRAY], null))).toBe('… x[3];');
  });

  it('cada trozo dice quién lo puso', () => {
    expect(trozosDe('x', [PUNTERO, ARRAY], 'int')).toEqual([
      { texto: 'int ', de: 'base', capa: null },
      { texto: '(', de: 'parentesis', capa: 1 },
      { texto: '*', de: 'capa', capa: 0 },
      { texto: 'x', de: 'nombre', capa: null },
      { texto: ')', de: 'parentesis', capa: 1 },
      { texto: '[3]', de: 'capa', capa: 1 },
      { texto: ';', de: 'final', capa: null },
    ]);
  });

  it('solo hacen falta paréntesis al pasar de un prefijo a un sufijo', () => {
    expect(pideParentesis(undefined, ARRAY)).toBe(false);
    expect(pideParentesis(PUNTERO, ARRAY)).toBe(true);
    expect(pideParentesis(MIEMBRO, FUNCION)).toBe(true);
    expect(pideParentesis(ARRAY, ARRAY)).toBe(false);
    expect(pideParentesis(FUNCION, PUNTERO)).toBe(false);
    expect(pideParentesis(PUNTERO, PUNTERO)).toBe(false);
  });
});

describe('lo que no se puede escribir', () => {
  it.each([
    [[ARRAY, LVALUE]],
    [[ARRAY, FUNCION]],
    [[FUNCION, ARRAY]],
    [[FUNCION, FUNCION]],
    [[PUNTERO, LVALUE]],
    [[LVALUE, RVALUE]],
    [[RVALUE, LVALUE, PUNTERO]],
    [[MIEMBRO, RVALUE]],
  ])('%j', (capas) => {
    const prohibida = prohibicionDe(capas);
    expect(prohibida).toMatchSnapshot();
    expect(prohibida).not.toBeNull();
    if (!capas.some(({ clase }, i) => clase === 'referencia' && capas[i - 1]?.clase === 'referencia')) {
      expect(tipoDeCapas(capas, fundamental('int'))).toBeNull();
    }
  });

  it('un array de `void` depende de la base', () => {
    expect(prohibicionDe([ARRAY])).toBeNull();
    expect(prohibicionDe([ARRAY], fundamental('void'))?.regla).toBe('[dcl.array] ¶4');
    expect(prohibicionDe([ARRAY, PUNTERO], fundamental('void'))).toBeNull();
  });
});
