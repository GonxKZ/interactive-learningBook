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
 * Los recorridos en los que no se mueve nada, y los pasos sueltos, uno a uno. Un programa no puede saber si el motivo que da
 * la lámina es bueno, así que quien añada otro tiene que escribirlo también aquí, donde se ve al revisar.
 */
const SIN_CAMBIO = [
  'lam-mesh-dos-paginas-en-una/leer-a-leo',
  'lam-organizacion-de-la-dram/bajar',
  'lam-organizacion-de-la-dram/leer-con-el-banco-cerrado/6',
  'lam-que-ve-cada-detector/los-que-pasan',
];
/** Las piezas en las que encenderse cuenta como que ocurra algo, porque su luz es el dato. Constan por lo mismo. */
const LA_LUZ_ES = [
  'lam-celda-dram/accesos',
  'lam-celda-dram/linea-de-palabra',
  'lam-organizacion-de-la-dram/amplificador',
  'lam-organizacion-de-la-dram/bufer-de-fila',
  'lam-organizacion-de-la-dram/canal/datos',
  'lam-organizacion-de-la-dram/descodificador-de-columnas',
  'lam-organizacion-de-la-dram/linea-de-bit',
  'lam-organizacion-de-la-dram/patas-de-datos',
];

describe('todas las láminas montadas cumplen su contrato', () => {
  test.each(montadas)('$id', ({ modulo, lamina }) => {
    expect(lamina, 'el montaje no tiene su `lamina.ts` al lado').toBeDefined();
    const { recorridos = [], piezas = [] } = lamina ?? {};
    expect(
      defectosDelMontaje(
        modulo,
        recorridos,
        piezas.map(({ id: pieza }) => pieza),
      ),
    ).toEqual([]);
  });

  test('ninguna calla un paso, ni toma la luz por un dato, sin que conste aquí', () => {
    const lasDe = (tabla: 'SIN_CAMBIO' | 'LA_LUZ_ES'): readonly string[] =>
      montadas
        .flatMap(({ id, modulo }) => Object.keys(modulo[tabla] ?? {}).map((uno) => `${id}/${uno}`))
        .toSorted();
    expect(lasDe('SIN_CAMBIO')).toEqual(SIN_CAMBIO);
    expect(lasDe('LA_LUZ_ES')).toEqual(LA_LUZ_ES);
  });
});
