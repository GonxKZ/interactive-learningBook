import { deTexto } from './racional.ts';
import type { Racional } from './racional.ts';
import { literal } from '#dominio/texto/marcado.ts';

export interface Cantidad {
  readonly minimo: number;
  readonly maximo: number;
}

/** Los números de una lista escrita a mano, o qué le pasa. */
export function leerLista(
  texto: string,
  { minimo, maximo }: Cantidad,
): { readonly valores: readonly Racional[] } | { readonly fallo: string } {
  const trozos = texto
    .split(/[;\n]/u)
    .map((trozo) => trozo.trim())
    .filter((trozo) => trozo !== '');
  const valores: Racional[] = [];
  for (const trozo of trozos) {
    const valor = deTexto(trozo);
    if (valor === null) {
      return {
        fallo: `No se puede leer «${literal(trozo)}» como un número. Separa los números con punto y coma, como en 1; 0,5; −3.`,
      };
    }
    valores.push(valor);
  }
  return valores.length < minimo || valores.length > maximo
    ? { fallo: `Escribe entre ${String(minimo)} y ${String(maximo)} números, separados con punto y coma.` }
    : { valores };
}
