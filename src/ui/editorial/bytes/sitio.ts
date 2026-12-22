/**
 * La explicación más larga que se puede llegar a leer en una tira. Su sitio se guarda al construir, y así la página no se
 * mueve al pasar de un bit a otro. En el navegador sería lento: con 64 bits son decenas de milisegundos.
 */
import { esTexto } from '#dominio/explicaciones/bytes/formatos.ts';
import type { TipoDeBytes } from '#dominio/explicaciones/bytes/formatos.ts';
import { explicarBit, mismaAnchura } from '#dominio/explicaciones/bytes/valores.ts';
import type { Patron } from '#dominio/explicaciones/bytes/valores.ts';
import type { Estado } from './dibujo.ts';

/** Los bytes que caben en un texto. */
const TEXTO_ENTERO = 128;

const masLargo = (textos: readonly string[]): string =>
  textos.reduce((uno, otro) => (otro.length > uno.length ? otro : uno), '');

const deTodosLosBits = (tipo: TipoDeBytes, patron: Patron): string =>
  masLargo(Array.from({ length: patron.anchura }, (_, bit) => explicarBit(tipo, patron, bit)));

/** Unos y ceros alternos: en coma flotante dan un número con todas las cifras y en un texto, bytes sueltos. */
const alternos = (anchura: number): Patron => ({ bits: BigInt(`0x${'a'.repeat(anchura / 4)}`), anchura });

const yaMiradas = new Map<string, string>();
/** Lo mismo con un valor de los largos, que solo depende del tipo. */
function deUnValorLargo(tipo: TipoDeBytes, anchura: number): string {
  const clave = `${tipo}/${String(anchura)}`;
  const mirada = yaMiradas.get(clave) ?? deTodosLosBits(tipo, alternos(anchura));
  yaMiradas.set(clave, mirada);
  return mirada;
}

export function explicacionMasLarga({
  tipo,
  patron,
  editable,
}: Pick<Estado, 'tipo' | 'patron' | 'editable'>): string {
  const largo = esTexto(tipo) ? TEXTO_ENTERO : patron.anchura;
  return masLargo(
    (esTexto(tipo) ? [tipo] : mismaAnchura(tipo)).flatMap((otro) => [
      deTodosLosBits(otro, patron),
      ...(editable ? [deUnValorLargo(otro, largo)] : []),
    ]),
  );
}
