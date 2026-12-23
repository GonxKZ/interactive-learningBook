// node basura.ts función.ir argumentos…
// Ensucia una variable justo antes de una línea y mira si se nota.
import { readFileSync } from 'node:fs';
import { ejecuta } from './ejecuta.ts';
import { leer } from './ir.ts';
import { antesDeCada, lineasDe } from './marco.ts';
import { conLista } from './resuelve.ts';
import { tabla } from './tabla.ts';
import { vivas } from './vivas.ts';

const [archivo = '', ...numeros] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
const pruebas = numeros.map(BigInt);

// region: ensucia
/** Pone un 999 en la variable cada vez que le toca a esa línea. */
const sucia = (n: bigint, donde: number, variable: string): string =>
  ejecuta(funcion, [n], ({ numero }, memoria) => {
    if (numero === donde) memoria.set(variable, 999n);
  });

const seNota = (donde: number, variable: string): boolean =>
  pruebas.some((n) => sucia(n, donde, variable) !== ejecuta(funcion, [n]));
// endregion

const lineas = lineasDe(funcion);
const escritas = [...lineas.values()].flat().map((l) => l.destino ?? '%');
const variables = [
  ...new Set([...funcion.parametros, ...escritas]),
].filter((v) => !v.startsWith('%'));
const antes = antesDeCada(funcion, vivas, conLista(funcion, vivas));

function casilla(donde: number, variable: string): string {
  const viva = antes.get(donde)?.has(variable) ?? false;
  if (seNota(donde, variable)) return viva ? 'sí' : 'MAL';
  return viva ? '?' : '·';
}

tabla([
  ['', ...variables],
  ...[...lineas].flatMap(([nombre, suyas]) => [
    [`${nombre}:`],
    ...suyas.map(({ numero, texto }) => [
      `  ${texto}`,
      ...variables.map((v) => casilla(numero, v)),
    ]),
  ]),
]);
