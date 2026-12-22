import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { bloquesQueGasta, mayorArchivo, rutaDelTrozo, trozoDe } from './geometria.ts';

const bloque = fc.constantFrom(1024, 2048, 4096);

test.prop([bloque, fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true })])(
  'la ruta de un trozo lleva a ese trozo y a ningún otro',
  (bytes, parte) => {
    const trozo = Math.floor((mayorArchivo(bytes) / bytes) * parte);
    const ruta = rutaDelTrozo(trozo, bytes);
    if (ruta === null) throw new Error(`no hay ruta para ${trozo}`);
    expect(trozoDe(ruta, bytes)).toBe(trozo);
    expect(ruta.indices).toHaveLength(Math.max(1, ruta.nivel));
    for (const indice of ruta.indices) expect(indice).toBeLessThan(ruta.nivel === 0 ? 12 : bytes / 4);
  },
);

/** Cuenta los bloques de punteros recorriendo el archivo entero, trozo a trozo. */
function contarUnoAUno(tamano: number, bytes: number): number {
  const vistos = new Set<string>();
  for (let trozo = 0; trozo * bytes < tamano; trozo += 1) {
    const ruta = rutaDelTrozo(trozo, bytes);
    if (ruta === null) throw new Error('fuera');
    for (let i = 0; i < ruta.nivel; i += 1) vistos.add(`${ruta.nivel}:${ruta.indices.slice(0, i).join('/')}`);
  }
  return vistos.size;
}

test.prop([bloque, fc.integer({ min: 0, max: 80_000_000 })], { numRuns: casos(30) })(
  'los bloques de punteros son los que salen al contarlos uno a uno',
  (bytes, tamano) => {
    expect(bloquesQueGasta(tamano, bytes)).toEqual({
      datos: Math.ceil(tamano / bytes),
      punteros: contarUnoAUno(tamano, bytes),
    });
  },
);
