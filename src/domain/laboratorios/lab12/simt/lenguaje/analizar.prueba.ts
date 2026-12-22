import { describe, expect, it } from 'vitest';
import { analizar } from './analizar.ts';
import type { Expresion, Kernel } from './arbol.ts';

const conCuerpo = (cuerpo: string): string => `__global__ void prueba(int *a, int n, int *b) {\n${cuerpo}\n}`;

function kernel(fuente: string): Kernel {
  const analisis = analizar(fuente);
  if (!analisis.ok) throw new Error(`línea ${analisis.error.linea}: ${analisis.error.mensaje}`);
  return analisis.kernel;
}

const error = (fuente: string): string => {
  const analisis = analizar(fuente);
  return analisis.ok ? 'se entiende' : `${analisis.error.linea}: ${analisis.error.mensaje}`;
};

/** La expresión de `int x = …;`, escrita con paréntesis en cada operación. */
function conParentesis(expresion: string): string {
  const [sentencia] = kernel(conCuerpo(`int x = ${expresion};`)).cuerpo;
  if (sentencia?.tipo !== 'asignar') throw new Error('se esperaba una asignación');
  return escribir(sentencia.valor);
}

function escribir(expresion: Expresion): string {
  switch (expresion.tipo) {
    case 'numero':
      return String(expresion.valor);
    case 'variable':
      return `v${expresion.sitio}`;
    case 'parametro':
      return `p${expresion.numero}`;
    case 'indice':
      return expresion.cual;
    case 'elemento':
      return `${expresion.vector.espacio}${expresion.vector.numero}[${escribir(expresion.posicion)}]`;
    case 'unaria':
      return `(${expresion.operador}${escribir(expresion.operando)})`;
    case 'binaria':
      return `(${escribir(expresion.izquierda)} ${expresion.operador} ${escribir(expresion.derecha)})`;
    case 'eleccion':
      return `(${[expresion.condicion, expresion.si, expresion.no].map(escribir).join(' ? ')})`;
    case 'funcion':
      return `${expresion.cual}(${expresion.argumentos.map(escribir).join(', ')})`;
    case 'atomica':
      return `${expresion.cual}(&${expresion.vector.espacio}${expresion.vector.numero}[${escribir(expresion.posicion)}], ${expresion.argumentos.map(escribir).join(', ')})`;
  }
}

describe('las expresiones', () => {
  it('siguen las precedencias de C', () => {
    expect(conParentesis('1 + 2 * 3')).toBe('(1 + (2 * 3))');
    expect(conParentesis('1 - 2 - 3')).toBe('((1 - 2) - 3)');
    expect(conParentesis('(1 + 2) * 3')).toBe('((1 + 2) * 3)');
    expect(conParentesis('1 << 2 + 3 < 4 == 5 & 6 ^ 7 | 8 && 9 || 10')).toBe(
      '((((((((1 << (2 + 3)) < 4) == 5) & 6) ^ 7) | 8) && 9) || 10)',
    );
    expect(conParentesis('1 >= 2 != 3 <= 4')).toBe('((1 >= 2) != (3 <= 4))');
    expect(conParentesis('8 >> 1 > 2')).toBe('((8 >> 1) > 2)');
    expect(conParentesis('-1 - -2')).toBe('((-1) - (-2))');
    expect(conParentesis('!~-3 % 2')).toBe('((!(~(-3))) % 2)');
    expect(conParentesis('1 ? 2 : 3 ? 4 : 5')).toBe('(1 ? 2 ? (3 ? 4 ? 5))');
  });

  it('distinguen vectores, parámetros, índices, funciones y atómicos', () => {
    expect(conParentesis('b[threadIdx.x + a[0]] / n')).toBe('(global1[(threadIdx.x + global0[0])] / p0)');
    expect(conParentesis('blockIdx . x * blockDim.x + gridDim.x')).toBe(
      '((blockIdx.x * blockDim.x) + gridDim.x)',
    );
    expect(conParentesis('min(1, max(2, abs(3)))')).toBe('min(1, max(2, abs(3)))');
    expect(conParentesis('atomicCAS(&a[n], 0, 1) + 0x1F')).toBe('(atomicCAS(&global0[p0], 0, 1) + 31)');
  });
});

describe('las sentencias', () => {
  it('un kernel lleva su nombre, sus parámetros, su memoria compartida y sus variables', () => {
    const { nombre, parametros, compartidos, variables } = kernel(
      '__global__ void sumar(const int *a, volatile int *__restrict__ b, int n) { __shared__ int m[64]; int i = 0; for (int k = 0; k < n; k++) { int i = k; m[i] = i; } }',
    );
    expect(nombre).toBe('sumar');
    expect(parametros).toEqual([
      { nombre: 'a', clase: 'vector', volatil: false },
      { nombre: 'b', clase: 'vector', volatil: true },
      { nombre: 'n', clase: 'numero', volatil: false },
    ]);
    expect(compartidos).toEqual([{ nombre: 'm', elementos: 64 }]);
    expect(variables).toEqual(['i', 'k', 'i']);
  });

  it('cada sentencia sabe en qué línea y entre qué caracteres está', () => {
    const fuente = conCuerpo('int x = 1, y = 2;\n// nada\nx += /* dos\nlíneas */ y;\nif (x > y) return;');
    const lugares = kernel(fuente).cuerpo.map((sentencia) => {
      const lugar = 'lugar' in sentencia ? sentencia.lugar : null;
      const donde = sentencia.tipo === 'si' ? sentencia.condicion.lugar : lugar;
      return donde === null ? '' : `${donde.linea}: ${fuente.slice(donde.desde, donde.hasta)}`;
    });
    expect(lugares).toEqual(['2: int x = 1', '2: , y = 2', '4: x += /* dos\nlíneas */ y', '6: x > y']);
  });

  it('entiende todas las maneras de asignar', () => {
    const operadores = kernel(
      conCuerpo(
        'int x = 0; x = 1; x += 1; x -= 1; x *= 1; x /= 1; x %= 1; x &= 1; x |= 1; x ^= 1; x <<= 1; x >>= 1; x++; x--; ++x; --x; b[2]++; b[x] *= 3;',
      ),
    ).cuerpo.map((sentencia) => ('operador' in sentencia ? sentencia.operador : 'ninguno'));
    expect(operadores).toEqual([
      null,
      null,
      '+',
      '-',
      '*',
      '/',
      '%',
      '&',
      '|',
      '^',
      '<<',
      '>>',
      '+',
      '-',
      '+',
      '-',
      '+',
      '*',
    ]);
  });

  it('un cuerpo de una sola sentencia no necesita llaves, y un `for` puede ir vacío', () => {
    const { cuerpo } = kernel(
      conCuerpo(
        'int x = 0; for (;;) if (x) break; else continue; while (x) x--; for (x = 1, x = 2; x; x--, x--);',
      ),
    );
    expect(cuerpo.map(({ tipo }) => tipo)).toEqual(['asignar', 'bucle', 'bucle', 'bucle']);
    expect(cuerpo[1]).toMatchObject({
      inicio: [],
      paso: [],
      condicion: { expresion: { tipo: 'numero', valor: 1 } },
      cuerpo: [{ tipo: 'si', entonces: [{ tipo: 'romper' }], sino: [{ tipo: 'continuar' }] }],
    });
    expect(cuerpo[3]).toMatchObject({ inicio: [{}, {}], paso: [{}, {}], cuerpo: [] });
  });

  it('un atómico puede ir solo, y una barrera también', () => {
    const { cuerpo } = kernel(conCuerpo('atomicAdd(&b[0], 1);\n__syncthreads();\n;\n{ return; }'));
    expect(cuerpo.map(({ tipo }) => tipo)).toEqual(['evaluar', 'barrera', 'volver']);
  });
});

describe('los errores dicen la línea y qué hay que cambiar', () => {
  it.each([
    ['', '1: El kernel empieza por `__global__ void`.'],
    ['void f() {}', '1: El kernel empieza por `__global__ void`.'],
    ['__global__ int f() {}', '1: Un kernel no devuelve nada: después de `__global__` va `void`.'],
    ['__global__ void int() {}', '1: `int` es una palabra del lenguaje y no puede ser un nombre.'],
    ['__global__ void f(float *a) {}', '1: Los parámetros son `int` o `int *`.'],
    ['__global__ void f(int a, int *a) {}', '1: `a` ya está declarado en este bloque.'],
    ['__global__ void f() {} x', '1: Después del kernel no puede haber nada más.'],
    ['__global__ void f() {\n', '2: Falta una llave de cierre.'],
    ['__global__ void f() {\n@', '2: El signo `@` no es de este lenguaje.'],
  ])('%s', (fuente, mensaje) => {
    expect(error(fuente)).toBe(mensaje);
  });

  it.each([
    ['int x;', '2: Dale un valor inicial a `x`, aunque sea 0.'],
    ['int x = 1.5;', '2: El signo `.` no es de este lenguaje.'],
    ['int x = 3f;', '2: `3` no es un número entero.'],
    ['int x = 2147483648;', '2: El número 2147483648 no cabe en un `int`.'],
    ['int x = 1;\nint x = 2;', '3: `x` ya está declarado en este bloque.'],
    ['{ int x = 1; }\nx = 2;', '3: No hay nada declarado que se llame `x`.'],
    ['int x = y;', '2: No hay nada declarado que se llame `y`.'],
    ['int x = ;', '2: Falta una expresión.'],
    ['int x = 1 int y = 2;', '2: Aquí va `;` y hay `int`.'],
    ['const int x = 1; x = 2;', '2: `x` no se puede cambiar: es `const`.'],
    ['n = 2;', '2: `n` no se puede cambiar: es un parámetro.'],
    ['const x = 1;', '2: Después de `const` va `int`.'],
    ['int x = 1; x;', '2: Después de `x` va una asignación, como `=` o `+=`.'],
    ['int x = 1; x == 1;', '2: Después de `x` va una asignación, como `=` o `+=`.'],
    ['a = 1;', '2: `a` es un vector: di qué elemento, como en `a[0]`.'],
    ['int x = a;', '2: `a` es un vector: di qué elemento, como en `a[0]`.'],
    ['break;', '2: `break` solo tiene sentido dentro de un bucle.'],
    ['while (n) { }\ncontinue;', '3: `continue` solo tiene sentido dentro de un bucle.'],
    ['return 1;', '2: Un kernel no devuelve nada: `return` va solo.'],
    ['__shared__ float m[4];', '2: La memoria compartida se declara `__shared__ int nombre[elementos]`.'],
    ['__shared__ int m[0];', '2: `m` necesita un tamaño fijo, de 1 a 1024 elementos.'],
    ['__shared__ int m[1025];', '2: `m` necesita un tamaño fijo, de 1 a 1024 elementos.'],
    ['__shared__ int m[n];', '2: `m` necesita un tamaño fijo, de 1 a 1024 elementos.'],
    ['int x = threadIdx.y;', '2: La rejilla de esta mesa tiene una sola dimensión: usa `.x`.'],
    ['atomicAdd(a[0], 1);', '2: `atomicAdd` trabaja sobre una dirección, como en `atomicAdd(&v[0], 1)`.'],
    ['atomicAdd(&n, 1);', '2: `n` no es un vector.'],
    ['atomicAdd(&a[0]);', '2: Aquí va `,` y hay `)`.'],
    ['atomicCAS(&a[0], 1);', '2: A `atomicCAS` le sobran o le faltan argumentos.'],
    ['int x = min(1);', '2: A `min` le sobran o le faltan argumentos.'],
    ['int x = abs(1, 2);', '2: A `abs` le sobran o le faltan argumentos.'],
    ['if (n) {', '3: Falta una llave de cierre.'],
  ])('%s', (cuerpo, mensaje) => {
    expect(error(conCuerpo(cuerpo))).toBe(mensaje);
  });
});
