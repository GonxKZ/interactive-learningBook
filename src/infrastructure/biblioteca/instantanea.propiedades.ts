/**
 * Leyes de la instantánea: lo que se escribe se lee igual sea cual sea el texto, no depende del orden de
 * los maestros, cualquier cambio a mano rompe el sello y los documentos de origen nunca llevan autores ni
 * dirección.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { DATOS, ORIGEN } from '#dominio/hipergrafo/_pruebas/datos.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { MAESTROS } from './_pruebas/repositorio.ts';
import { escribirInstantanea, leerInstantanea, proyectar, SELLO } from './instantanea.ts';

/** Cualquier carácter, también saltos de línea, comillas, barras, U+2028 y sustitutos sueltos. */
const caracter = fc.oneof(
  fc.string({ unit: 'binary', minLength: 1, maxLength: 1 }),
  fc.constantFrom('\n', '\r', '"', '\\', ' ', ' ', '﻿', '\0'),
  fc.integer({ min: 0xd800, max: 0xdfff }).map((codigo) => String.fromCharCode(codigo)),
);
const texto = fc.array(caracter, { minLength: 1, maxLength: 30 }).map((partes) => partes.join(''));

/** Los datos de juguete con sus textos cambiados por textos cualesquiera. */
const datos = fc
  .record({
    titulos: fc.array(texto, { minLength: DATOS.obras.length, maxLength: DATOS.obras.length }),
    resumen: texto,
    autor: texto,
    hito: texto,
    porQue: texto,
    tema: texto,
    ruta: texto,
    carpeta: texto,
  })
  .map(({ titulos, resumen, autor, hito, porQue, tema, ruta, carpeta }): DatosOriginales => ({
    obras: DATOS.obras.map((obra, i) => ({
      ...obra,
      title: titulos[i] ?? obra.title,
      web_ready_summary: resumen,
      authors: obra.access_group === 'user_original_source' ? [] : [autor],
    })),
    hitos: DATOS.hitos.map((h) => ({ ...h, mechanism_or_pattern: hito })),
    aristas: DATOS.aristas.map((a) => ({ ...a, rationale: porQue })),
    hiperaristas: DATOS.hiperaristas.map((he) => ({ ...he, theme: tema })),
    rutas: DATOS.rutas.map((r) => ({ ...r, description: ruta })),
    carpetas: DATOS.carpetas.map((c) => ({ ...c, description: carpeta })),
  }));

const barajar = <T>(lista: readonly T[]) =>
  fc.shuffledSubarray([...lista], { minLength: lista.length, maxLength: lista.length });

/** Los mismos datos y los maestros que los traen en otro orden. */
const desordenados = datos.chain((d) =>
  fc.record({
    d: fc.constant(d),
    catalogo: fc.record({ items: barajar(d.obras) }),
    grafo: fc.record({
      milestones: barajar(d.hitos),
      edges: barajar(d.aristas),
      hyperedges: barajar(d.hiperaristas),
      reading_tracks: barajar(d.rutas),
      folders: barajar(d.carpetas),
    }),
  }),
);

const GRAFO_VACIO = { milestones: [], edges: [], hyperedges: [], reading_tracks: [], folders: [] };

describe('leyes de la instantánea', () => {
  test.prop([datos])('lo que se escribe se lee igual', (d) => {
    const leida = leerInstantanea(escribirInstantanea(d, MAESTROS));
    expect(leida.ok ? leida.valor.datos : leida.problemas).toEqual(d);
  });

  test.prop([desordenados])('no depende del orden de los maestros', ({ d, catalogo, grafo }) => {
    expect(escribirInstantanea(proyectar(catalogo, grafo), MAESTROS)).toEqual(
      escribirInstantanea(d, MAESTROS),
    );
  });

  test.prop([datos, fc.nat(), fc.nat(), caracter])(
    'cualquier cambio a mano en un archivo rompe el sello',
    (d, cual, donde, nuevo) => {
      const archivos = new Map(escribirInstantanea(d, MAESTROS));
      const nombres = [...archivos.keys()].filter((nombre) => nombre !== SELLO);
      const nombre = nombres[cual % nombres.length] ?? '';
      const contenido = archivos.get(nombre) ?? '';
      const i = donde % contenido.length;
      const cambiado = `${contenido.slice(0, i)}${nuevo}${contenido.slice(i + 1)}`;
      fc.pre(cambiado !== contenido);
      archivos.set(nombre, cambiado);
      const leida = leerInstantanea(archivos);
      expect(leida.ok ? [] : leida.problemas).toContain(
        `datos/instantanea/${nombre} no coincide con su sello: se ha cambiado a mano. Se regenera con «pnpm instantanea», que lee los maestros.`,
      );
    },
  );

  test.prop([fc.array(texto, { maxLength: 3 }), texto])(
    'un documento de origen se publica sin autores ni dirección, y nada más cambia',
    (autores, url) => {
      const { obras } = proyectar(
        { items: [{ ...ORIGEN, authors: autores, canonical_url: url }] },
        GRAFO_VACIO,
      );
      expect(obras).toEqual([ORIGEN]);
    },
  );
});
