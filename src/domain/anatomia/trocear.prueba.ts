import { describe, expect, it } from 'vitest';
import type { Tramo } from '../evidencia/evidencia.ts';
import { pieza } from './_pruebas/nucleo.ts';
import type { Pieza } from './anatomia.ts';
import { llavesDe, trocear } from './trocear.ts';
import type { Trozo } from './trocear.ts';

const tramo = (linea: number, columna: number, lineaFinal: number, columnaFinal: number): Tramo => ({
  linea,
  columna,
  lineaFinal,
  columnaFinal,
});

/** El árbol escrito en una línea: cada pieza, con su nombre y lo que lleva dentro. */
const escribir = (texto: string, trozos: readonly Trozo[]): string =>
  trozos
    .map((trozo) => {
      if (trozo.clase === 'texto') return texto.slice(trozo.desde, trozo.hasta);
      return `‹${trozo.id}${trozo.repetida ? '*' : ''}:${escribir(texto, trozo.dentro)}›`;
    })
    .join('');

const TEXTO = 'si (a < b) {\n  a = b;\n}\n';

function partir(piezas: readonly Pieza[], tramos: Readonly<Record<string, readonly [Tramo, ...Tramo[]]>>) {
  const { trozos, defectos } = trocear({ texto: TEXTO, piezas, tramos });
  return { arbol: escribir(TEXTO, trozos), defectos, llaves: llavesDe(trozos) };
}

const SI = pieza('si');
const PREGUNTA = pieza('si/pregunta', 'si');

describe('trocear', () => {
  it('mete cada pieza en su madre y deja suelto lo que no es de ninguna', () => {
    const { arbol, defectos } = partir([SI, PREGUNTA, pieza('si/pregunta/a', 'si/pregunta')], {
      si: [tramo(1, 1, 3, 2)],
      'si/pregunta': [tramo(1, 4, 1, 11)],
      'si/pregunta/a': [tramo(1, 5, 1, 6)],
    });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('‹si:si ‹si/pregunta:(‹si/pregunta/a:a› < b)› {\n  a = b;\n}›\n');
  });

  it('el orden en que se declaran las piezas da igual', () => {
    const { arbol } = partir([PREGUNTA, SI], {
      'si/pregunta': [tramo(1, 4, 1, 11)],
      si: [tramo(1, 1, 3, 2)],
    });
    expect(arbol).toBe('‹si:si ‹si/pregunta:(a < b)› {\n  a = b;\n}›\n');
  });

  it('una pieza que sale varias veces se marca en todas, y desde la segunda está repetida', () => {
    const { arbol, defectos } = partir([pieza('b')], { b: [tramo(1, 9, 1, 10), tramo(2, 7, 2, 8)] });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('si (a < ‹b:b›) {\n  a = ‹b*:b›;\n}\n');
  });

  it('si la hija ocupa lo mismo que su madre, va dentro', () => {
    const { arbol, defectos } = partir([PREGUNTA, SI], {
      'si/pregunta': [tramo(1, 1, 1, 3)],
      si: [tramo(1, 1, 1, 3)],
    });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('‹si:‹si/pregunta:si›› (a < b) {\n  a = b;\n}\n');
  });

  it('un tramo puede acabar al final de su línea y otro empezar en la siguiente', () => {
    const { arbol, defectos } = partir([pieza('una'), pieza('dos')], {
      una: [tramo(1, 1, 1, 13)],
      dos: [tramo(2, 1, 2, 9)],
    });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('‹una:si (a < b) {›\n‹dos:  a = b;›\n}\n');
  });

  it('avisa de una pieza sin sitio y de un sitio sin pieza', () => {
    const { defectos } = partir([SI], { no: [tramo(1, 1, 1, 3)] });
    expect(defectos).toEqual([
      'Hay un tramo para «no», que no es ninguna pieza',
      '«si» no dice dónde está en el texto',
    ]);
  });

  it.each([
    ['una línea que no hay', tramo(9, 1, 9, 2), 9],
    ['la línea cero', tramo(0, 1, 1, 2), 0],
    ['la columna cero', tramo(1, 0, 1, 3), 1],
    ['más allá del final de la línea', tramo(2, 1, 2, 10), 2],
    ['un tramo vacío', tramo(1, 3, 1, 3), 1],
    ['un tramo del revés', tramo(2, 3, 1, 1), 2],
  ])('avisa de %s', (_, malo, linea) => {
    const { arbol, defectos } = partir([SI], { si: [malo] });
    expect(defectos).toEqual([`«si» señala un sitio que no está en el texto (línea ${linea})`]);
    expect(arbol).toBe(TEXTO);
  });

  it('avisa de dos piezas que se cruzan', () => {
    const { defectos } = partir([pieza('una'), pieza('dos')], {
      una: [tramo(1, 1, 1, 6)],
      dos: [tramo(1, 4, 1, 11)],
    });
    expect(defectos).toEqual(['«una» y «dos» se cruzan en la línea 1']);
  });

  it('una pieza puede salir dentro de otra que no es su madre', () => {
    const { arbol, defectos } = partir([SI, PREGUNTA, pieza('a')], {
      si: [tramo(1, 1, 3, 2)],
      'si/pregunta': [tramo(1, 4, 1, 11)],
      a: [tramo(1, 5, 1, 6), tramo(2, 3, 2, 4)],
    });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('‹si:si ‹si/pregunta:(‹a:a› < b)› {\n  ‹a*:a› = b;\n}›\n');
  });

  it('entre la madre y su parte puede haber otra pieza', () => {
    const { arbol, defectos } = partir([SI, pieza('si/a', 'si'), pieza('parentesis')], {
      si: [tramo(1, 1, 3, 2)],
      'si/a': [tramo(1, 5, 1, 6)],
      parentesis: [tramo(1, 4, 1, 11)],
    });
    expect(defectos).toEqual([]);
    expect(arbol).toBe('‹si:si ‹parentesis:(‹si/a:a› < b)› {\n  a = b;\n}›\n');
  });

  it('la primera es la que antes se lee, se escriban como se escriban sus tramos', () => {
    const { arbol } = partir([pieza('b')], { b: [tramo(2, 7, 2, 8), tramo(1, 9, 1, 10)] });
    expect(arbol).toBe('si (a < ‹b:b›) {\n  a = ‹b*:b›;\n}\n');
  });

  it('a una parte le basta con estar una vez dentro de su madre', () => {
    const { defectos } = partir([PREGUNTA, SI], {
      si: [tramo(1, 1, 1, 11)],
      'si/pregunta': [tramo(1, 5, 1, 6), tramo(2, 3, 2, 4)],
    });
    expect(defectos).toEqual([]);
  });

  it('avisa de una parte que no está nunca dentro de su madre', () => {
    expect(
      partir([SI, PREGUNTA, pieza('otra')], {
        si: [tramo(1, 1, 1, 3)],
        otra: [tramo(2, 1, 2, 9)],
        'si/pregunta': [tramo(1, 4, 1, 11), tramo(2, 3, 2, 4)],
      }).defectos,
    ).toEqual(['«si/pregunta» no aparece nunca dentro de «si», que es su madre']);
  });

  it('de una parte que no está en el texto solo dice eso', () => {
    expect(partir([SI, PREGUNTA], { si: [tramo(1, 1, 1, 3)] }).defectos).toEqual([
      '«si/pregunta» no dice dónde está en el texto',
    ]);
  });
});

describe('llavesDe', () => {
  it('pone una llave a cada pieza de varias líneas enteras, y cuenta cuántas la contienen', () => {
    const { llaves } = partir([SI, pieza('si/cuerpo', 'si'), pieza('si/cuerpo/a', 'si/cuerpo')], {
      si: [tramo(1, 1, 3, 2)],
      'si/cuerpo': [tramo(2, 3, 3, 2)],
      'si/cuerpo/a': [tramo(2, 3, 2, 4)],
    });
    expect(llaves).toEqual([
      { id: 'si', desde: 1, hasta: 3, nivel: 0 },
      { id: 'si/cuerpo', desde: 2, hasta: 3, nivel: 1 },
    ]);
  });

  it('una pieza de una línea, o que empieza o acaba a media línea, no lleva llave', () => {
    const { llaves } = partir([pieza('una'), pieza('dos')], {
      una: [tramo(1, 1, 1, 13)],
      dos: [tramo(2, 7, 3, 2)],
    });
    expect(llaves).toEqual([]);
    expect(partir([SI], { si: [tramo(1, 1, 2, 5)] }).llaves).toEqual([]);
  });

  it('una pieza corta que contiene otra de varias líneas no cuenta como nivel', () => {
    const { llaves } = partir([SI, pieza('si/cuerpo', 'si')], {
      si: [tramo(1, 4, 3, 2)],
      'si/cuerpo': [tramo(2, 3, 3, 2)],
    });
    expect(llaves).toEqual([{ id: 'si/cuerpo', desde: 2, hasta: 3, nivel: 0 }]);
  });
});
