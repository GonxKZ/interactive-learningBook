/** Lo medido por cada mil letras, contra la tabla que imprime `cuesta.sh`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MANERAS, MEDIDAS } from '#dominio/instrumentos/ins-contar-palabras-por-partes/contar.ts';
import { NOMBRE_DE_MANERA } from '#dominio/instrumentos/ins-contar-palabras-por-partes/instrumento.ts';

const RESULTADOS = readFileSync('ejemplos/patrones-funcionales/contar/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);

it.each(MANERAS)('%s: las instrucciones con -O2 y las líneas', (manera) => {
  const fila = new RegExp(`${NOMBRE_DE_MANERA[manera]} +(\\d+) +\\d+ +([\\d,]+)\\n`, 'u').exec(RESULTADOS);
  expect({
    instrucciones: Number(fila?.[1]),
    lineas: Number(fila?.[2]?.replace(',', '.')),
  }).toEqual(MEDIDAS[manera]);
});
