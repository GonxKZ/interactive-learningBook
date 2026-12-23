// node cuantas.ts gramatica.peg n …   un 1 metido en n paréntesis
import { readFileSync } from 'node:fs';
import { lee } from './peg.ts';

const [archivo = '', ...cuantos] = process.argv.slice(2);
const gramatica = readFileSync(archivo, 'utf8');
const renglon = (...casillas: (string | number)[]) =>
  casillas.map((c) => String(c).padStart(13)).join('');

console.log(renglon('paréntesis', 'sin memoria', 'con memoria'));
for (const n of cuantos.map(Number)) {
  const texto = '('.repeat(n) + '1' + ')'.repeat(n);
  const sin = n > 6 ? '' : lee(gramatica, texto, false).llamadas;
  console.log(renglon(n, sin, lee(gramatica, texto).llamadas));
}
