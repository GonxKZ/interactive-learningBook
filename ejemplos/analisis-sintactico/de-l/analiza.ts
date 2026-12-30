// node analiza.ts programa.l [saltar|seguir]
// Escribe el árbol, o los errores y cuántos son.
import { readFileSync } from 'node:fs';
import { dibuja } from './arbol.ts';
import { Lector } from './lector.ts';
import { modo } from './recupera.ts';
import { programa } from './sentencias.ts';

const [archivo = '', alFallar = 'saltar'] = process.argv.slice(2);
modo.alFallar = alFallar;
const l = new Lector(readFileSync(archivo, 'utf8'));
const arboles = programa(l);
if (l.errores.length === 0)
  for (const arbol of arboles) console.log(dibuja(arbol, true));
else {
  for (const { message } of l.errores) console.log(message);
  console.log(`\nerrores: ${l.errores.length}`);
  process.exitCode = 1;
}
