/** Lo que puede salir mal mientras un programa se ejecuta. */
import type { Posicion } from './posicion.ts';

export const CLASES_DE_FALLO = [
  'desbordamiento',
  'division-por-cero',
  'conversion-invalida',
  'presupuesto-agotado',
  'pila-agotada',
  'id-cambiado',
] as const;
export type ClaseDeFallo = (typeof CLASES_DE_FALLO)[number];

/** Dónde se ha producido: el operador, la llamada o el bucle. */
export type Sitio = Pick<Posicion, 'linea' | 'columna'>;

export interface FalloSituado {
  readonly clase: ClaseDeFallo;
  readonly sitio: Sitio;
}

export const sitioDe = ({ linea, columna }: Sitio): Sitio => ({ linea, columna });

/** Lo lanza una operación que no puede dar un resultado. La implementación le pone el sitio. */
export class Fallo extends Error {
  readonly clase: ClaseDeFallo;

  constructor(clase: ClaseDeFallo) {
    super(clase);
    this.clase = clase;
  }
}

export interface FalloExplicado {
  readonly mensaje: string;
  readonly motivo: string;
  readonly sugerencia: string;
}

export const EXPLICACION_DE_FALLO: Readonly<Record<ClaseDeFallo, FalloExplicado>> = {
  desbordamiento: {
    mensaje: 'El resultado no cabe en un `Ent`.',
    motivo:
      'Un `Ent` ocupa 64 bits y va de −9 223 372 036 854 775 808 a 9 223 372 036 854 775 807. L prefiere parar a seguir con un número equivocado.',
    sugerencia: 'Usa números más cerca de cero, o pasa la cuenta a `Num` si te sirve un valor aproximado.',
  },
  'division-por-cero': {
    mensaje: 'No se puede dividir un `Ent` entre cero.',
    motivo:
      'Ni `/` ni `%` tienen entonces un único resultado que dar. Con `Num` sí se puede: `/` da un infinito o `nan`, y `%` da `nan`.',
    sugerencia: 'Comprueba antes con un `si` que el divisor no es cero.',
  },
  'conversion-invalida': {
    mensaje: '`ent` no puede convertir este número.',
    motivo: 'Es `nan`, es infinito o no cabe en 64 bits, así que ningún `Ent` puede guardarlo.',
    sugerencia: 'Comprueba antes que el número está entre los que caben.',
  },
  'presupuesto-agotado': {
    mensaje: 'El programa ha gastado todo su presupuesto.',
    motivo:
      'Gastan una unidad cada llamada a una función del programa, cada vuelta de un `para` y cada 64 bytes de texto que se unen, se comparan o se escriben. Así un programa acaba siempre.',
    sugerencia: 'Da menos vueltas, usa textos más cortos o reparte el trabajo en varios pasos.',
  },
  'pila-agotada': {
    mensaje: 'Hay demasiadas llamadas sin terminar.',
    motivo:
      'Hasta que vuelve, cada llamada ocupa tantos niveles como tiene el árbol de su función, y entre todas ya no caben más. L no tiene recursión, pero las funciones que reciben funciones pueden encadenar muchas llamadas.',
    sugerencia: 'Sustituye la cadena de llamadas por un `para`.',
  },
  'id-cambiado': {
    mensaje: 'La regla ha cambiado el `id` de la partícula.',
    motivo: 'El `id` dice qué partícula es. Si cambiara, no se sabría cuál se ha movido.',
    sugerencia: 'Devuelve la partícula con el mismo `id`. Con `p con { … }` se conserva solo.',
  },
};
