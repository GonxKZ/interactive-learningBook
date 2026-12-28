/** El archivo de la lámina es el que escribe el programa del capítulo, byte a byte, y se lee como dice la norma. */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BINARIO,
  CABECERA,
  EL_DE_ARRIBA,
  INDICES,
  MARCO_DEL_BINARIO,
  MARCO_DEL_JSON,
  PASO,
  TEXTO,
  TRIANGULOS,
  VERTICES,
} from '#contenido/laminas/lam-formato-glb/archivo.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-formato-glb/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import resultados from '../../ejemplos/dibujar-menos/glb/resultados.json';

const salidaDe = (paso: string): string => resultados.pasos.find(({ id }) => id === paso)?.salida ?? '';
const ARCHIVO = Uint8Array.from([
  ...CABECERA,
  ...MARCO_DEL_JSON,
  ...new TextEncoder().encode(TEXTO),
  ...MARCO_DEL_BINARIO,
  ...BINARIO,
]);
/** De lo que hay en el texto, lo que hace falta para llegar a los bytes. */
const descripcion = z.object({
  meshes: z.array(
    z.object({
      primitives: z.array(z.object({ indices: z.number(), attributes: z.record(z.string(), z.number()) })),
    }),
  ),
  accessors: z.array(z.object({ bufferView: z.number(), byteOffset: z.number().optional() })),
  bufferViews: z.array(z.object({ byteOffset: z.number().optional(), byteStride: z.number().optional() })),
});
const vista = new DataView(ARCHIVO.buffer);
const nombre = (desde: number): string => String.fromCharCode(...ARCHIVO.slice(desde, desde + 4));

describe('el archivo', () => {
  it('es el del programa, en todos los renglones que enseña el capítulo', () => {
    const renglones = [...salidaDe('bytes').matchAll(/^([0-9a-f]{8}): ((?:[0-9a-f]{2,4} )+)/gm)];
    expect(renglones.length).toBeGreaterThan(10);
    for (const [, donde = '', bytes = ''] of renglones) {
      const desde = Number.parseInt(donde, 16);
      const suyos = (bytes.replaceAll(' ', '').match(/../g) ?? []).map((byte) => Number.parseInt(byte, 16));
      expect([...ARCHIVO.slice(desde, desde + suyos.length)]).toEqual(suyos);
    }
  });

  it('mide lo que dice su cabecera, y cada trozo, lo que dice su marco', () => {
    expect([nombre(0), vista.getUint32(4, true), vista.getUint32(8, true)]).toEqual([
      'glTF',
      2,
      ARCHIVO.length,
    ]);
    expect([vista.getUint32(12, true), nombre(16)]).toEqual([TEXTO.length, 'JSON']);
    const binario = 20 + TEXTO.length;
    expect([vista.getUint32(binario, true), nombre(binario + 4)]).toEqual([BINARIO.length, 'BIN\0']);
    expect(TEXTO.length % 4).toBe(0);
  });

  it('siguiendo las listas del texto se llega a los vértices y a los índices de la lámina', () => {
    const { meshes, accessors, bufferViews } = descripcion.parse(JSON.parse(TEXTO));
    const primitiva = meshes[0]?.primitives[0];
    const enElTrozo = (cual: number | undefined, elemento: number): number => {
      const lista = accessors[cual ?? -1];
      const tramo = bufferViews[lista?.bufferView ?? -1];
      return (tramo?.byteOffset ?? 0) + (lista?.byteOffset ?? 0) + elemento * (tramo?.byteStride ?? 2);
    };
    const datos = new DataView(Uint8Array.from(BINARIO).buffer);
    const posicion = primitiva?.attributes['POSITION'];
    expect(
      VERTICES.map((_, cual) => {
        const byte = enElTrozo(posicion, cual);
        return { x: datos.getFloat32(byte, true), y: datos.getFloat32(byte + 4, true) };
      }),
    ).toEqual(VERTICES);
    expect(TRIANGULOS.flat()).toEqual(
      Array.from({ length: INDICES / 2 }, (_, i) => datos.getUint16(enElTrozo(primitiva?.indices, i), true)),
    );
    expect(bufferViews[1]?.byteStride).toBe(PASO);
  });
});

describe('la mesa', () => {
  const enElPaso = (paso: number): readonly Solido[] =>
    montaje(estadoDelPaso('hasta-un-vertice', paso - 1)).solidos;
  const escrito = (solidos: readonly Solido[], cuales: RegExp): readonly string[] =>
    solidos
      .filter(({ id }) => cuales.test(id))
      .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

  it('tiene un dado por cada byte que no es texto', () => {
    const { solidos } = montaje(REPOSO);
    const dados = solidos.filter(({ id }) => /^(?:cabecera|marco|marco-binario|binario)\/\d+$/.test(id));
    expect(dados).toHaveLength(ARCHIVO.length - TEXTO.length);
  });

  it('dice en qué byte está la x, y es la que lee el programa', () => {
    const [, byte = '', bytes = ''] =
      /está en el byte (\d+) del archivo: ((?:[0-9a-f]{2} ?){4})/.exec(salidaDe('vertice')) ?? [];
    const final = enElPaso(6);
    expect(escrito(final, /^byte$/)).toEqual(['byte', byte]);
    expect(escrito(final, /^binario\//)).toEqual(bytes.trim().split(' '));
    expect(escrito(final, /^x$/)).toEqual([String(VERTICES[EL_DE_ARRIBA]?.x).replace('.', ',')]);
    expect(vista.getFloat32(Number(byte), true)).toBe(VERTICES[EL_DE_ARRIBA]?.x);
  });

  it('hasta llegar allí no se lee ningún byte de los vértices', () => {
    for (const paso of [1, 2, 3, 4, 5]) {
      expect(escrito(enElPaso(paso), /^binario\//)).toEqual([]);
      expect(escrito(enElPaso(paso), /^byte$/)).toEqual(['byte', '¿?']);
    }
    // El texto tampoco, hasta saber cuánto mide.
    expect(escrito(enElPaso(2), /^texto\//)).toEqual([]);
    expect(escrito(enElPaso(3), /^texto\//).length).toBeGreaterThan(0);
  });
});
