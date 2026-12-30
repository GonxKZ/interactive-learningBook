// node programas.ts programa.l …   cuántos árboles tiene cada uno
import { readFileSync } from 'node:fs';
import { arbolesDe } from './arboles.ts';
import { leerEbnf } from './ebnf.ts';
import { fichasDe } from './fichas.ts';

const PARTES = ['programa', 'sentencias', 'expresiones', 'condicion'];
const DE_L = leerEbnf(
  PARTES.map((p) => readFileSync(`l-${p}.ebnf`, 'utf8')).join('\n'),
);

/** Las clases de ficha se llaman en la gramática con mayúsculas. */
const enGramatica = (programa: string) =>
  fichasDe(programa)
    .map(({ clase, texto }) => ({ clase: clase.toUpperCase(), texto }))
    .toArray();

for (const archivo of process.argv.slice(2)) {
  const fichas = enGramatica(readFileSync(archivo, 'utf8'));
  const { cuantos } = arbolesDe(DE_L, 'programa', fichas);
  console.log(
    `${archivo}   fichas: ${fichas.length}, árboles: ${cuantos}`,
  );
}
