/** Las tareas que caben en el dibujo, que son las del capítulo. */
export interface Nombre {
  readonly nombre: string;
  /** La letra de sus turnos. */
  readonly letra: string;
  readonly plural: boolean;
}

export const NOMBRES: readonly Nombre[] = [
  { nombre: 'las patatas', letra: 'P', plural: true },
  { nombre: 'el huevo', letra: 'H', plural: false },
  { nombre: 'la salsa', letra: 'S', plural: false },
];
