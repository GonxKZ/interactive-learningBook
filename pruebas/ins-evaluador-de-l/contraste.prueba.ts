/** Los bytes, las peticiones y lo que se midió por nodo, contra lo que imprimen los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { arbolDe, MANERAS, MEDIDAS, ocupa } from '#dominio/instrumentos/ins-evaluador-de-l/cuentas.ts';
import type { Manera } from '#dominio/instrumentos/ins-evaluador-de-l/cuentas.ts';

const RESULTADOS = readFileSync(
  'ejemplos/patrones-de-recorrido-y-creacion/expresiones/resultados.json',
  'utf8',
).replaceAll('\\n', '\n');

const ARBOL = arbolDe({ cual: 'repartida', cambiada: false });
const EN_LA_TABLA: Readonly<Record<Manera, string>> = {
  objetos: 'con objetos',
  array: 'en un array',
  ordenes: 'como órdenes',
};

it.each(MANERAS)('%s: ocupa lo que dice `ocupa.cpp`', (manera) => {
  const [, bytes, peticiones] =
    new RegExp(`^${EN_LA_TABLA[manera]} +(\\d+) +(\\d+)$`, 'mu').exec(RESULTADOS) ?? [];
  expect(ocupa(manera, ARBOL)).toEqual({ bytes: Number(bytes), peticiones: Number(peticiones) });
});

it.each(MANERAS)('%s: lo medido por nodo es lo que sale en la tabla', (manera) => {
  const nombre = manera === 'ordenes' ? 'órdenes' : manera;
  const [, ...columnas] =
    new RegExp(`^${nombre} +([\\d,]+) +([\\d,]+) +([\\d,]+)$`, 'mu').exec(RESULTADOS) ?? [];
  const { instrucciones, saltos, lineas } = MEDIDAS[manera];
  expect(columnas.map((cifras) => Number(cifras.replace(',', '.')))).toEqual([instrucciones, saltos, lineas]);
});
