/** Las cuentas del dibujo: qué inodo se está mirando, qué se lee de un bloque y qué camino se puede pedir. */
import { byteDelDisco, BYTES_DE_UN_BLOQUE } from '#dominio/instrumentos/comun-discos/disco.ts';
import type { NombreDeDisco } from '#dominio/instrumentos/comun-discos/disco.ts';
import { sitioDelInodo } from '#dominio/instrumentos/comun-discos/ext2.ts';
import { bloqueNecesario } from '#dominio/instrumentos/ins-del-nombre-al-byte/camino.ts';
import type { Estado } from '#dominio/instrumentos/ins-del-nombre-al-byte/camino.ts';

/** En qué bloque de la tabla está un inodo. */
export const bloqueDelInodo = (disco: NombreDeDisco, inodo: number): number =>
  Math.floor(sitioDelInodo(disco, inodo) / BYTES_DE_UN_BLOQUE);

/** El inodo del que se habla en un trozo de la tabla: el último del camino que cae en él. */
export function inodoALaVista({ disco, recorrido, necesita }: Estado, bloque: number): number | null {
  // El que se necesita ahora está todavía sin leer.
  const leidos = necesita?.que === 'inodo' ? recorrido.slice(0, -1) : recorrido;
  return leidos.findLast(({ inodo }) => bloqueDelInodo(disco, inodo) === bloque)?.inodo ?? null;
}

/**
 * Si el dibujo señala el bloque que hace falta. Solo cuando el núcleo ya sabe su número: el de un inodo hay que
 * calcularlo, y el superbloque y el descriptor hay que conocerlos.
 */
export function bloqueQueSeSabe(estado: Estado): number | null {
  const que = estado.necesita?.que;
  return que === 'nombre' || que === 'datos' ? bloqueNecesario(estado) : null;
}

/** Las primeras letras de un bloque, con los saltos de línea a la vista. Vacío si empieza por ceros. */
export function principioDe(disco: NombreDeDisco, bloque: number, cuantas: number): string {
  let letras = '';
  for (let lugar = 0; lugar < cuantas; lugar += 1) {
    const byte = byteDelDisco(disco, bloque * BYTES_DE_UN_BLOQUE + lugar);
    if (byte === 0) break;
    letras += byte === 10 ? '↵' : byte < 32 || byte > 126 ? '·' : String.fromCharCode(byte);
  }
  return letras;
}

const LARGO = 48;

/** La ruta escrita por el lector, o por qué no vale. */
export function leerRuta(escrita: string): string | { readonly error: string } {
  const ruta = escrita.trim();
  if (!ruta.startsWith('/')) return { error: 'La ruta tiene que empezar por una barra: /apuntes/nota.txt' };
  if (ruta.length > LARGO) return { error: `Demasiado larga: caben ${LARGO} letras.` };
  return ruta;
}
