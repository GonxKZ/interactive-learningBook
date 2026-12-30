/** Cómo se escriben las direcciones, los tamaños y los nombres de las piezas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

export const enHexadecimal = (numero: number): string =>
  `0x${numero.toString(16).toUpperCase().padStart(8, '0')}`;

/** «1 byte», «32 bytes». */
export const bytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

/** Un nombre del guion o de un archivo, con las letras que admite un identificador. */
export const comoId = (nombre: string): string =>
  nombre
    .toLowerCase()
    .replaceAll(/[^a-z\d]+/gu, '-')
    .replaceAll(/^-|-$/gu, '') || 'sin-letras';

/** Un nombre del guion como id de pieza. Dos nombres pueden quedar iguales, y entonces se numeran. */
export function idsDe(prefijo: string, nombres: readonly string[]): readonly IdPieza[] {
  const vistos = new Map<string, number>();
  return nombres.map((nombre) => {
    const base = comoId(nombre);
    const veces = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, veces);
    return `${prefijo}/${veces === 1 ? base : `${base}-${veces}`}`;
  });
}

export const medida = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con este guion',
});
