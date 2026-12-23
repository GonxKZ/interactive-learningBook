// node ordenes.ts función.ir
// Cuántas veces se evalúa un bloque, según el orden y la manera.
import { readFileSync } from 'node:fs';
import { definiciones } from './definiciones.ts';
import { leer } from './ir.ts';
import type { Analisis } from './marco.ts';
import { buenOrden, conLista, porVueltas } from './resuelve.ts';
import { tabla } from './tabla.ts';
import { vivas } from './vivas.ts';

const [archivo = ''] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));

function permutaciones(de: string[]): string[][] {
  if (de.length < 2) return [de];
  return de.flatMap((uno, i) =>
    permutaciones(de.toSpliced(i, 1)).map((resto) => [uno, ...resto]),
  );
}

function fila<Hecho>(nombre: string, analisis: Analisis<Hecho>): string[] {
  const bueno = buenOrden(funcion, analisis.hacia);
  const vueltas = (orden: string[]) =>
    porVueltas(funcion, analisis, orden).evaluados.length;
  const lista = (orden: string[]) =>
    conLista(funcion, analisis, orden).evaluados.length;
  // Con más de siete bloques hay demasiados órdenes para probarlos todos.
  const todas = bueno.length > 7 ? [] : permutaciones(bueno).map(lista);
  const entre = `${Math.min(...todas)} a ${Math.max(...todas)}`;
  return [
    nombre,
    `${vueltas(bueno)}`,
    `${vueltas(bueno.toReversed())}`,
    `${lista(bueno)}`,
    `${lista(bueno.toReversed())}`,
    todas.length > 0 ? entre : '·',
  ];
}

console.log(`${funcion.bloques.length} bloques`);
tabla([
  ['', 'vueltas', 'al revés', 'lista', 'al revés', 'todos los órdenes'],
  fila('vivas', vivas),
  fila('definiciones', definiciones(funcion)),
]);
