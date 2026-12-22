/**
 * Los archivos del índice de nombres, al construir el sitio.
 *
 * Van ya comprimidos con gzip y el buscador los abre por su cuenta. Muchos servidores no comprimen lo que no
 * reconocen como texto, y entonces el índice pesaría tres veces más.
 */
import { createHash } from 'node:crypto';
import { constants, gzipSync } from 'node:zlib';
import { escribirIndice } from '#aplicacion/busqueda/formato.ts';
import type { Nombrado } from '#aplicacion/busqueda/nombrados.ts';
import { LARGO_DE_LA_HUELLA, juntarArchivo } from './archivo.ts';
import { nombreDeLaParte } from './direccion.ts';

export interface ArchivoDelIndice {
  readonly nombre: string;
  readonly bytes: Uint8Array<ArrayBuffer>;
}

export function publicarIndice(nombrados: readonly Nombrado[]): readonly ArchivoDelIndice[] {
  const partes = escribirIndice(nombrados);
  const resumen = createHash('sha256');
  for (const { texto, numeros } of partes) resumen.update(texto).update(numeros);
  const huella = resumen.digest('hex').slice(0, LARGO_DE_LA_HUELLA);
  return partes.map((parte, cual) => ({
    nombre: nombreDeLaParte(cual),
    bytes: new Uint8Array(
      gzipSync(juntarArchivo(huella, parte), { level: constants.Z_BEST_COMPRESSION, memLevel: 9 }),
    ),
  }));
}
