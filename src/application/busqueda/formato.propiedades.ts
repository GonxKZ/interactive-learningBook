import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { codificarNombrados, decodificarNombrados } from './formato.ts';
import type { Nombrado } from './nombrados.ts';

/** Textos con todo lo que puede romper un formato: comillas, barras, saltos de línea, tildes, «». */
const texto = fc.string({ unit: fc.constantFrom(...Array.from('aáB "\\\n\t«»·#:/,ñ€0')), maxLength: 12 });

const listaDeNombrados = fc
  .uniqueArray(fc.tuple(fc.constantFrom(...CLASES_DE_ELEMENTO), fc.string({ minLength: 1, maxLength: 8 })), {
    selector: ([clase, id]) => `${clase}:${id}`,
    maxLength: 12,
  })
  .chain((claves) =>
    fc.tuple(
      ...claves.map(([clase, id]) =>
        fc
          .record({
            titulo: texto,
            contexto: texto,
            alias: fc.array(texto, { maxLength: 3 }),
            datos: fc.array(texto, { maxLength: 3 }),
            explica: fc.subarray(claves.map(([suya, suyo]): Elemento => `${suya}:${suyo}`)),
          })
          .map((resto): Nombrado => ({ elemento: `${clase}:${id}`, ...resto })),
      ),
    ),
  );

describe('leyes del formato', () => {
  test.prop([listaDeNombrados])('lo que se escribe se lee igual, en el mismo orden', (nombrados) => {
    expect(decodificarNombrados(codificarNombrados(nombrados))).toEqual(nombrados);
  });
});
