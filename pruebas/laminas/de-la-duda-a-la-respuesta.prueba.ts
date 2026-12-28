/** Los números de `lam-de-la-duda-a-la-respuesta` son los que dieron los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { montaje, REPOSO } from '#contenido/laminas/lam-de-la-duda-a-la-respuesta/montaje.ts';

const salida = (ejemplo: string, paso: string): string =>
  z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(JSON.parse(readFileSync(`ejemplos/investigar-una-duda/${ejemplo}/resultados.json`, 'utf8')))
    .pasos.find(({ id }) => id === paso)?.salida ?? '';
const { solidos } = montaje(REPOSO);
const pone = (id: string): readonly string[] =>
  solidos.find((uno) => uno.id === id)?.impresos?.map(({ texto }) => texto) ?? [];

it('la media es la que da el programa', () => {
  const media = /media: (\d+)/u.exec(salida('media', 'ejecuta'))?.[1];
  expect(pone('media/queda')[0]).toBe(media);
});

it('los bytes que faltan son los del hueco que enseña pahole', () => {
  const pahole = salida('huecos', 'pahole');
  const campo = (nombre: string): readonly [number, number] => {
    const [, desde, mide] =
      new RegExp(String.raw`\b${nombre};\s+/\*\s+(\d+)\s+(\d+)`, 'u').exec(pahole) ?? [];
    return [Number(desde), Number(mide)];
  };
  const [[viva, mide], [edad]] = [campo('viva'), campo('edad')];
  const total = Number(/size: (\d+)/u.exec(pahole)?.[1]);
  const puestos = solidos.flatMap(({ id }) =>
    id.startsWith('byte-') ? [Number(id.slice('byte-'.length))] : [],
  );
  const esperados = Array.from({ length: total }, (_, i) => i).filter((i) => i < viva + mide || i >= edad);
  expect(puestos).toEqual(esperados);
  expect(pone('hueco/pregunta')).toEqual([`${String(puestos.length)} + ?`, `= ${String(total)}`]);
  expect(pone('hueco/queda')[0]).toBe(String(total));
});

it('cada barra es un paso de la partícula', () => {
  const pasos = [...salida('salto', 'ejecuta').matchAll(/x = (\d+)/gu)].map(([, x]) => x);
  expect(pasos).toHaveLength(5);
  expect(pasos.map((_, i) => pone(`paso-${String(i + 1)}`))).toEqual(pasos.map((x) => [x]));
});

it('Clang da dos respuestas a la misma llamada', () => {
  const de = (nivel: string): string | undefined =>
    new RegExp(String.raw`clang ${nivel}\s+\d+: (\d)`, 'u').exec(salida('cabe', 'cuatro'))?.[1];
  expect(pone('visita/pregunta')).toEqual([`-O0: ${de('-O0') ?? ''}`, `-O2: ${de('-O2') ?? ''}`]);
});
