/**
 * Saca de una grabación de `grabar.c` un tramo corto, para la mesa. Los bloques que nacieron antes del
 * tramo no cuentan. Un número positivo pide esos bytes; uno negativo, −K, libera la petición K del tramo.
 *
 * Uso: node pruebas/lab04/asignadores/recortar-traza.ts <grabación> <primera operación> <operaciones>
 */
import { readFileSync } from 'node:fs';

const [, , archivo = '', primera = '0', cuantas = '48'] = process.argv;
/** Las operaciones de todo el programa: cada liberación, con el número de la petición que la creó. */
const vivos = new Map<string, number>();
let pedidas = 0;
const operaciones: ({ readonly pide: number; readonly numero: number } | { readonly libera: number })[] = [];
for (const linea of readFileSync(archivo, 'utf8').trimEnd().split('\n')) {
  const [que, uno = '', dos = ''] = linea.split(' ');
  if (que === '+') {
    vivos.set(dos, pedidas);
    operaciones.push({ pide: Number(uno), numero: pedidas });
    pedidas += 1;
  } else {
    const numero = vivos.get(uno);
    if (numero !== undefined) operaciones.push({ libera: numero });
    vivos.delete(uno);
  }
}

const delTramo = new Map<number, number>();
const tramo: number[] = [];
for (const operacion of operaciones.slice(Number(primera))) {
  if (tramo.length === Number(cuantas)) break;
  if ('pide' in operacion) {
    delTramo.set(operacion.numero, delTramo.size + 1);
    tramo.push(operacion.pide);
  } else {
    const suyo = delTramo.get(operacion.libera);
    if (suyo !== undefined) tramo.push(-suyo);
  }
}
process.stdout.write(`${operaciones.length} operaciones en total\n[${tramo.join(', ')}]\n`);
