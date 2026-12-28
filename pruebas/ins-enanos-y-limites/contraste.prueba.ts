/** Lo contado, contra lo que imprime el programa, y los tres tiempos, contra la tabla del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  CALCULOS,
  ENANOS,
  FRENOS,
  MEDIDOS,
  tiemposDe,
} from '#dominio/instrumentos/ins-enanos-y-limites/frenos.ts';

const RESULTADOS = readFileSync('ejemplos/patrones-paralelos/frenos/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
const CAPITULO = readFileSync('contenido/v7/patrones-paralelos.mdx', 'utf8');

it.each(CALCULOS)('%s: las instrucciones y las líneas de cada mil pasos', (calculo) => {
  const fila = new RegExp(`^${calculo} +(\\d+) +([\\d.]+)`, 'mu').exec(RESULTADOS);
  const { instrucciones, lineas } = MEDIDOS[calculo];
  expect([Number(fila?.[1]), Number(fila?.[2])]).toEqual([instrucciones, lineas]);
});

it.each(CALCULOS)('%s: los tiempos con un hilo son los de la tabla', (calculo) => {
  const [, ...celdas] =
    new RegExp(`^\\| \`${calculo}\` +\\| ([\\d\\s]+?) *\\| ([\\d\\s]+?) *\\| ([\\d\\s]+?) *\\|`, 'mu').exec(
      CAPITULO,
    ) ?? [];
  const tiempos = tiemposDe(MEDIDOS[calculo], 1, false);
  expect(FRENOS.map((freno) => Math.round(tiempos[freno]))).toEqual(
    celdas.map((celda) => Number(celda.replaceAll(/\s/gu, ''))),
  );
});

it('los enanos se llaman como en la tabla, y en su orden', () => {
  const nombres = [...CAPITULO.matchAll(/^\| (\d+)\. ([^|]+?) +\|/gmu)].map(([, numero, nombre]) => [
    Number(numero),
    nombre,
  ]);
  expect(ENANOS.map(({ nombre }, i) => [i + 1, nombre])).toEqual(nombres);
});
