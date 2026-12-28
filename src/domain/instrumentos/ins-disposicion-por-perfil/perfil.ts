/** Lo que puede pasar con un pedido, y lo que dice el perfil de cada cosa. */

export const COSAS = ['falta', 'vale', 'fuera'] as const;
export type Cosa = (typeof COSAS)[number];

/** En cuántos pedidos de cada cien pasa. */
export const VECES = [0, 1, 99] as const;
export type Veces = (typeof VECES)[number];

export type Perfil = Readonly<Record<Cosa, Veces>>;
export type Pedido = Readonly<Record<Cosa, boolean>>;

/** El nombre con que se ha grabado cada perfil: los tres números en fila, o «sin». */
export type ClaveDePerfil = 'sin' | `${Veces}-${Veces}-${Veces}`;

export const claveDe = (perfil: Perfil | null): ClaveDePerfil =>
  perfil === null ? 'sin' : `${perfil.falta}-${perfil.vale}-${perfil.fuera}`;

export const CORRIENTE: Pedido = { falta: false, vale: false, fuera: false };
