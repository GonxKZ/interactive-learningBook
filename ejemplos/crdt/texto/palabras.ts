// Dos personas escriben una palabra en el mismo sitio, sin verse.

import { Nota, palabra } from './lista.ts';

type Puesta = { sitio: number; quien: string; letra: string };

// region: fracciones
/** Cada letra tiene un número entre 0 y 1, a medio camino entre la
 *  de antes y la de después. */
const conFracciones = (letras: string, quien: string): Puesta[] => {
  let antes = 0;
  return [...letras].map((letra) => {
    const sitio = (antes + 1) / 2;
    antes = sitio;
    return { sitio, quien, letra };
  });
};

const ordena = (puestas: readonly Puesta[]): string =>
  puestas
    .toSorted((a, b) => a.sitio - b.sitio || (a.quien < b.quien ? -1 : 1))
    .map(({ letra }) => letra)
    .join('');
// endregion

const ana = conFracciones('pan', 'ana');
const bea = conFracciones('leche', 'bea');
console.log('con fracciones:', ordena([...ana, ...bea]));

const deAna = new Nota('ana');
const deBea = new Nota('bea');
const pan = palabra(deAna, 'pan', null);
const leche = palabra(deBea, 'leche', null);
for (const letra of leche) deAna.recibe(letra);
for (const letra of pan) deBea.recibe(letra);
console.log('con la lista:  ', deAna.texto(), 'y', deBea.texto());

let caben = 0;
let sitio = 0;
while ((sitio + 1) / 2 < 1) {
  sitio = (sitio + 1) / 2;
  caben += 1;
}
console.log('letras seguidas que caben en un double:', caben);
