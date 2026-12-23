// node cuenta.ts función.ir argumentos… / pase…
// Lo que cuesta ejecutar la función después de cada pase.
import { readFileSync } from 'node:fs';
import { ejecuta } from './ejecuta.ts';
import { leer, type Funcion } from './ir.ts';
import { pasa } from './pases.ts';
import { tabla } from './tabla.ts';

const [archivo = '', ...resto] = process.argv.slice(2);
const barra = resto.indexOf('/');
const argumentos = resto.slice(0, barra).map(BigInt);
let funcion: Funcion = leer(readFileSync(archivo, 'utf8'));

const escritas = ({ bloques }: Funcion): number =>
  bloques.reduce((n, b) => n + b.instrucciones.length + 1, 0);
const fila = (pase: string): string[] => {
  const { resultado, instrucciones } = ejecuta(funcion, argumentos);
  return [
    pase,
    String(escritas(funcion)),
    String(instrucciones),
    resultado,
  ];
};
const filas = [
  ['pase', 'líneas', 'ejecutadas', 'resultado'],
  fila('como estaba'),
];
for (const pase of resto.slice(barra + 1)) {
  funcion = pasa(funcion, pase);
  filas.push(fila(pase));
}
tabla(filas);
