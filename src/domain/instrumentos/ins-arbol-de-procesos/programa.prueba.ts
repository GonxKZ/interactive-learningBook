import { describe, expect, it } from 'vitest';
import { alAbrir, alEscribir, alLeer, alListar, cargar, pedir, PROGRAMAS } from './programa.ts';
import type { Programa } from './programa.ts';

const conPalabras = (linea: string): Programa => {
  const programa = cargar(linea.split(' '));
  if (programa === null) throw new Error(`No se puede cargar «${linea}»`);
  return programa;
};

/** Da al programa lo que lee, tanda a tanda, y después el final. Devuelve lo que escribe y cómo acaba. */
function ejecutar(linea: string, ...tandas: readonly (readonly string[])[]): [readonly string[], number] {
  let programa = conPalabras(linea);
  const escrito: string[] = [];
  const pendientes = [...tandas];
  for (let paso = 0; paso < 50; paso += 1) {
    const peticion = pedir(programa);
    if (peticion.tipo === 'exit') return [escrito, peticion.codigo];
    if (peticion.tipo === 'write') {
      escrito.push(...peticion.lineas);
      programa = alEscribir(programa, peticion.lineas.length);
    } else if (peticion.tipo === 'read') {
      programa = alLeer(programa, pendientes.shift() ?? null);
    } else throw new Error(`${linea} no debería pedir ${peticion.tipo}`);
  }
  throw new Error(`${linea} no acaba`);
}

const numeros = (hasta: number): readonly string[] =>
  Array.from({ length: hasta }, (_, lugar) => `${lugar + 1}`);

describe('los programas que se pueden ejecutar', () => {
  it('son once, por orden alfabético', () => {
    expect(PROGRAMAS).toEqual([
      'cat',
      'echo',
      'false',
      'grep',
      'head',
      'ls',
      'sort',
      'true',
      'uniq',
      'wc',
      'yes',
    ]);
    expect(cargar(['emacs'])).toBeNull();
    expect(cargar([])).toBeNull();
  });

  it.each<[string, readonly (readonly string[])[], readonly string[]]>([
    ['cat', [['b', 'a'], ['c']], ['b', 'a', 'c']],
    [
      'grep er',
      [
        ['pera', 'uva'],
        ['higo', 'cereza'],
      ],
      ['pera', 'cereza'],
    ],
    ['grep', [['pera', 'uva']], ['pera', 'uva']],
    ['head -2', [['1'], ['2', '3'], ['4']], ['1', '2']],
    ['head -2', [['1', '2']], ['1', '2']],
    ['head -3', [['1', '2']], ['1', '2']],
    ['head -12', [numeros(15)], numeros(12)],
    ['head', [numeros(15)], numeros(10)],
    ['head -2x', [numeros(15)], numeros(10)],
    ['head x-2', [], []],
    ['wc -l', [['a', 'b'], ['c']], ['3']],
    ['wc -l', [], ['0']],
    ['sort', [['uva', 'pera'], ['higo']], ['higo', 'pera', 'uva']],
    [
      'uniq',
      [
        ['a', 'a'],
        ['b', 'a'],
      ],
      ['a', 'b', 'a'],
    ],
    ['echo hola a todos', [], ['hola a todos']],
    ['true', [], []],
  ])('`%s` escribe lo que debe', (linea, tandas, esperado) => {
    // `head x-2` lee del archivo «x-2», así que aquí se le abre como si fuera la entrada.
    if (linea === 'head x-2') {
      const abierto = alAbrir(conPalabras(linea), 3);
      expect(alLeer(abierto, numeros(15)).porEscribir).toEqual(numeros(10));
      return;
    }
    expect(ejecutar(linea, ...tandas)).toEqual([esperado, 0]);
  });

  it('`false` acaba con un 1 sin escribir nada', () => {
    expect(ejecutar('false')).toEqual([[], 1]);
  });

  it('`head` sigue leyendo mientras no tenga bastantes y deja de leer en cuanto las tiene', () => {
    const conUna = alLeer(conPalabras('head -2'), ['1']);
    expect(pedir(conUna)).toEqual({ tipo: 'read', fd: 0 });
    expect(pedir(alLeer(conUna, ['2']))).toEqual({ tipo: 'write', fd: 1, lineas: ['1', '2'] });
  });

  it('`yes` no acaba nunca', () => {
    const yes = conPalabras('yes');
    expect(pedir(yes)).toEqual({ tipo: 'write', fd: 1, lineas: ['y', 'y'] });
    expect(pedir(alEscribir(yes, 2))).toEqual({ tipo: 'write', fd: 1, lineas: ['y', 'y'] });
  });

  it('`ls` mira la carpeta, escribe los nombres y olvida lo demás', () => {
    const ls = conPalabras('ls');
    expect(pedir(ls)).toEqual({ tipo: 'readdir' });
    const conNombres = alListar({ ...ls, leidas: ['sobra'] }, ['a.txt']);
    expect(pedir(conNombres)).toEqual({ tipo: 'write', fd: 1, lineas: ['a.txt'] });
    expect(conNombres.leidas).toEqual([]);
  });
});

describe('un programa al que le dan un archivo', () => {
  it('lo abre, lee del descriptor que le toque y no de la entrada', () => {
    const cat = conPalabras('cat -n notas.txt');
    expect(pedir(cat)).toEqual({ tipo: 'open', archivo: 'notas.txt', para: 'leer' });
    expect(pedir(alAbrir(cat, 3))).toEqual({ tipo: 'read', fd: 3 });
  });

  it('acaba con un 1 si no lo encuentra', () => {
    expect(pedir(alAbrir(conPalabras('cat nada.txt'), null))).toEqual({ tipo: 'exit', codigo: 1 });
  });

  it('en `grep` es la segunda palabra, porque la primera es lo que busca', () => {
    expect(pedir(conPalabras('grep er frutas.txt'))).toMatchObject({ archivo: 'frutas.txt' });
    expect(pedir(conPalabras('grep er'))).toEqual({ tipo: 'read', fd: 0 });
  });

  it('se queda sin nombre si alguien lo manda abrir sin decir cuál', () => {
    expect(pedir({ ...conPalabras('cat'), fase: 'abrir' })).toEqual({
      tipo: 'open',
      archivo: '',
      para: 'leer',
    });
  });

  it('no sirve de nada a quien no lee', () => {
    expect(conPalabras('echo notas.txt').archivo).toBeNull();
    expect(pedir(conPalabras('ls notas.txt'))).toEqual({ tipo: 'readdir' });
  });
});

it('lo que no cabe se queda por escribir', () => {
  const programa = alLeer(conPalabras('cat'), ['1', '2', '3']);
  expect(pedir(alEscribir(programa, 2))).toEqual({ tipo: 'write', fd: 1, lineas: ['3'] });
});
