import { describe, expect, it } from 'vitest';
import {
  almacen,
  asignar,
  binaria,
  bloque,
  buscarFuncion,
  bytes,
  construir,
  contenido,
  convertir,
  declaraciones,
  declarar,
  destruir,
  devolver,
  direccion,
  entero,
  evaluar,
  expresionesDe,
  funcion,
  global,
  imprimir,
  liberar,
  llamar,
  miembro,
  nombre,
  nulo,
  programa,
  reservar,
  reservarBytes,
  sentenciaEn,
  sentencias,
  sinSigno,
  subexpresiones,
  todasLasExpresiones,
} from './programa.ts';

const [p, x, uno, dos] = [nombre('p'), nombre('x'), entero(1), entero(2)];

const imprime = imprimir(x);
const interior = asignar('x', dos);
const deDentro = bloque([declarar('y', 'int', uno), interior]);
const conBloques = programa('c', [
  global('veces', 'int', uno),
  funcion('ayuda', 'void', [], [imprime]),
  funcion('main', 'int', [], [declarar('x', 'int'), bloque([deDentro]), devolver(x)]),
]);

describe('asignar', () => {
  it('admite un nombre, escrito o como expresión, y lo que hay al final de un puntero', () => {
    const alNombre = { clase: 'asignacion', destino: { clase: 'nombre', nombre: 'x' }, valor: uno };
    expect(asignar('x', uno)).toEqual(alNombre);
    expect(asignar(x, uno)).toEqual(alNombre);
    expect(asignar(contenido(p), uno)).toEqual({
      clase: 'asignacion',
      destino: { clase: 'contenido', puntero: p },
      valor: uno,
    });
  });

  it('no admite lo que en C no es un sitio, y dice qué era', () => {
    expect(() => asignar(uno, dos)).toThrow('No se puede asignar a una expresión de clase «literal».');
  });
});

describe('el camino de una sentencia', () => {
  it('cuenta desde la función y entra en los bloques', () => {
    expect(sentencias(conBloques).map(({ camino }) => camino)).toEqual([
      'ayuda/0',
      'main/0',
      'main/1',
      'main/1/0',
      'main/1/0/0',
      'main/1/0/1',
      'main/2',
    ]);
  });

  it('lleva a la misma sentencia que al recorrerlas todas', () => {
    for (const { camino, sentencia } of sentencias(conBloques)) {
      expect(sentenciaEn(conBloques, camino)).toBe(sentencia);
    }
    expect(sentenciaEn(conBloques, 'main/1/0/1')).toBe(interior);
  });

  it('no lleva a ningún sitio si no existe', () => {
    for (const camino of ['', 'main', 'otra/0', 'main/9', 'main/0/0', 'main/1/0/7']) {
      expect(sentenciaEn(conBloques, camino)).toBeUndefined();
    }
  });
});

describe('las funciones y las declaraciones', () => {
  it('encuentra la función por su nombre', () => {
    expect(buscarFuncion(conBloques, 'main')?.devuelve).toBe('int');
    expect(buscarFuncion(conBloques, 'veces')).toBeUndefined();
  });

  it('primero están las de fuera y después las de dentro, también las de los bloques', () => {
    const conTodo = programa('cpp', [
      funcion('main', 'int', [], [almacen('solar'), bloque([bytes('a', 16)]), imprime]),
      global('veces', 'int'),
    ]);
    expect(declaraciones(conTodo).map(({ nombre: suyo }) => suyo)).toEqual(['veces', 'solar', 'a']);
  });
});

describe('las expresiones de una sentencia', () => {
  const llamada = llamar('ayuda', uno);
  it.each([
    ['una declaración con valor', declarar('y', 'int', uno), [uno]],
    ['una declaración sin valor', declarar('y', 'int'), []],
    ['un almacén', almacen('solar'), []],
    ['una asignación a un nombre', asignar('x', uno), [uno]],
    ['una asignación por un puntero', asignar(contenido(p), uno), [p, uno]],
    ['una impresión', imprimir(x), [x]],
    ['una llamada suelta', evaluar(llamada), [llamada]],
    ['un retorno con valor', devolver(x), [x]],
    ['un retorno sin valor', devolver(), []],
    ['una liberación', liberar(p), [p]],
    ['una destrucción', destruir(p), [p]],
    ['un bloque, que no tiene ninguna suya', bloque([imprimir(x)]), []],
  ])('son las de %s', (_, sentencia, suyas) => {
    expect(expresionesDe(sentencia)).toEqual(suyas);
  });
});

describe('las expresiones que hay dentro de otra', () => {
  const suma = binaria('+', x, uno);
  it.each([
    ['contenido', contenido(p), [p]],
    ['miembro', miembro(p), [p]],
    ['binaria', suma, [x, uno]],
    ['conversión', convertir('unsigned', suma), [suma, x, uno]],
    ['llamada', llamar('ayuda', suma, dos), [suma, x, uno, dos]],
    ['reserva con valor', reservar(suma), [suma, x, uno]],
    ['construcción', construir('solar', suma), [suma, x, uno]],
  ])('van detrás de ella, de fuera adentro: %s', (_, expresion, dentro) => {
    expect(subexpresiones(expresion)).toEqual([expresion, ...dentro]);
  });

  it.each([uno, sinSigno(3), nulo(), x, direccion('x'), reservar(), reservarBytes(8)])(
    'no hay ninguna en %o',
    (expresion) => {
      expect(subexpresiones(expresion)).toEqual([expresion]);
    },
  );

  it('de un programa salen todas, las de fuera de las funciones primero', () => {
    expect(todasLasExpresiones(conBloques)).toEqual([uno, x, uno, dos, x]);
  });
});
