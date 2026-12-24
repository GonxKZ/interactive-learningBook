/**
 * La estampa va en la misma página que los programas, las tablas y los ejercicios. Si una regla de otro componente nombra
 * una de sus clases, se le aplica también a ella: con `.codigo`, la letra impresa se quedaba en un píxel.
 */
import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { grabar } from '#dominio/grabado/grabar.ts';
import type { Impreso, Solido } from '#dominio/montaje/montaje.ts';

const LETRAS: readonly Partial<Impreso>[] = [
  {},
  { letra: 'codigo' },
  { tinta: 'acento' },
  { tinta: 'claro' },
  { letra: 'codigo', tinta: 'tinta' },
];
const placas = LETRAS.map((letra, i): Solido => ({
  id: String(i),
  pieza: 'placa',
  forma: 'caja',
  en: [(i - 2) * 12, 0, 0],
  mide: [10, 1, 10],
  material: 'cobre',
  impresos: [{ texto: 'fila', en: [0, 0], cuerpo: 3, ...letra }],
}));
const { svg } = grabar(
  { metros: 1, solidos: placas, pose: { mira: [0, 0, 0], distancia: 160, grados: -20, altura: 45 } },
  { ancho: 1240, alto: 404, titulo: 'Cinco placas con letra' },
);
const suyas = new Set(
  Array.from(svg.matchAll(/class="([^"]+)"/gu), ([, clases = '']) => clases.split(' ')).flat(),
);

/** Los selectores de una hoja que empiezan por una clase y no piden nada más que lo que lleve el propio elemento. */
const sueltos = (hoja: string): readonly string[] =>
  Array.from(
    hoja
      .replaceAll(/\/\*.*?\*\//gsu, '')
      .matchAll(/(?:^|[{},;])\s*\.([\w-]+)(?::[\w-]+|\[[^\]]*\])*\s*(?=[,{])/gmu),
    ([, clase = '']) => clase,
  );

test('ninguna regla de otro componente se aplica a la estampa', () => {
  expect(suyas.size).toBeGreaterThan(4);
  // Las de un `.astro` no salen de él: Astro las ata a sus elementos.
  const ajenas = globSync('src/ui/**/*.css').filter((ruta) => !ruta.endsWith('libro/estampa.css'));
  expect(ajenas.length).toBeGreaterThan(20);
  const pisadas = ajenas.flatMap((ruta) =>
    sueltos(readFileSync(ruta, 'utf8'))
      .filter((clase) => suyas.has(clase))
      .map((clase) => `.${clase} en ${ruta}`),
  );
  expect(pisadas).toEqual([]);
});
