/**
 * Cómo coloca `rustc` los campos de un `struct` y la tabla de un `dyn Trait` en x86-64 con Linux.
 *
 * El lenguaje no promete ningún orden entre los campos de un `struct` normal. El que se calcula aquí es
 * el que elige `rustc` 1.98 cuando todos los campos son números: de más a menos alineados y, entre
 * iguales, en el orden en que están escritos. La tabla lleva delante cómo destruir el valor, su tamaño
 * y su alineación, y después los métodos del rasgo en el orden de su declaración.
 */
import { alinear, type Campo, type CampoColocado } from './c.ts';

export type TipoRust = 'u8' | 'u16' | 'u32' | 'u64' | 'i32' | 'f32' | 'f64';

/** Bytes de cada tipo, que coinciden con su alineación. */
export const TIPOS_RUST: Readonly<Record<TipoRust, number>> = {
  u8: 1,
  u16: 2,
  u32: 4,
  u64: 8,
  i32: 4,
  f32: 4,
  f64: 8,
};

export interface DisposicionRust {
  /** Por desplazamiento, que puede no ser el orden en que se escribieron. */
  readonly campos: readonly CampoColocado<TipoRust>[];
  readonly tamano: number;
  readonly alineacion: number;
}

export function disponerStructRust(campos: readonly Campo<TipoRust>[]): DisposicionRust {
  let fin = 0;
  const colocados = campos
    .toSorted((uno, otro) => TIPOS_RUST[otro.tipo] - TIPOS_RUST[uno.tipo])
    .map((campo): CampoColocado<TipoRust> => {
      const desplazamiento = fin;
      fin += TIPOS_RUST[campo.tipo];
      return { ...campo, desplazamiento, tamano: TIPOS_RUST[campo.tipo] };
    });
  const alineacion = colocados[0]?.tamano ?? 1;
  return { campos: colocados, tamano: alinear(fin, alineacion), alineacion };
}

export type EntradaDyn =
  /** Si el valor no tiene nada que destruir, `rustc` deja un cero. */
  | { readonly tipo: 'destruir'; readonly hace: boolean }
  | { readonly tipo: 'tamano'; readonly valor: number }
  | { readonly tipo: 'alineacion'; readonly valor: number }
  | { readonly tipo: 'metodo'; readonly metodo: string };

export function tablaDyn(
  { tamano, alineacion }: Pick<DisposicionRust, 'tamano' | 'alineacion'>,
  hayQueDestruir: boolean,
  metodos: readonly string[],
): readonly EntradaDyn[] {
  return [
    { tipo: 'destruir', hace: hayQueDestruir },
    { tipo: 'tamano', valor: tamano },
    { tipo: 'alineacion', valor: alineacion },
    ...metodos.map((metodo): EntradaDyn => ({ tipo: 'metodo', metodo })),
  ];
}
