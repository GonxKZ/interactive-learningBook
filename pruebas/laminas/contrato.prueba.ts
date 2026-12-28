/**
 * Que toda lámina montada se pueda levantar y contar. Recorre cada paso de cada recorrido y dice qué le falta a cada
 * una. Lo que tiene que exportar un `montaje.ts` está en `src/domain/montaje/contrato.ts`.
 */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { defectosDelMontaje } from '#dominio/montaje/contrato.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});

const montadas = Object.entries(montajes).map(([ruta, modulo]) => ({
  id: ruta.split('/').at(-2) ?? ruta,
  modulo,
  lamina: laminas[ruta.replace('montaje.ts', 'lamina.ts')],
}));

/**
 * Los recorridos en los que no se mueve nada, uno a uno. Un programa no puede saber si el motivo que da la lámina es
 * bueno, así que quien añada otro tiene que escribirlo también aquí, donde se ve al revisar.
 */
const SIN_CAMBIO = [
  'lam-celda-dram/comparar',
  'lam-mesh-dos-paginas-en-una/leer-a-leo',
  'lam-organizacion-de-la-dram/bajar',
  'lam-que-ve-cada-detector/los-que-pasan',
];

describe('todas las láminas montadas cumplen su contrato', () => {
  test.each(montadas)('$id', ({ modulo, lamina }) => {
    expect(lamina, 'el montaje no tiene su `lamina.ts` al lado').toBeDefined();
    expect(defectosDelMontaje(modulo, lamina?.recorridos ?? [])).toEqual([]);
  });

  test('ninguna calla un recorrido sin que conste aquí', () => {
    const callados = montadas.flatMap(({ id, modulo: { SIN_CAMBIO: motivos } }) =>
      typeof motivos === 'object' && motivos !== null
        ? // Los de un paso suelto se leen en su lámina: ahí ocurre algo en los demás.
          Object.keys(motivos).flatMap((uno) => (uno.includes('/') ? [] : [`${id}/${uno}`]))
        : [],
    );
    expect(callados).toEqual(SIN_CAMBIO);
  });
});
