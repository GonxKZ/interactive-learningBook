import { describe, expect, it } from 'vitest';
import type { Bloque, Pieza } from './documento.ts';
import { leer } from './lectura.ts';

/** Un párrafo con estas piezas, puestas una detrás de otra a partir de la posición 100. */
function parrafo(...piezas: readonly (string | Omit<Pieza, 'inicio'>)[]): Bloque {
  let inicio = 100;
  const colocadas = piezas.map((pieza) => {
    const completa: Pieza =
      typeof pieza === 'string' ? { clase: 'texto', texto: pieza, inicio } : { ...pieza, inicio };
    inicio += completa.texto.length;
    return completa;
  });
  return { clase: 'parrafo', piezas: colocadas, inicio: 100, fin: inicio };
}

describe('lectura de un bloque', () => {
  it('junta las piezas tal como se ven', () => {
    const lectura = leer(parrafo('El tipo ', { clase: 'codigo', texto: 'int' }, ' ocupa ', '4 bytes.'));
    expect(lectura.original).toBe('El tipo int ocupa 4 bytes.');
  });

  it('tapa con espacios el código, las fórmulas y las direcciones sin cambiar ninguna posición', () => {
    const lectura = leer(
      parrafo(
        'Con ',
        { clase: 'codigo', texto: 'a--b' },
        ' y ',
        { clase: 'formula', texto: 'x^2' },
        ' en ',
        { clase: 'direccion', texto: 'https://ejemplo.org/a--b' },
        '.',
      ),
    );
    expect(lectura.texto).toBe(`Con ${' '.repeat(4)} y ${' '.repeat(3)} en ${' '.repeat(24)}.`);
  });

  it('tapa también las direcciones escritas dentro de la prosa', () => {
    const lectura = leer(parrafo('Está en https://es.wikipedia.org/wiki/Puntero y en www.rae.es; mira ahí.'));
    expect(lectura.texto).toBe(`Está en ${' '.repeat(37)} y en ${' '.repeat(10)}; mira ahí.`);
    expect(lectura.direcciones.map(({ inicio, fin }) => lectura.original.slice(inicio, fin))).toEqual([
      'https://es.wikipedia.org/wiki/Puntero',
      'www.rae.es',
    ]);
  });

  it('las direcciones que van como código no cuentan como direcciones del texto', () => {
    const lectura = leer(parrafo('Lee ', { clase: 'codigo', texto: 'https://x.org' }, ' y sigue.'));
    expect(lectura.direcciones).toEqual([]);
  });

  it('en la voz del autor tapa además lo que va entre comillas, con sus comillas', () => {
    const lectura = leer(parrafo('Lo llamó «el gran “salto”» y dijo "basta". Después, ‘nada’.'));
    expect(lectura.texto).toBe(lectura.original);
    expect(lectura.voz).toBe(
      `Lo llamó ${' '.repeat(17)} y dijo ${' '.repeat(7)}. Después, ${' '.repeat(6)}.`,
    );
  });

  it('respeta las comillas anidadas del mismo tipo', () => {
    expect(leer(parrafo('Dijo «la «clave» era otra» y siguió.')).voz).toBe(
      `Dijo ${' '.repeat(21)} y siguió.`,
    );
  });

  it('no tapa nada cuando unas comillas no se cierran', () => {
    expect(leer(parrafo('Empieza «y no acaba.')).voz).toBe('Empieza «y no acaba.');
    expect(leer(parrafo('Uno " suelto.')).voz).toBe('Uno " suelto.');
  });

  it('un apóstrofo dentro de unas comillas simples no las cierra', () => {
    expect(leer(parrafo("Dijo 'el d'Alembert' y siguió.")).voz).toBe(`Dijo ${' '.repeat(15)} y siguió.`);
  });

  it('no confunde un apóstrofo con una comilla simple', () => {
    expect(leer(parrafo("Según O'Reilly y d'Alembert, 'sí' vale.")).voz).toBe(
      `Según O'Reilly y d'Alembert, ${' '.repeat(4)} vale.`,
    );
  });

  it('sabe en qué tramos hay negrita, en cuáles cursiva y cuáles abren una ficha', () => {
    const lectura = leer(
      parrafo(
        'Un ',
        { clase: 'texto', texto: 'término', negrita: true },
        { clase: 'texto', texto: ' clave', negrita: true },
        ' y una ',
        { clase: 'texto', texto: 'palabra', cursiva: true },
        ' o ',
        { clase: 'texto', texto: 'ficha', enlazada: true },
        '.',
      ),
    );
    expect(lectura.enlazados).toEqual([{ inicio: 33, fin: 38 }]);
    expect(lectura.negritas).toEqual([{ inicio: 3, fin: 16 }]);
    expect(lectura.cursivas).toEqual([{ inicio: 23, fin: 30 }]);
  });

  it('devuelve la posición en el archivo de cada carácter, aunque las piezas no estén seguidas', () => {
    const bloque: Bloque = {
      clase: 'parrafo',
      piezas: [
        { clase: 'texto', texto: 'Hola ', inicio: 10 },
        { clase: 'texto', texto: 'mundo', inicio: 40 },
      ],
      inicio: 8,
      fin: 47,
    };
    const lectura = leer(bloque);
    expect([0, 4, 5, 9].map((indice) => lectura.enArchivo(indice))).toEqual([10, 14, 40, 44]);
    expect(lectura.finEnArchivo(5)).toBe(15);
    expect(lectura.finEnArchivo(10)).toBe(45);
  });

  it('un bloque sin piezas se lee vacío y sus posiciones caen en el propio bloque', () => {
    const lectura = leer({ clase: 'separador', piezas: [], inicio: 7, fin: 10 });
    expect(lectura.original).toBe('');
    expect(lectura.enArchivo(0)).toBe(7);
    expect(lectura.finEnArchivo(0)).toBe(10);
  });
});
