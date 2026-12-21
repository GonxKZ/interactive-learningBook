import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { indexarConexiones } from './conexiones.ts';
import type { Conexion, Elemento } from './conexiones.ts';
import { salidasDe, seccionesSinSalida, sentidoDe, SENTIDOS } from './sentidos.ts';

const ELEMENTOS: readonly Elemento[] = [
  'capitulo:fork',
  'capitulo:fork-dos',
  'capitulo:paginas',
  'seccion:fork#copia',
  'seccion:fork#tablas',
  'seccion:fork-dos#copia',
  'seccion:paginas#tabla',
  'termino:pagina',
  'termino:marco',
  'hito:ms-1962',
  'hito:ms-1974',
  'mito:8',
  'lamina:lam-tablas',
  'rayosx:rx-fork',
];

const MOTIVOS: readonly Conexion['motivo'][] = [
  'contiene',
  'menciona',
  'explica',
  'muestra',
  'narra',
  'requiere',
];

const conexion: fc.Arbitrary<Conexion> = fc
  .tuple(fc.constantFrom(...ELEMENTOS), fc.constantFrom(...ELEMENTOS), fc.constantFrom(...MOTIVOS))
  .map(([desde, hacia, motivo]) => ({ desde, hacia, motivo }));

const conexiones = fc.array(conexion, { maxLength: 30 });
const sentidoArb = fc.constantFrom(...SENTIDOS);

describe('leyes de los sentidos de lectura', () => {
  test.prop([conexiones, sentidoArb])(
    'todas las salidas van en el sentido pedido y ningún elemento sale dos veces',
    (lista, sentido) => {
      const indice = indexarConexiones([], lista);
      const { propias, delCapitulo, cercanas } = salidasDe(indice, 'fork#copia', sentido);
      const todas = [...propias, ...delCapitulo, ...cercanas];
      expect(new Set(todas).size).toBe(todas.length);
      for (const elemento of todas) expect(sentidoDe(elemento)).toBe(sentido);
    },
  );

  test.prop([conexiones, sentidoArb])(
    'lo que enlace un apartado de otro capítulo o un mito nunca entra como salida del capítulo',
    (lista, sentido) => {
      const base = indexarConexiones([], lista);
      const ampliado = indexarConexiones(
        [],
        [
          ...lista,
          { desde: 'capitulo:fork', hacia: 'seccion:fork-dos#copia', motivo: 'requiere' },
          { desde: 'seccion:fork-dos#copia', hacia: 'hito:ms-1999', motivo: 'narra' },
          { desde: 'seccion:fork-dos#copia', hacia: 'lamina:lam-ajena', motivo: 'muestra' },
          { desde: 'mito:8', hacia: 'hito:ms-1988', motivo: 'menciona' },
          { desde: 'mito:8', hacia: 'lamina:lam-mito', motivo: 'muestra' },
        ],
      );
      expect(salidasDe(ampliado, 'fork#copia', sentido).delCapitulo).toEqual(
        salidasDe(base, 'fork#copia', sentido).delCapitulo,
      );
    },
  );

  test.prop([conexiones])(
    'un apartado sale sin salida en un sentido justo cuando ni él ni su capítulo tienen salidas ahí',
    (lista) => {
      const indice = indexarConexiones([], lista);
      const sinSalida = seccionesSinSalida(indice, [{ id: 'fork#copia', titulo: 'Copia', nivel: 2 }]);
      for (const sentido of SENTIDOS) {
        const { propias, delCapitulo } = salidasDe(indice, 'fork#copia', sentido);
        const marcado = sinSalida.some((c) => c.seccion === 'fork#copia' && c.sentido === sentido);
        expect(marcado).toBe(propias.length === 0 && delCapitulo.length === 0);
      }
    },
  );
});
