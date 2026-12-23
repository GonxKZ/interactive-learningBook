// node soluciones.ts función.ir
// Todas las maneras de cumplir las ecuaciones de la vivacidad.
import { readFileSync } from 'node:fs';
import { une, VACIO, type Conjunto } from './conjuntos.ts';
import { de, sucesores } from './grafo.ts';
import { leer } from './ir.ts';
import { lineasDe } from './marco.ts';
import { tabla } from './tabla.ts';
import { vivas } from './vivas.ts';

const [archivo = ''] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
const { bloques, parametros } = funcion;
const lineas = lineasDe(funcion);

// region: cumple
/** ¿Está bien la ecuación de cada bloque, si solo miramos una variable? */
function cumple(
  variable: string,
  alEntrar: Map<string, Conjunto>,
): boolean {
  return bloques.every(({ nombre, final }) => {
    const alSalir = sucesores(final)
      .map((b) => de(alEntrar, b))
      .reduce(une, VACIO);
    const sale = de(lineas, nombre).reduceRight(
      (hecho, linea) => vivas.cruza(linea, hecho),
      alSalir,
    );
    return sale.has(variable) === de(alEntrar, nombre).has(variable);
  });
}
// endregion

const escritas = [...lineas.values()].flat().map((l) => l.destino ?? '%');
const variables = [...new Set([...parametros, ...escritas])].filter(
  (v) => !v.startsWith('%'),
);
const filas = [['variable', 'está viva al entrar en']];
// Lo que se diga de una variable no cambia lo de las otras. Con cuatro
// bloques, de cada una hay dieciséis cosas que decir. Se prueban todas.
for (const variable of variables)
  for (let caso = 0; caso < 2 ** bloques.length; caso += 1) {
    const donde = bloques
      .filter((_, i) => ((caso >> i) & 1) === 1)
      .map((b) => b.nombre);
    const suya = new Set([variable]);
    const alEntrar = new Map(
      bloques.map(({ nombre }) => [
        nombre,
        donde.includes(nombre) ? suya : VACIO,
      ]),
    );
    if (cumple(variable, alEntrar))
      filas.push([variable, donde.join(', ') || '·']);
  }
tabla(filas);
