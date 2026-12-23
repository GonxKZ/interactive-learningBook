import { describe, expect, it } from 'vitest';
import { arrancar, avanzar, loQueLee, nombreDe, terminada, valorDe } from './maquina.ts';
import type { Hecho, Maquina } from './maquina.ts';
import { leerPrograma } from './sintaxis.ts';

/** Ejecuta un programa hasta que acaba y devuelve lo que ha pasado. */
function correr(fuente: string, limite = 2_000): { maquina: Maquina; hechos: readonly Hecho[] } {
  const programa = leerPrograma(fuente);
  let maquina = arrancar(programa);
  const hechos: Hecho[] = [];
  for (let paso = 0; !terminada(maquina) && paso < limite; paso += 1) {
    const avance = avanzar(programa, maquina);
    maquina = avance.maquina;
    hechos.push(...avance.hechos);
  }
  return { maquina, hechos };
}

const dentroDeMain = (cuerpo: string): string => `int main(void) {\n${cuerpo}\n}\n`;
const escribe = (cuerpo: string): string => correr(dentroDeMain(cuerpo)).maquina.escrito;

// Las salidas esperadas son las que dan GCC 15.2 y Clang 21 con `-std=c23 -Wall -Wextra`.
describe('las cuentas', () => {
  it.each([
    ['17 / 4', '4'],
    ['17 % 4', '1'],
    ['-17 / 4', '-4'],
    ['-17 % 4', '-1'],
    ['2 + 3 * 4', '14'],
    ['(2 + 3) * 4', '20'],
    ['10 - 3 - 2', '5'],
    ['3 < 4', '1'],
    ['4 <= 3', '0'],
    ['4 > 3', '1'],
    ['3 >= 4', '0'],
    ['3 == 3', '1'],
    ['3 != 3', '0'],
    ['1 + 1 == 2', '1'],
    ['0 || 2', '1'],
    ['3 && 0', '0'],
    ['3 && 2', '1'],
    ['0 || 0', '0'],
    ['1 || 0 && 0', '1'],
    ['0 ? 5 : 6', '6'],
    ['1 ? 5 : 6', '5'],
    ["'o'", '111'],
  ])('%s da %s', (cuenta, resultado) => {
    expect(escribe(`printf("%d\\n", ${cuenta}); return 0;`)).toBe(`${resultado}\n`);
  });

  it('convierte en double antes de dividir si se le pide, y al volver a int tira los decimales', () => {
    expect(
      escribe('int suma = 17; double m = (double)suma / 4; printf("%f %d\\n", m, (int)m); return 0;'),
    ).toBe('4.250000 4\n');
    expect(escribe('printf("%f\\n", (double)(17 / 4)); return 0;')).toBe('4.000000\n');
    expect(escribe('double m = (double)-19 / 4; printf("%d\\n", (int)m); return 0;')).toBe('-4\n');
  });

  it('un unsigned que se pasa del máximo vuelve a empezar, y arrastra a los int con los que se mezcla', () => {
    expect(escribe('unsigned a = 4294967295u; a += 1; printf("%u\\n", a); return 0;')).toBe('0\n');
    expect(escribe('unsigned a = 3000000000u; printf("%u\\n", a * 31u); return 0;')).toBe('2805686784\n');
    expect(escribe('printf("%u\\n", 1u - 2u); return 0;')).toBe('4294967295\n');
    expect(escribe('printf("%d\\n", -1 < 1u); return 0;')).toBe('0\n');
  });

  it('un int que se pasa del máximo detiene la máquina, porque la norma no dice qué ocurre', () => {
    const { maquina } = correr(dentroDeMain('int a = 2147483647;\na = a + 1;\nreturn 0;'));
    expect(maquina.problema).toEqual({ linea: 3, motivo: 'el resultado no cabe en un `int`' });
    expect(maquina.codigo).toBeNull();
  });

  it('dividir entre cero detiene la máquina', () => {
    const { maquina } = correr(dentroDeMain('int a = 0;\nreturn 1 / a;'));
    expect(maquina.problema).toEqual({ linea: 3, motivo: 'divide entre cero' });
  });
});

describe('printf', () => {
  it('escribe cada dato como manda su formato', () => {
    expect(
      escribe('printf("%d %u %x %c %f %%\\n", -17, 17u, 245087u, \'o\', (double)17 / 4); return 0;'),
    ).toBe('-17 17 3bd5f o 4.250000 %\n');
  });

  it('un texto se escribe hasta su cero', () => {
    expect(
      escribe("char t[4]; t[0] = 'h'; t[1] = 'e'; t[2] = '\\0'; printf(\"[%s]\\n\", t); return 0;"),
    ).toBe('[he]\n');
  });

  it('un texto sin cero detiene la máquina al llegar al final del array', () => {
    const { maquina } = correr(
      dentroDeMain("char t[2]; t[0] = 'h'; t[1] = 'e';\nprintf(\"%s\\n\", t);\nreturn 0;"),
    );
    expect(maquina.problema).toEqual({ linea: 3, motivo: 'lee `t[2]`, que no existe' });
  });

  it('una dirección se escribe sin inventar el número', () => {
    expect(escribe('int a = 1; printf("%p\\n", (void *)&a); return 0;')).toBe('‹dirección›\n');
  });
});

describe('las variables', () => {
  it('no deja leer una variable a la que nadie ha dado valor', () => {
    const { maquina } = correr(dentroDeMain('int a;\nint b = a;\nreturn b;'));
    expect(maquina.problema).toEqual({ linea: 3, motivo: 'lee `a`, que todavía no tiene valor' });
  });

  it('la de un for desaparece al acabar el bucle', () => {
    const { maquina } = correr(dentroDeMain('int s = 0; for (int i = 0; i < 3; i++) { s += i; } return s;'));
    expect(maquina.codigo).toBe(3);
  });

  it('la declarada dentro de un bloque nace en cada vuelta', () => {
    const { hechos } = correr(
      dentroDeMain('for (int i = 0; i < 2; i++) { int j = i; printf("%d", j); } return 0;'),
    );
    expect(hechos.filter((hecho) => hecho.clase === 'crea' && hecho.nombre === 'j')).toHaveLength(2);
  });

  it('un puntero cambia lo que hay al otro lado', () => {
    expect(escribe('int a = 1; int *p = &a; *p = 7; printf("%d\\n", a); return 0;')).toBe('7\n');
  });

  it('seguir un puntero nulo detiene la máquina', () => {
    const { maquina } = correr(dentroDeMain('int *p = nullptr;\n*p = 1;\nreturn 0;'));
    expect(maquina.problema).toEqual({ linea: 3, motivo: 'sigue un puntero nulo' });
  });

  it('un array se cuenta con sizeof, y leer fuera de él detiene la máquina', () => {
    expect(
      correr(dentroDeMain('int a[] = {4, 5, 6}; int n = sizeof a / sizeof a[0]; return n;')).maquina.codigo,
    ).toBe(3);
    expect(correr(dentroDeMain('int a[] = {4, 5};\nreturn a[2];')).maquina.problema).toEqual({
      linea: 3,
      motivo: 'lee `a[2]`, que no existe',
    });
    expect(correr(dentroDeMain('int a[] = {4, 5};\na[2] = 1;\nreturn 0;')).maquina.problema).toEqual({
      linea: 3,
      motivo: 'escribe en `a[2]`, que no existe',
    });
  });

  it('un const no admite otro valor', () => {
    expect(() => leerPrograma(dentroDeMain('const int a = 1;\na = 2;\nreturn 0;'))).toThrow(
      'línea 3: `a` es `const` y no admite otro valor',
    );
  });
});

describe('el orden', () => {
  it('en `||` y `&&` no calcula el lado derecho si ya sabe la respuesta', () => {
    const fuera = 'int a[] = {1, 2};\n';
    expect(correr(dentroDeMain(`${fuera}int n = 2; return n < 2 && a[n];`)).maquina.codigo).toBe(0);
    expect(correr(dentroDeMain(`${fuera}int n = 2; return n == 2 || a[n];`)).maquina.codigo).toBe(1);
    expect(correr(dentroDeMain(`${fuera}int n = 2; return a[n] && n < 2;`)).maquina.problema).not.toBeNull();
  });

  it('un while mira la condición una vez más de las que ejecuta su bloque', () => {
    const { hechos } = correr(dentroDeMain('int i = 0; while (i < 3) { i++; } return i;'));
    const miradas = hechos.filter((hecho) => hecho.clase === 'mira');
    expect(miradas.map((hecho) => hecho.cierto)).toEqual([true, true, true, false]);
  });

  it('un if sin cumplirse se va por el else', () => {
    expect(correr(dentroDeMain('int a = 0; if (a) { return 1; } else { return 2; }')).maquina.codigo).toBe(2);
    expect(correr(dentroDeMain('if (0) { return 1; } return 3;')).maquina.codigo).toBe(3);
  });

  it('main sin return termina con 0', () => {
    expect(correr(dentroDeMain('int a = 5; a += 1;')).maquina.codigo).toBe(0);
  });
});

const DOS_MANERAS = `struct particula {
  int x;
  int v;
};

void copia(struct particula *p, int x) {
  x = 9;
  p->x = p->x + p->v;
}

int doble(int n) {
  return 2 * n;
}

int main(void) {
  struct particula caja[] = {{0, 1}, {3, -1}};
  int x = 5;
  copia(&caja[1], x);
  x += doble(caja[1].x);
  return x;
}
`;

describe('las funciones', () => {
  it('reciben copias, y con una dirección cambian lo de quien llama', () => {
    expect(correr(DOS_MANERAS).maquina.codigo).toBe(9);
  });

  it('mientras una trabaja, la que llamó espera en su línea', () => {
    const programa = leerPrograma(DOS_MANERAS);
    let maquina = arrancar(programa);
    while (maquina.llamadas.length < 2) maquina = avanzar(programa, maquina).maquina;
    expect(maquina.llamadas.map(({ funcion }) => funcion)).toEqual(['main', 'copia']);
    expect(valorDe(maquina, 'p')).toEqual({ clase: 'puntero', hacia: { objeto: '1/caja', casilla: 2 } });
    expect(valorDe(maquina, 'x')).toBe(5);
    maquina = avanzar(programa, maquina).maquina;
    expect(valorDe(maquina, 'x')).toBe(9);
  });

  it('dicen a quién llaman, qué cambian y qué devuelven', () => {
    const { hechos } = correr(DOS_MANERAS);
    expect(hechos).toContainEqual({
      clase: 'llama',
      linea: 18,
      funcion: 'copia',
      llamada: 2,
      argumentos: ['p = &caja[1]', 'x = 5'],
    });
    expect(hechos).toContainEqual({
      clase: 'guarda',
      linea: 8,
      escrito: 'p->x',
      lugar: { objeto: '1/caja', casilla: 2 },
      nombre: 'caja[1].x',
      antes: '3',
      ahora: '2',
    });
    expect(hechos).toContainEqual({
      clase: 'devuelve',
      linea: 9,
      funcion: 'copia',
      valor: null,
      vuelveA: 18,
    });
    expect(hechos).toContainEqual({
      clase: 'devuelve',
      linea: 12,
      funcion: 'doble',
      valor: '4',
      vuelveA: 19,
    });
    expect(hechos.at(-1)).toEqual({ clase: 'termina', linea: 20, codigo: 9 });
  });
});

describe('lo que devuelve una función', () => {
  it('se convierte al tipo que anuncia', () => {
    const fuente = `int corta(void) {\n  return (double)19 / 4;\n}\nint main(void) {\n  int n = corta();\n  return n;\n}\n`;
    expect(correr(fuente).maquina.codigo).toBe(4);
  });

  it('se puede guardar en una variable nueva, y si es un puntero sigue sirviendo', () => {
    const fuente = `int *mayor(int *a, int *b) {\n  return *a > *b ? a : b;\n}\nint main(void) {\n  int x = 3;\n  int y = 8;\n  int *m = mayor(&x, &y);\n  *m = 1;\n  return x + y;\n}\n`;
    expect(correr(fuente).maquina.codigo).toBe(4);
  });
});

describe('leer el programa', () => {
  it('no hace caso de los comentarios, los `#include` ni las declaraciones sin cuerpo', () => {
    const fuente = `// uno\n#include <stdio.h>\n#define N 3 // tres\n/* dos\n   líneas */\nint f(int a);\nint main(void) {\n  return f(N);\n}\nint f(int a) {\n  return a + N;\n}\n`;
    expect(correr(fuente).maquina.codigo).toBe(6);
  });

  it.each([
    ['int main(void) {\n  int x = 3\n  return x;\n}\n', 'línea 3: esperaba `;` y hay `return`'],
    ['int main(void) {\n  return y;\n}\n', 'línea 2: `y` no está declarada'],
    ['int main(void) {\n  return g(1);\n}\n', 'línea 2: `g` no está declarada'],
    ['int main(void) {\n  return 1 @ 2;\n}\n', 'línea 2: no conozco el signo `@`'],
    [
      'int f(int a) {\n  return a;\n}\nint main(void) {\n  return 1 + f(2);\n}\n',
      'línea 5: una llamada tiene que ser toda la sentencia o todo lo que se guarda',
    ],
    [
      'int f(int a) {\n  return a;\n}\nint main(void) {\n  if (f(2)) { return 1; }\n  return 2;\n}\n',
      'línea 5: una condición no puede llamar a una función',
    ],
    [
      'int main(void) {\n  int a = 1;\n  int a = 2;\n  return a;\n}\n',
      'línea 3: ya hay una `a` en esta función',
    ],
    ['int main(void) {\n  struct cosa a;\n  return 0;\n}\n', 'línea 2: `struct cosa` no está declarada'],
    ['int main(void) {\n  int a[b];\n  return 0;\n}\n', 'línea 2: esperaba un número y hay `b`'],
    ['int main(void) {\n  return );\n}\n', 'línea 2: esperaba un valor y hay `)`'],
    ['int main(void) {\n  int 3;\n}\n', 'línea 2: esperaba un nombre y hay `3`'],
    ['int main(void) {\n  printf(3);\n}\n', 'línea 2: `printf` necesita un formato entre comillas'],
    ['hola main(void) {\n}\n', 'línea 1: esperaba un tipo y hay `hola`'],
    ['int main(void) {\n  int f(b);\n}\n', 'línea 2: esperaba `;` y hay `(`'],
    ['int f(b) {\n}\n', 'línea 1: esperaba un tipo y hay `b`'],
    ['int f(void) {\n  return 1;\n}\n', 'no hay ninguna función `main`'],
    ['int main(void) {\n  return 0;\n', 'línea 3: el programa se acaba y esperaba `}`'],
  ])('dice en qué línea no lo entiende', (fuente, mensaje) => {
    expect(() => leerPrograma(fuente)).toThrow(mensaje);
  });
});

describe('lo que lee cada sentencia', () => {
  const PROGRAMA = dentroDeMain(`  int a[3] = {5, 6, 7};
  int i = 2;
  int *p = &a[1];
  a[i] = *p + i;
  i++;
  int n = sizeof a;
  int s;
  s = a[i];`);
  const programa = leerPrograma(PROGRAMA);

  /** Lo que lee la sentencia número `cual`, contando desde 0: el lugar, su valor y si solo sirve de camino. */
  function leido(cual: number): readonly string[] {
    let maquina = arrancar(programa);
    for (let paso = 0; paso < cual; paso += 1) ({ maquina } = avanzar(programa, maquina));
    const antes = structuredClone(maquina);
    const lecturas = loQueLee(programa, maquina);
    expect(maquina).toEqual(antes);
    return lecturas.map(
      ({ lugar, valor, para }) =>
        `${nombreDe(maquina.objetos, lugar)}=${valor}${para === 'camino' ? ' de camino' : ''}`,
    );
  }

  it('un valor escrito en el programa no se lee de ninguna parte', () => {
    expect(leido(0)).toEqual([]);
    expect(leido(1)).toEqual([]);
  });

  it('una dirección no lee lo que señala', () => {
    expect(leido(2)).toEqual([]);
  });

  it('distingue el dato de lo que solo dice dónde está', () => {
    expect(leido(3)).toEqual(['p=&a[1] de camino', 'a[1]=6', 'i=2', 'i=2 de camino']);
  });

  it('para sumar uno hay que leer', () => {
    expect(leido(4)).toEqual(['i=2']);
  });

  it('`sizeof` no lee', () => {
    expect(leido(5)).toEqual([]);
  });

  it('si la sentencia se va a parar, da lo que ha llegado a leer', () => {
    expect(leido(7)).toEqual(['i=3 de camino']);
  });

  it('cuando ha terminado no lee nada', () => {
    expect(leido(9)).toEqual([]);
  });
});
