// node ver.ts función.ir pase…
import { readFileSync } from 'node:fs';
import { escribir, leer } from './ir.ts';
import { pasa } from './pases.ts';

const [archivo = '', ...pases] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
console.log(escribir(pases.reduce(pasa, funcion)));
