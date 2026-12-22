import { describe, expect, it } from 'vitest';
import { balance, comparten, ejecutar, perdidos, rotura } from './maquina.ts';
import type { Estado } from './maquina.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';

const ENTORNO = { base: 0x555555559000, clave: 0x9d5a3c71e8b2460fn };
const correr = (...programa: Programa): readonly Estado[] => ejecutar(programa, ENTORNO);
const ultimo = (estados: readonly Estado[]): Estado => {
  const estado = estados.at(-1);
  if (estado === undefined) throw new Error('una ejecución tiene al menos el estado inicial');
  return estado;
};
const faltasDe = (estados: readonly Estado[]) =>
  estados.flatMap(({ paso, faltas }) => faltas.map(({ clase, bytes }) => [paso, clase, bytes]));
const salidaDe = (estados: readonly Estado[]): readonly string[] =>
  estados.flatMap(({ salida }) => (salida === null ? [] : [String.fromCharCode(...salida)]));

describe('un programa correcto', () => {
  const estados = correr(pedir('a', 24), copiar('a', 'hola'), imprimir('a'), liberar('a'));

  it('deja un estado por instrucción, además del inicial', () => {
    expect(estados.map(({ paso }) => paso)).toEqual([0, 1, 2, 3, 4]);
  });

  it('no comete faltas, imprime lo que escribió y libera lo que pidió', () => {
    expect(faltasDe(estados)).toEqual([]);
    expect(salidaDe(estados)).toEqual(['hola']);
    expect(ultimo(estados).objetos).toMatchObject([{ variable: 'a', bytes: 24, nace: 1, muere: 4 }]);
    expect(balance(estados)).toEqual({ falta: null, sintoma: null });
  });
});

/** A quién ha alcanzado cada instrucción sin ir con él: el paso, la variable con la que se pidió y los bytes. */
const ajenosDe = (estados: readonly Estado[]) =>
  estados.flatMap(({ paso, ajenos, objetos }) =>
    ajenos.map(({ objeto, bytes }) => [paso, objetos[objeto]?.variable, bytes]),
  );

describe('a quién alcanza una instrucción que no iba con él', () => {
  it('escribir de más llega al vecino cuando pasa de su cabecera', () => {
    const con = (letras: number) => correr(pedir('a', 24), pedir('b', 24), copiar('a', 'x'.repeat(letras)));
    // Entre los dos bloques hay ocho bytes de cabecera, y el último que se copia es el cero.
    expect(ajenosDe(con(31))).toEqual([]);
    expect(ajenosDe(con(32))).toEqual([[3, 'b', 1]]);
    expect(ajenosDe(con(70))).toEqual([[3, 'b', 24]]);
  });

  it('leer de más también', () => {
    const estados = correr(
      pedir('a', 24),
      pedir('b', 24),
      copiar('b', 'secreto'),
      copiar('a', 'x'.repeat(32)),
      copiar('b', 'secreto'),
      imprimir('a'),
    );
    expect(ajenosDe(estados)).toEqual([
      [4, 'b', 1],
      [6, 'b', 8],
    ]);
  });

  it('por un puntero colgante se llega al dueño nuevo, para escribir, para leer y para quitárselo', () => {
    const hasta = [pedir('a', 24), liberar('a'), pedir('b', 24), copiar('b', 'hola')];
    expect(ajenosDe(correr(...hasta, copiar('a', 'zas')))).toEqual([[5, 'b', 4]]);
    expect(ajenosDe(correr(...hasta, imprimir('a')))).toEqual([[5, 'b', 5]]);
    expect(ajenosDe(correr(...hasta, liberar('a')))).toEqual([[5, 'b', 24]]);
  });

  it('si glibc para el programa antes de liberar, nadie se queda sin su bloque', () => {
    const estados = correr(pedir('a', 24), liberar('a'), liberar('a'));
    expect(ultimo(estados).fin).toMatchObject({ clase: 'aborta' });
    expect(ajenosDe(estados)).toEqual([]);
  });

  it('un bloque que se entrega por segunda vez alcanza al que ya lo tenía', () => {
    const estados = correr(pedir('a', 24), liberar('a'), pedir('b', 24), liberar('a'), pedir('c', 24));
    expect(ajenosDe(estados)).toEqual([
      [4, 'b', 24],
      [5, 'b', 24],
    ]);
  });
});

describe('desde cuándo no vale lo que diga C', () => {
  it('desde la primera falta', () => {
    const estados = correr(
      pedir('a', 8),
      copiar('a', 'x'.repeat(8)),
      copiar('a', 'y'.repeat(9)),
      liberar('a'),
    );
    expect(rotura(estados)).toBe(2);
    expect(rotura(estados.slice(0, 2))).toBeNull();
  });

  it('leer lo que nadie ha escrito no cuenta, porque un char admite cualquier valor', () => {
    const estados = correr(pedir('a', 8), imprimir('a'));
    expect(faltasDe(estados)).toEqual([[2, 'lee-sin-escribir', 1]]);
    expect(rotura(estados)).toBeNull();
  });
});

describe('el apodo que no cabe', () => {
  const programa = (apodo: string): Programa => [
    pedir('apodo', 24),
    pedir('lema', 24),
    copiar('apodo', apodo),
    copiar('lema', 'Siempre a tope'),
    liberar('lema'),
    liberar('apodo'),
  ];

  it('comete la falta al copiar, y glibc se entera dos instrucciones después', () => {
    const estados = ejecutar(programa('Reina de los Siete Mares'), ENTORNO);
    expect(faltasDe(estados)).toEqual([[3, 'escribe-fuera', 1]]);
    expect(balance(estados)).toEqual({ falta: 3, sintoma: 5 });
    expect(ultimo(estados)).toMatchObject({
      paso: 5,
      fin: { clase: 'aborta', mensaje: 'free(): invalid size' },
    });
  });

  it('con una letra más comete la misma falta y glibc no se entera', () => {
    const estados = ejecutar(programa('Reinas de los Siete Mares'), ENTORNO);
    expect(faltasDe(estados)).toEqual([[3, 'escribe-fuera', 2]]);
    expect(balance(estados)).toEqual({ falta: 3, sintoma: null });
  });
});

describe('usar un bloque liberado', () => {
  it('leerlo cuando ya es de otro enseña los datos del otro', () => {
    const estados = correr(
      pedir('a', 24),
      copiar('a', 'hola'),
      liberar('a'),
      pedir('b', 24),
      copiar('b', 'abracadabra'),
      imprimir('a'),
    );
    expect(salidaDe(estados)).toEqual(['abracadabra']);
    expect(faltasDe(estados)).toEqual([[6, 'lee-tarde', 12]]);
  });

  it('escribir en él cambia los datos del otro sin que el otro cometa ninguna falta', () => {
    const estados = correr(
      pedir('a', 24),
      liberar('a'),
      pedir('b', 24),
      copiar('b', 'abracadabra'),
      copiar('a', 'zas'),
      imprimir('b'),
    );
    expect(salidaDe(estados)).toEqual(['zas']);
    expect(faltasDe(estados)).toEqual([[5, 'escribe-tarde', 4]]);
  });

  it('copiar la dirección después de liberar ya es una falta', () => {
    const estados = correr(pedir('a', 24), liberar('a'), apuntar('b', 'a'));
    expect(faltasDe(estados)).toEqual([[3, 'copia-un-colgante', 0]]);
  });

  it('una segunda copia hecha a tiempo cuelga igual que la primera', () => {
    const estados = correr(
      pedir('a', 24),
      copiar('a', 'x'),
      apuntar('b', 'a'),
      liberar('a'),
      copiar('b', 'y'),
    );
    expect(faltasDe(estados)).toEqual([[5, 'escribe-tarde', 2]]);
  });
});

describe('liberar dos veces', () => {
  it('cuando el bloque ya es de otro, acaba con dos dueños y sin aviso', () => {
    const estados = correr(
      pedir('nota', 24),
      liberar('nota'),
      pedir('clave', 24),
      copiar('clave', 'abracadabra'),
      liberar('nota'),
      pedir('chiste', 24),
      copiar('chiste', 'van dos y se cae'),
      imprimir('clave'),
    );
    expect(faltasDe(estados)).toEqual([[5, 'libera-otra-vez', 0]]);
    expect(salidaDe(estados)).toEqual(['van dos y se cae']);
    expect(comparten(ultimo(estados)).map((par) => par.map(({ variable }) => variable))).toEqual([
      ['clave', 'chiste'],
    ]);
  });

  it('dos bloques vecinos no se comparten', () => {
    expect(comparten(ultimo(correr(pedir('a', 24), pedir('b', 24))))).toEqual([]);
  });
});

describe('leer lo que nadie ha escrito', () => {
  it('enseña lo que dejó el dueño anterior y cuenta los bytes sin escribir', () => {
    const estados = correr(
      pedir('a', 40),
      copiar('a', 'usuario: ana, clave: abracadabra'),
      liberar('a'),
      pedir('b', 40),
      copiar('b', 'nada en estos 16'),
      imprimir('b'),
      copiar('b', 'dieciséis bytes'),
    );
    expect(salidaDe(estados)).toEqual(['nada en estos 16']);
    expect(faltasDe(estados)).toEqual([]);
  });

  it('un bloque nuevo sin escribir da una falta aunque salga vacío', () => {
    const estados = correr(pedir('a', 24), imprimir('a'));
    expect(salidaDe(estados)).toEqual(['']);
    expect(faltasDe(estados)).toEqual([[2, 'lee-sin-escribir', 1]]);
  });

  it('un puntero al que nadie ha dado valor para la ejecución', () => {
    const estados = correr(copiar('a', 'hola'), pedir('b', 24));
    expect(faltasDe(estados)).toEqual([[1, 'usa-sin-valor', 0]]);
    expect(ultimo(estados)).toMatchObject({ paso: 1, fin: { clase: 'fuera-del-modelo' } });
  });
});

describe('leer de más', () => {
  it('sigue por el bloque vecino hasta encontrar un cero', () => {
    const estados = correr(
      pedir('a', 24),
      pedir('b', 24),
      copiar('b', 'secreto'),
      copiar('a', `${'x'.repeat(24)}!`),
      imprimir('a'),
    );
    expect(faltasDe(estados)).toEqual([
      [4, 'escribe-fuera', 2],
      [5, 'lee-fuera', 2],
    ]);
  });
});

describe('las fugas', () => {
  it('un bloque se pierde cuando el último puntero que llevaba a él cambia de valor', () => {
    const estados = correr(pedir('a', 24), apuntar('b', 'a'), pedir('a', 40), pedir('b', 40));
    expect(estados.map((estado) => perdidos(estado).map(({ nace }) => nace))).toEqual([[], [], [], [], [1]]);
  });

  it('uno liberado no está perdido', () => {
    expect(perdidos(ultimo(correr(pedir('a', 24), liberar('a'), pedir('a', 24))))).toEqual([]);
  });
});
