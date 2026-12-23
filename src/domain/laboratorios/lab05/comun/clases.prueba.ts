import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import type { Clase, Conocido } from './clases.ts';
import { claseDelTipo } from './clases.ts';
import { entornoDe } from './entorno.ts';
import { entender } from './significado.ts';
import { escribirTipo, fundamental } from './tipos.ts';
import type { Tipo } from './tipos.ts';

function clasesDe(texto: string) {
  const analisis = analizar(texto, 'cpp');
  expect(analisis.errores).toEqual([]);
  return entornoDe(analisis, entender(analisis)).clases;
}

function clase(texto: string, nombre = 'X'): Clase {
  const suya = clasesDe(texto).get(nombre);
  if (suya === undefined) throw new Error(`No hay ninguna clase ${nombre}`);
  return suya;
}

/** «const X&», con el `&` pegado, para que las tablas se lean. */
const enCorto = (tipo: Tipo): string => escribirTipo(tipo).replaceAll(' &', '&');

/** «(const X&)», y detrás `✗` si no se puede usar o `?` si no se sabe. */
function escribir({ tipo, borrada, dudosa, publico }: Conocido): string {
  const recibe = tipo.clase === 'funcion' ? tipo.parametros.map((uno) => enCorto(uno.tipo)).join(', ') : '';
  return `(${recibe})${borrada === null ? '' : ' ✗'}${dudosa ? ' ?' : ''}${publico ? '' : ' privado'}`;
}

const construye = (texto: string): string => clase(texto).constructores.map(escribir).join(' ');
const asigna = (texto: string): string =>
  (clase(texto).miembros.get('operator=') ?? []).map(escribir).join(' ');
const impedimento = (texto: string, cual: string) =>
  [...clase(texto).constructores, ...(clase(texto).miembros.get('operator=') ?? [])]
    .filter(({ borrada }) => borrada !== null)
    .find((una) => escribir(una).startsWith(`(${cual})`))?.borrada;

const TODO = '() (const X&) (X&&)';
const ASIGNA_TODO = '(const X&) (X&&)';

describe('lo que pone el compilador en una clase', () => {
  it.each([
    ['struct X {};', TODO, ASIGNA_TODO],
    ['struct X { int n; int* p; double d[3]; };', TODO, ASIGNA_TODO],
    ['struct X { X(int); };', '(int) (const X&) (X&&)', ASIGNA_TODO],
    ['struct X { ~X(); };', '() (const X&)', '(const X&)'],
    ['struct X { X(const X&); };', '(const X&)', '(const X&)'],
    ['struct X { X(X&); };', '(X&)', '(const X&)'],
    ['struct X { X& operator=(const X&); };', '() (const X&)', '(const X&)'],
    ['struct X { X(X&&); };', '(X&&) (const X&) ✗', '(const X&) ✗'],
    ['struct X { X& operator=(X&&); };', '() (const X&) ✗', '(X&&) (const X&) ✗'],
    ['struct X { X& operator=(int); };', TODO, '(int) (const X&) (X&&)'],
    ['struct X { X(int, int = 0); X(const X&, int = 0); };', '(int, int) (const X&, int)', '(const X&)'],
  ])('%s', (texto, constructores, asignaciones) => {
    expect(construye(texto)).toBe(constructores);
    expect(asigna(texto)).toBe(asignaciones);
  });

  it('una plantilla nunca es la que copia', () => {
    expect(construye('struct X { template<class T> X(T&&); };')).toBe('(T&&) (const X&) (X&&)');
  });

  it('un `= default` se comporta como el que pondría el compilador', () => {
    expect(construye('struct X { X() = default; const int n; };')).toBe('() ✗ (const X&) (X&&)');
    expect(construye('struct X { X(const X&) = default; int&& r; };')).toBe('(const X&) ✗');
    // Uno de movimiento que saldría borrado no cuenta, y entonces se copia.
    expect(asigna('struct X { X& operator=(X&&) = default; const int n; };')).toBe('(const X&) ✗');
  });

  it('un `= default` que pide un `const` que un dato no admite sale borrado', () => {
    const solo = 'struct D { D(D&); D& operator=(D&); };';
    expect(construye(`${solo} struct X { X(const X&) = default; D d; };`)).toBe('(const X&) ✗');
    expect(construye(`${solo} struct X { X(X&) = default; D d; };`)).toBe('(X&)');
    expect(asigna(`${solo} struct X { X& operator=(const X&) = default; D d; };`)).toBe('(const X&) ✗');
    expect(asigna(`${solo} struct X { X& operator=(X&) = default; D d; };`)).toBe('(X&)');
    expect(impedimento(`${solo} struct X { X(const X&) = default; D d; };`, 'const X&')).toEqual({
      mensaje:
        'Un `X` no se puede copiar: se ha pedido que se haga desde un `const`, y uno de sus miembros no se deja.',
      regla: '[dcl.fct.def.default] ¶2.6',
    });
    expect(
      impedimento(`${solo} struct X { X& operator=(const X&) = default; D d; };`, 'const X&')?.mensaje,
    ).toContain('no se puede asignar');
    // Al revés sí vale: pedir menos de lo que pondría el compilador.
    expect(construye('struct X { X(X&) = default; int n; };')).toBe('(X&)');
  });

  it('lo escrito guarda si es público y si está borrado', () => {
    expect(construye('class X { X(); public: X(int); X(const X&) = delete; };')).toBe(
      '() privado (int) (const X&) ✗',
    );
  });
});

describe('los datos que lo estropean', () => {
  it.each([
    [
      'struct X { int& r; };',
      '',
      'Un `X` no se puede construir sin darle nada: su miembro `r` es una referencia y necesita un objeto al que ligarse.',
      '[class.default.ctor] ¶2.3',
    ],
    [
      'struct X { const int n; };',
      '',
      'Un `X` no se puede construir sin darle nada: su miembro `n` es `const` y se quedaría sin valor.',
      '[class.default.ctor] ¶2.4',
    ],
    [
      'struct D { D(int); }; struct X { D d; };',
      '',
      'Un `X` no se puede construir sin darle nada: su miembro `d` no se puede construir sin darle nada.',
      '[class.default.ctor] ¶2.7',
    ],
    [
      'struct X { int&& r; };',
      'const X&',
      'Un `X` no se puede copiar: su miembro `r` es una referencia `&&`, y no se liga a lo que tiene el otro.',
      '[class.copy.ctor] ¶10',
    ],
    [
      'struct D { D(const D&) = delete; }; struct X { D d; };',
      'const X&',
      'Un `X` no se puede copiar: su miembro `d` no lo permite.',
      '[class.copy.ctor] ¶10',
    ],
    [
      'struct X { X(X&&); };',
      'const X&',
      '`X` declara cómo se mueve y no cómo se copia. Entonces el compilador borra la copia.',
      '[class.copy.ctor] ¶6',
    ],
  ])('%s', (texto, cual, mensaje, regla) => {
    expect(impedimento(texto, cual)).toEqual({ mensaje, regla });
  });

  const alAsignar = (texto: string) =>
    (clase(texto).miembros.get('operator=') ?? []).find(({ borrada }) => borrada !== null)?.borrada;

  it.each([
    [
      'struct X { int& r; };',
      'A un `X` no se le puede asignar otro: su miembro `r` es una referencia, y una referencia no cambia de objeto.',
      '[class.copy.assign] ¶7',
    ],
    [
      'struct X { const int n; };',
      'A un `X` no se le puede asignar otro: su miembro `n` es `const`.',
      '[class.copy.assign] ¶7',
    ],
    [
      'struct D {}; struct X { const D d; };',
      'A un `X` no se le puede asignar otro: su miembro `d` es `const`.',
      '[class.copy.assign] ¶7',
    ],
    [
      'struct D { D& operator=(const D&) = delete; }; struct X { D d; };',
      'A un `X` no se le puede asignar otro: su miembro `d` no lo permite.',
      '[class.copy.assign] ¶7',
    ],
    [
      'struct X { X& operator=(X&&); };',
      '`X` declara cómo se mueve y no cómo se asigna una copia. Entonces el compilador borra esa asignación.',
      '[class.copy.assign] ¶2',
    ],
  ])('al asignar: %s', (texto, mensaje, regla) => {
    expect(alAsignar(texto)).toEqual({ mensaje, regla });
  });

  it('un dato con valor escrito no estorba al construir sin nada', () => {
    expect(construye('struct X { const int n = 3; };')).toBe(TODO);
    expect(construye('struct D { D(int); }; struct X { D d = 5; };')).toBe(TODO);
  });

  it('un array se copia elemento a elemento, así que manda la clase de sus elementos', () => {
    expect(construye('struct D { D(const D&) = delete; D(); }; struct X { D d[2][3]; };')).toBe(
      '() (const X&) ✗',
    );
  });

  it('mover un dato que solo se copia lo copia, y mover uno que no se deja quita el de movimiento', () => {
    expect(construye('struct D { D(); D(const D&); }; struct X { D d; };')).toBe(TODO);
    expect(construye('struct D { D(); D(D&&); }; struct X { D d; };')).toBe('() (const X&) ✗ (X&&)');
  });

  it('un dato que solo se copia desde algo que no es `const` cambia el parámetro', () => {
    expect(construye('struct D { D(); D(D&); }; struct X { D d; };')).toBe('() (X&)');
    expect(asigna('struct D { D& operator=(D&); }; struct X { D d; };')).toBe('(X&)');
    expect(construye('struct D { D(); D(D&); D(const D&); }; struct X { D d; };')).toBe(TODO);
  });

  it('un constructor privado del dato no se puede usar desde fuera', () => {
    expect(construye('class D { D(const D&); public: D(); }; struct X { D d; };')).toBe('() (const X&) ✗');
  });

  it('un dato `mutable` se copia como si el objeto no fuera `const`', () => {
    const conLosDos = 'struct D { D(); D(const D&) = delete; D(D&); };';
    expect(construye(`${conLosDos} struct X { D d; };`)).toBe('() (const X&) ✗');
    expect(construye(`${conLosDos} struct X { mutable D d; };`)).toBe('() (const X&)');
  });
});

describe('poder morir', () => {
  it.each([
    ['struct X {};', null],
    ['struct X { ~X(); };', null],
    [
      'struct X { ~X() = delete; };',
      {
        mensaje: 'Un `X` no se puede destruir: su destructor está borrado con `= delete`.',
        regla: '[class.dtor] ¶14',
      },
    ],
    [
      'class X { ~X(); };',
      {
        mensaje: 'Un `X` no se puede destruir desde fuera de su clase: su destructor no es público.',
        regla: '[class.dtor] ¶14',
      },
    ],
    [
      'struct D { ~D() = delete; }; struct X { D d[2]; };',
      {
        mensaje: 'Un `X` no se puede destruir: su miembro `d` no lo permite.',
        regla: '[class.dtor] ¶7',
      },
    ],
  ])('%s', (texto, impide) => {
    expect(clase(texto).alMorir).toEqual(impide);
  });

  it('lo que no puede morir tampoco se puede poner dentro de otro', () => {
    const texto = 'class D { ~D(); public: D(); }; struct X { D d; };';
    expect(construye(texto)).toBe('() ✗ (const X&) ✗');
    expect(asigna(texto)).toBe('(const X&) (X&&)');
    expect(impedimento(texto, '')).toEqual({
      mensaje: 'El compilador no puede escribir ese constructor de `X`: su miembro `d` no se puede destruir.',
      regla: '[class.default.ctor] ¶2.8',
    });
    expect(impedimento(texto, 'const X&')?.regla).toBe('[class.copy.ctor] ¶10');
  });
});

describe('lo que no se sabe', () => {
  it.each([
    ['struct X : A {};', '() ? (const X&) ? (X&&) ?'],
    ['struct X { std::string s; };', '() ? (const X&) ? (X&&) ?'],
    ['template<class T> struct X { T t; };', '() ? (const X&) ? (X&&) ?'],
    ['struct D {}; union X { D d; };', '() ? (const X&) ? (X&&) ?'],
    ['struct X { union { const int a; int b; }; };', '() ? (const X&) (X&&)'],
    ['struct D {}; struct X { const D d; };', '() ? (const X&) (X&&)'],
    ['struct D : A {}; struct X { D d; };', '() ? (const X&) ? (X&&) ?'],
  ])('%s', (texto, constructores) => {
    expect(construye(texto)).toBe(constructores);
  });

  it('un error seguro pesa más que una duda', () => {
    expect(construye('struct X { std::string s; int& r; };')).toBe('() ✗ (const X&) ? (X&&) ?');
  });

  it('una clase dentro de sí misma no deja dando vueltas al taller', () => {
    expect(construye('struct X { X x; };')).toBe('() ? (const X&) ? (X&&) ?');
  });
});

describe('cómo es la clase', () => {
  it.each([
    ['struct X { int a; int b; };', true],
    ['class X { int a; };', false],
    ['class X { public: int a; };', true],
    ['struct X { X(int); int a; };', false],
    ['struct X { virtual int v(); int a; };', false],
    ['struct X { private: static int s; public: int a; };', true],
  ])('%s: ¿se rellena entre llaves?', (texto, esAgregado) => {
    expect(clase(texto).esAgregado).toBe(esAgregado);
  });

  it('cuenta si alguien ha escrito cómo se copia, cómo se mueve o cómo muere', () => {
    const propia = (dentro: string) => clase(`struct X { ${dentro} };`).conCopiaPropia;
    expect(['', 'X(int);', 'X& operator=(const X&);'].map(propia)).toEqual([false, false, false]);
    expect(['X(const X&);', 'X(X&&);', '~X();'].map(propia)).toEqual([true, true, true]);
  });

  it('se encuentra por su tipo, y lo demás no tiene clase', () => {
    const clases = clasesDe('struct X {};');
    const suya = clases.get('X');
    expect(suya && claseDelTipo(clases, suya.tipo)).toBe(suya);
    expect(claseDelTipo(clases, fundamental('int'))).toBeUndefined();
  });
});
