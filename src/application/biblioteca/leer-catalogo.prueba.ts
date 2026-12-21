import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { bibliotecaArbitraria } from './_pruebas/arbitrarias.ts';
import { SEIS_OBRAS } from './_pruebas/catalogos.ts';
import { compactar } from './catalogo.ts';
import { leerCatalogo } from './leer-catalogo.ts';

const comoLlega = (valor: unknown): unknown => JSON.parse(JSON.stringify(valor));

/** La misma lista con otra cosa en el último lugar. */
const conUna = (lista: readonly unknown[], otra: unknown): readonly unknown[] => [
  ...lista.slice(0, -1),
  otra,
];

describe('leer el catálogo compacto que llega por la red', () => {
  it('acepta el que sale de compactar, tal cual', () => {
    expect(leerCatalogo(comoLlega(SEIS_OBRAS))).toEqual(SEIS_OBRAS);
  });

  test.prop([bibliotecaArbitraria])('acepta cualquier catálogo compactado y lo deja igual', (biblioteca) => {
    const compacto = compactar(biblioteca);
    expect(leerCatalogo(comoLlega(compacto))).toEqual(compacto);
  });

  it('rechaza lo que no tiene la forma, sin fallar', () => {
    const malos: unknown[] = [
      null,
      42,
      'catálogo',
      [],
      {},
      { ...SEIS_OBRAS, anios: { desde: 1936 } },
      { ...SEIS_OBRAS, opciones: { ...SEIS_OBRAS.opciones, tema: [{ clave: 1, etiqueta: 'x' }] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[0, 6]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[-1]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[0.5]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, ruta: [[0]] } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, titulos: ['solo uno'] } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, autores: SEIS_OBRAS.obras.autores.map(() => 'Ada') } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, carpetas: [0, 0, 1, 1, 2, 9] } },
      {
        ...SEIS_OBRAS,
        obras: { ...SEIS_OBRAS.obras, aniosOriginales: [1936, 1978, 1991, 2020, 1994, '2007'] },
      },
    ];
    for (const malo of malos) expect(leerCatalogo(comoLlega(malo))).toBeNull();
  });

  // En cada caso solo hay una cosa mal: todo lo demás encaja, y aun así se rechaza.
  const { opciones, miembros, obras } = SEIS_OBRAS;
  it.each([
    [
      'una clave que no es texto',
      { opciones: { ...opciones, nivel: conUna(opciones.nivel, { clave: 7, etiqueta: 'x' }) } },
    ],
    [
      'una etiqueta que no es texto',
      { opciones: { ...opciones, nivel: conUna(opciones.nivel, { clave: 'x', etiqueta: 7 }) } },
    ],
    [
      'una opción que no es un objeto',
      { opciones: { ...opciones, nivel: conUna(opciones.nivel, 'avanzado') } },
    ],
    [
      'una posición detrás de la última obra',
      { miembros: { ...miembros, nivel: conUna(miembros.nivel, [6]) } },
    ],
    ['una posición negativa', { miembros: { ...miembros, nivel: conUna(miembros.nivel, [-1]) } }],
    ['una posición que no es entera', { miembros: { ...miembros, nivel: conUna(miembros.nivel, [0.5]) } }],
    [
      'un grupo de obras que no es una lista',
      { miembros: { ...miembros, nivel: conUna(miembros.nivel, 3) } },
    ],
    ['una carpeta detrás de la última', { obras: { ...obras, carpetas: conUna(obras.carpetas, 4) } }],
    ['una carpeta negativa', { obras: { ...obras, carpetas: conUna(obras.carpetas, -1) } }],
    ['un título que no es texto', { obras: { ...obras, titulos: conUna(obras.titulos, 7) } }],
    ['un autor que no es texto', { obras: { ...obras, autores: conUna(obras.autores, [7]) } }],
    ['una obra de más en una sola lista', { obras: { ...obras, anios: [...obras.anios, 2000] } }],
    ['un año que falta en el intervalo', { anios: { desde: 1936, hasta: null } }],
  ])('rechaza %s', (_, cambio) => {
    expect(leerCatalogo(comoLlega({ ...SEIS_OBRAS, ...cambio }))).toBeNull();
  });

  test.prop([fc.jsonValue()])('cualquier JSON se lee sin fallar', (valor) => {
    expect(() => leerCatalogo(valor)).not.toThrow();
  });
});
