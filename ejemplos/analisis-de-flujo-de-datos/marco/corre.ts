// node corre.ts función.ir argumentos…
import { readFileSync } from 'node:fs';
import { ejecuta } from './ejecuta.ts';
import { leer } from './ir.ts';

const [archivo = '', ...numeros] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
console.log(ejecuta(funcion, numeros.map(BigInt)));
