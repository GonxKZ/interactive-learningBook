/** Cómo se lee el valor de una palabra de memoria según lo que guarda. */
import {
  enteroConSignoDeOctetos,
  enteroDeOctetos,
  escribirDireccion,
  escribirNumero,
  realDeOctetos,
} from '../comun/bytes.ts';
import type { Palabra, Papel } from './tipos.ts';

/** Números que se entienden mejor en hexadecimal: direcciones a medias, marcas y tamaños con un bit. */
const EN_HEXADECIMAL: ReadonlySet<Papel> = new Set(['trozo', 'marca', 'clase', 'heredado']);

export function leerPalabra({
  octetos,
  formato,
  papel,
}: Pick<Palabra, 'octetos' | 'formato' | 'papel'>): string {
  if (formato === 'real') return escribirNumero(realDeOctetos(octetos));
  if (formato === 'direccion' || EN_HEXADECIMAL.has(papel))
    return escribirDireccion(enteroDeOctetos(octetos));
  return escribirNumero(enteroConSignoDeOctetos(octetos));
}
