/**
 * Los discos que recorre el instrumento son los que fabrica mke2fs. Cada ejemplo guarda la huella del
 * disco que hizo; aquí se rehace byte a byte con lo que sabe el dominio y se comparan las huellas.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { BYTES_DEL_DISCO, byteDelDisco } from '#dominio/instrumentos/comun-discos/disco.ts';
import type { NombreDeDisco } from '#dominio/instrumentos/comun-discos/disco.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });

const ejemploDe: Readonly<Record<NombreDeDisco, string>> = {
  sencillo: 'disco-de-64-bloques',
  'con-enlaces': 'disco-con-enlaces',
};

const huellaDelDominio = (disco: NombreDeDisco): string =>
  createHash('sha256')
    .update(Uint8Array.from({ length: BYTES_DEL_DISCO }, (_, posicion) => byteDelDisco(disco, posicion)))
    .digest('hex');

// La mutación trabaja en una copia del repositorio sin la carpeta `ejemplos`.
describe.skipIf(!existsSync('ejemplos/sistemas-de-archivos'))('el disco del dominio y el de mke2fs', () => {
  test.each(['sencillo', 'con-enlaces'] as const)('%s', (disco) => {
    const ruta = `ejemplos/sistemas-de-archivos/${ejemploDe[disco]}/resultados.json`;
    const { pasos } = RESULTADOS.parse(JSON.parse(readFileSync(ruta, 'utf8')));
    const huella = pasos.find((paso) => paso.id === 'huella')?.salida.slice(0, 64);
    expect(huellaDelDominio(disco)).toBe(huella);
  });
});
