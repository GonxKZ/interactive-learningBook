/** El reparto de la memoria que dibuja la lámina, contra el que imprime el programa del capítulo. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { ENTERA, PUESTAS } from '#contenido/laminas/lam-grafo-de-un-fotograma-diferido/memoria.ts';
import type { Textura } from '#contenido/laminas/lam-grafo-de-un-fotograma-diferido/memoria.ts';

const EN_EL_PROGRAMA: Readonly<Record<Textura, string>> = {
  sombras: 'mapa de sombras',
  profundidad: 'profundidad',
  color: 'color',
  normales: 'normales',
  material: 'material',
  oclusion: 'oclusión',
  suave: 'oclusión suave',
  luz: 'luz',
  enfocada: 'luz enfocada',
  brillos: 'brillos',
  imagen: 'imagen',
  lisa: 'imagen lisa',
};
const megas = (bytes: number): string => (bytes / 1e6).toFixed(1).replace('.', ',');

it('cada losa mide, vive y empieza donde dice el programa', async () => {
  const salida = (
    await readFile('ejemplos/grafo-del-fotograma/fotograma/resultados.json', 'utf8')
  ).replaceAll('\\n', '\n');
  const filas = [...salida.matchAll(/^(\p{L}[\p{L} ]+?) +([\d,]+) +(\d+) a (\d+) +([\d,]+)$/gmu)].map(
    ([, ...fila]) => fila,
  );
  expect(filas).toHaveLength(12);
  const dibujadas = PUESTAS.map(({ id, bytes, desde, hasta, empieza }) => [
    EN_EL_PROGRAMA[id],
    megas(bytes),
    String(desde),
    String(hasta),
    megas(empieza),
  ]);
  expect(new Set(dibujadas.map(String))).toEqual(new Set(filas.map(String)));
  expect(salida).toContain(`de mayor a menor                ${megas(ENTERA)} MB`);
});
