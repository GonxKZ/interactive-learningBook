import { describe, expect, it } from 'vitest';
import { DIRECCION, MODELOS, ejecutar } from './modelos.ts';
import type { Estado, Modelo } from './modelos.ts';
import { leerPrograma } from './programa.ts';

/** Ejecuta un programa escrito en C y devuelve cómo acaba en cada modelo. */
function veredictos(texto: string): Readonly<Record<Modelo, string>> {
  const programa = leerPrograma(texto);
  if ('error' in programa) throw new Error(programa.error);
  const como = (modelo: Modelo): string => {
    const { falta, memoria } = ejecutar(modelo, programa.instrucciones);
    return falta === null ? `x=${String(memoria.x)} y=${String(memoria.y)}` : falta.clase;
  };
  return {
    concreto: como('concreto'),
    'por-los-enteros': como('por-los-enteros'),
    'pnvi-simple': como('pnvi-simple'),
    'pnvi-ae-udi': como('pnvi-ae-udi'),
  };
}

/** Cómo queda un modelo después de ejecutar un programa. */
function tras(modelo: Modelo, texto: string): Estado {
  const programa = leerPrograma(texto);
  if ('error' in programa) throw new Error(programa.error);
  return ejecutar(modelo, programa.instrucciones);
}

const TODOS = (resultado: string): Readonly<Record<Modelo, string>> => ({
  concreto: resultado,
  'por-los-enteros': resultado,
  'pnvi-simple': resultado,
  'pnvi-ae-udi': resultado,
});

describe('los ejemplos de Memarian y otros, con x y detrás y', () => {
  it('escribir por &x + 1 solo vale si las direcciones lo son todo', () => {
    expect(veredictos('p = &x\np = p + 1\n*p = 11')).toEqual({ ...TODOS('fuera'), concreto: 'x=1 y=11' });
  });

  it('si la dirección pasa por un entero, decide el modelo', () => {
    expect(veredictos('p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a\n*r = 11')).toEqual({
      ...TODOS('x=1 y=11'),
      'por-los-enteros': 'fuera',
    });
  });

  it('PNVI-ae-udi no encuentra a y si nadie la ha expuesto', () => {
    expect(veredictos('p = &x\np = p + 1\na = p\nr = a\n*r = 11')).toEqual({
      concreto: 'x=1 y=11',
      'por-los-enteros': 'fuera',
      'pnvi-simple': 'x=1 y=11',
      'pnvi-ae-udi': 'fuera',
    });
  });

  it('ir y volver con un puntero al final de x solo se le atraganta a PNVI simple', () => {
    expect(veredictos('p = &x\np = p + 1\na = p\nr = a\nr = r - 1\n*r = 11')).toEqual({
      ...TODOS('x=11 y=2'),
      'pnvi-simple': 'se-sale',
    });
  });

  it('pasar de x a y sumando la distancia entre enteros', () => {
    expect(veredictos('p = &x\nq = &y\na = p\nb = q\nc = b - a\nc = a + c\nr = c\n*r = 11')).toEqual({
      ...TODOS('x=1 y=11'),
      'por-los-enteros': 'fuera',
    });
  });

  it('el XOR de dos direcciones, como en la lista doblemente enlazada', () => {
    expect(veredictos('p = &x\nq = &y\na = p\nb = q\nc = a ^ b\nc = c ^ a\nr = c\n*r = 11')).toEqual({
      ...TODOS('x=1 y=11'),
      'por-los-enteros': 'fuera',
    });
  });

  it('una marca en el bit bajo vale en todos', () => {
    expect(veredictos('p = &x\na = p\na = a | 1\na = a & -2\nr = a\n*r = 11')).toEqual(TODOS('x=11 y=2'));
  });

  it('escribir por una dirección inventada', () => {
    expect(veredictos(`p = &y\na = ${String(DIRECCION.x)}\nr = a\n*r = 11`)).toEqual({
      concreto: 'x=11 y=2',
      'por-los-enteros': 'sin-procedencia',
      'pnvi-simple': 'x=11 y=2',
      'pnvi-ae-udi': 'sin-procedencia',
    });
  });
});

describe('la procedencia dudosa de PNVI-ae-udi', () => {
  const DUDOSO = 'p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a\n';

  it('queda sin decidir mientras no se use', () => {
    const programa = leerPrograma(DUDOSO);
    if ('error' in programa) throw new Error(programa.error);
    const { punteros, dudas } = ejecutar('pnvi-ae-udi', programa.instrucciones);
    expect(punteros.r?.procedencia).toEqual({ clase: 'dudosa', duda: 0 });
    expect(dudas).toEqual([['x', 'y']]);
  });

  it('se puede usar como y, o como x, y no como las dos', () => {
    expect(veredictos(`${DUDOSO}*r = 11`)['pnvi-ae-udi']).toBe('x=1 y=11');
    expect(veredictos(`${DUDOSO}r = r - 1\n*r = 11`)['pnvi-ae-udi']).toBe('x=11 y=2');
    expect(veredictos(`${DUDOSO}*r = 11\ns = r - 1`)['pnvi-ae-udi']).toBe('se-sale');
  });

  it('lo que se decide en una copia vale para las demás', () => {
    const dudoso = 'p = &y\na = p\nq = &x\nb = q\nr = a';
    expect(veredictos(`${dudoso}\ns = r + 0\ns = s - 1`)['pnvi-ae-udi']).toBe('x=1 y=2');
    expect(veredictos(`${dudoso}\ns = r + 0\ns = s - 1\n*r = 11`)['pnvi-ae-udi']).toBe('fuera');
  });

  it('decidir de quién es un puntero no decide de quién es otro', () => {
    const texto = 'p = &y\na = p\nq = &x\nb = q\nr = a\ns = a\n*r = 11';
    expect(veredictos(`${texto}\ns = s - 1`)['pnvi-ae-udi']).toBe('x=1 y=11');
    expect(tras('pnvi-ae-udi', texto).dudas).toEqual([['y'], ['x', 'y']]);
  });
});

describe('un puntero que no viene de ninguna memoria', () => {
  it('no se puede mover, salvo si las direcciones lo son todo o PNVI simple encuentra algo allí', () => {
    expect(veredictos('a = 0x1000\nr = a\nr = r + 1')).toEqual({
      ...TODOS('x=1 y=2'),
      'por-los-enteros': 'sin-procedencia',
      'pnvi-ae-udi': 'sin-procedencia',
    });
  });

  it('no se puede convertir en entero con PNVI, salvo si es nulo', () => {
    expect(veredictos('a = 0x2000\nr = a\nb = r')).toEqual({
      ...TODOS('sin-procedencia'),
      concreto: 'x=1 y=2',
      'por-los-enteros': 'x=1 y=2',
    });
    expect(veredictos('a = 0\nr = a\nb = r')).toEqual(TODOS('x=1 y=2'));
  });
});

describe('lo que guarda cada modelo de un entero', () => {
  it('solo PNVI-ae-udi apunta qué memorias se han expuesto', () => {
    expect(MODELOS.map((modelo) => tras(modelo, 'p = &x\na = p').expuestas)).toEqual([[], [], [], ['x']]);
  });

  it.each([
    ['p = &x\nq = &x', '+', { clase: 'de', variable: 'x' }],
    ['p = &x\nq = &y', '+', { clase: 'vacia' }],
    ['p = &x\nq = &x', '-', { clase: 'vacia' }],
    ['p = &x\nq = &y', '-', { clase: 'vacia' }],
  ])('en PVI, después de «%s», a %s b viene de %j', (punteros, operador, procedencia) => {
    const { enteros } = tras('por-los-enteros', `${punteros}\na = p\nb = q\nc = a ${operador} b`);
    expect(enteros.c?.procedencia).toEqual(procedencia);
  });
});

describe('el ejercicio del renglón que lo cambia todo', () => {
  const antes = 'p = &x\np = p + 1\nq = &y\na = p';
  const despues = 'r = a\n*r = 11';

  it('al exponer `y`, PNVI-ae-udi acepta lo que PVI sigue rechazando', () => {
    const { 'por-los-enteros': pvi, 'pnvi-ae-udi': udi } = veredictos(`${antes}\n${despues}`);
    expect([pvi, udi]).toEqual(['fuera', 'fuera']);
    const { 'por-los-enteros': otroPvi, 'pnvi-ae-udi': otroUdi } = veredictos(`${antes}\nb = q\n${despues}`);
    expect([otroPvi, otroUdi]).toEqual(['fuera', 'x=1 y=11']);
  });
});

describe('lo que está mal en cualquier modelo', () => {
  it('leer o escribir donde no hay ninguna de las dos variables', () => {
    expect(veredictos('p = &y\na = p\na = a + 4\nr = a\n*r = 1')).toEqual({
      concreto: 'sin-memoria',
      'por-los-enteros': 'fuera',
      'pnvi-simple': 'sin-procedencia',
      'pnvi-ae-udi': 'fuera',
    });
  });

  it('una dirección que no es múltiplo de cuatro, aunque caiga dentro de `x`', () => {
    expect(veredictos('p = &x\na = p\na = a + 2\nr = a\n*r = 1')).toEqual(TODOS('mal-alineado'));
    expect(veredictos('a = 4098\nr = a\nlee *r')).toEqual({
      ...TODOS('sin-procedencia'),
      concreto: 'mal-alineado',
      'pnvi-simple': 'mal-alineado',
    });
  });

  it('usar un nombre al que nadie ha dado valor', () => {
    expect(veredictos('*p = 1')).toEqual(TODOS('sin-valor'));
  });

  it('se detiene en la primera falta y no hace nada más', () => {
    for (const modelo of MODELOS) {
      const programa = leerPrograma('*p = 1\nq = &x\n*q = 9');
      if ('error' in programa) throw new Error(programa.error);
      const { memoria, paso } = ejecutar(modelo, programa.instrucciones);
      expect([memoria.x, paso]).toEqual([1, 1]);
    }
  });
});

it('leer devuelve lo que hay', () => {
  const programa = leerPrograma('q = &y\n*q = 7\nlee *q');
  if ('error' in programa) throw new Error(programa.error);
  expect(ejecutar('pnvi-ae-udi', programa.instrucciones).leido).toBe(7);
});
