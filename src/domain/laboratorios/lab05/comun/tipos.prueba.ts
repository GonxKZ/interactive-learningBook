import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { entender } from './significado.ts';
import {
  ajustarParametro,
  bytesDe,
  calificar,
  cvDe,
  escribirTipo,
  fundamental,
  mismoTipo,
  sinCv,
  unirCv,
} from './tipos.ts';
import type { Tipo } from './tipos.ts';

function tipoDe(texto: string, lenguaje: 'c' | 'cpp' = 'cpp'): Tipo {
  const { tipo } = entender(analizar(texto, lenguaje)).declarados.at(-1)?.lectura ?? { tipo: null };
  if (tipo === null) throw new Error(`«${texto}» no tiene tipo`);
  return tipo;
}

describe('escribir un tipo', () => {
  it('pone los paréntesis solo donde un puntero o una referencia llega antes que un sufijo', () => {
    const nombres = [
      'extern int *x;',
      'extern int (*x)[3];',
      'extern int *x[3];',
      'extern int (&x)[3];',
      'extern int (*x)(int);',
      'struct S; extern int (S::*const x)(char) const &;',
      'struct S; extern int S::*x;',
      'extern char *const (*(*const x)[5])(int);',
      'extern int *const x(int);',
    ];
    expect(nombres.map((texto) => escribirTipo(tipoDe(texto), 'x'))).toEqual([
      'int *x',
      'int (*x)[3]',
      'int *x[3]',
      'int (&x)[3]',
      'int (*x)(int)',
      'int (S::*const x)(char) const &',
      'int S::*x',
      'char *const (*(*const x)[5])(int)',
      'int *const x(int)',
    ]);
  });

  it('sin nombre da el tipo como lo cita Clang', () => {
    expect(escribirTipo(tipoDe('int *const x(int);'))).toBe('int *const (int)');
    expect(escribirTipo(tipoDe('extern int *const x[3];'))).toBe('int *const[3]');
    expect(escribirTipo(tipoDe('extern int x[];'))).toBe('int[]');
    expect(escribirTipo(tipoDe('void f();', 'c'), '', { lenguaje: 'c' })).toBe('void (void)');
    expect(escribirTipo(tipoDe('int *_Atomic p;', 'c'), 'p', { lenguaje: 'c' })).toBe('_Atomic(int *) p');
    expect(escribirTipo(tipoDe('const _Atomic int n;', 'c'), 'n', { lenguaje: 'c' })).toBe(
      'const _Atomic(int) n',
    );
  });

  it('distingue lo que se escribió de lo que forma parte del tipo', () => {
    const tipo = tipoDe('auto f(const int a, int b[2], ...) noexcept(true) -> int;');
    expect(escribirTipo(tipo, '', { lenguaje: 'cpp', comoSeEscribio: true })).toBe(
      'auto (const int, int *, ...) noexcept(true) -> int',
    );
    expect(escribirTipo(tipo)).toBe('int (int, int *, ...) noexcept');
    expect(escribirTipo(tipoDe('void f() noexcept(false);'))).toBe('void ()');
    expect(escribirTipo(tipoDe('template <int N> void f() noexcept(N > 2);'))).toBe(
      'void () noexcept(N > 2)',
    );
  });

  it('dos escrituras del mismo tipo son el mismo tipo', () => {
    expect(mismoTipo(tipoDe('int f(const int);'), tipoDe('auto f(int) -> int;'))).toBe(true);
    expect(mismoTipo(tipoDe('int f(const int*);'), tipoDe('int f(int*);'))).toBe(false);
  });
});

describe('los calificadores', () => {
  it('se ordenan, no se repiten y los de un array son de sus elementos', () => {
    expect(unirCv(['volatile'], ['const', 'volatile'])).toEqual(['const', 'volatile']);
    const array = tipoDe('extern int x[3];');
    expect(escribirTipo(calificar(array, ['const']))).toBe('const int[3]');
    expect(cvDe(calificar(array, ['const']))).toEqual(['const']);
    expect(escribirTipo(sinCv(calificar(array, ['const'])))).toBe('int[3]');
  });

  it('sobre una referencia o una función no hacen nada', () => {
    for (const texto of ['extern int &x;', 'int x();']) {
      const tipo = tipoDe(texto);
      expect(calificar(tipo, ['const'])).toBe(tipo);
      expect(sinCv(tipo)).toBe(tipo);
      expect(cvDe(tipo)).toEqual([]);
    }
  });

  it('el const de encima de un parámetro se aparta del tipo', () => {
    expect(ajustarParametro(fundamental('int', ['const']))).toEqual({
      tipo: fundamental('int'),
      cvPropio: ['const'],
      paquete: false,
    });
  });
});

describe('sizeof en x86-64', () => {
  it('da los bytes del ABI, y null cuando no se sabe o no existe', () => {
    const de = (texto: string) => bytesDe(tipoDe(texto));
    expect(de('extern int *x[3];')).toBe(24);
    expect(de('extern int (*x)[3];')).toBe(8);
    expect(de('extern int* x[2][3];')).toBe(48);
    expect(de('extern int (&x)[3];')).toBe(12);
    expect(de('struct S; int S::*x;')).toBe(8);
    expect(de('struct S; int (S::*x)();')).toBe(16);
    expect(de('extern long double x;')).toBe(16);
    expect(de('extern int x[];')).toBeNull();
    expect(de('int x();')).toBeNull();
    expect(de('extern void *x;')).toBe(8);
    expect(de('struct S; extern S x[2];')).toBeNull();
    expect(bytesDe(fundamental('void'))).toBeNull();
  });
});
