/**
 * Un esquema con los mismos campos que su tipo, ni uno más ni uno menos.
 *
 * `z.ZodType<Pieza>` pide que lo que sale del esquema sirva como `Pieza`, y a un objeto le puede faltar un
 * campo opcional y seguir sirviendo. El esquema, que es estricto, rechazaría luego los datos que lo usan. Aquí
 * los dos tipos se comparan con todos los campos obligatorios, y el que falte no compila.
 */
import type { z } from 'zod';

/** El mismo tipo sin campos opcionales ni de solo lectura, hasta el fondo. */
type Entero<T> = T extends (...datos: never[]) => unknown
  ? T
  : T extends object
    ? { -readonly [C in keyof T]-?: Entero<T[C]> }
    : T;

type Sirve<A, B> = [Entero<A>] extends [Entero<B>] ? true : false;

/** `true` si los dos tienen los mismos campos, también dentro de los que son objetos o listas. */
export type MismosCampos<A, B> = [Sirve<A, B>, Sirve<B, A>] extends [true, true] ? true : false;

/** `exacto<Pieza>()(esquema)`: el mismo esquema, y no compila si no coincide campo a campo con el tipo. */
export const exacto =
  <T>() =>
  <E extends z.ZodType<T>>(
    esquema: MismosCampos<T, z.output<E>> extends true
      ? E
      : 'al esquema o al tipo le falta un campo del otro',
  ) =>
    esquema;
