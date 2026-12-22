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
      'Un `Ent` ocupa 64 bits y llega hasta 9 223 372 036 854 775 807. L prefiere parar a seguir con un número equivocado.',
    sugerencia: 'Usa números más pequeños, o pasa la cuenta a `Num` si te sirve un valor aproximado.',
  },
  'division-por-cero': {
    mensaje: 'No se puede dividir un `Ent` por cero.',
    motivo: 'Ningún entero es el resultado. Con `Num` sí se puede, y da `inf` o `nan`.',
    sugerencia: 'Comprueba antes con un `si` que el divisor no es cero.',
  },
  'conversion-invalida': {
    mensaje: '`ent` no puede convertir este número.',
    motivo: 'Es `nan`, es infinito o no cabe en 64 bits, así que no hay ningún `Ent` que se le parezca.',
    sugerencia: 'Comprueba antes que el número está entre los que caben.',
  },
  'presupuesto-agotado': {
    mensaje: 'El programa ha gastado todo su presupuesto.',
    motivo:
      'Cada llamada y cada vuelta de un `para` gastan una unidad, y hay un millón. Así un programa acaba siempre, y además pronto.',
    sugerencia: 'Da menos vueltas o reparte el trabajo en varios pasos.',
  },
  'pila-agotada': {
    mensaje: 'Hay demasiadas llamadas sin terminar.',
    motivo:
      'Cada llamada ocupa sitio en la pila hasta que vuelve. L no tiene recursión, pero las funciones que reciben funciones pueden encadenar miles.',
    sugerencia: 'Sustituye la cadena de llamadas por un `para`.',
  },
  'id-cambiado': {
    mensaje: 'La regla ha cambiado el `id` de la partícula.',
    motivo: 'El `id` dice qué partícula es. Si cambiara, no se sabría cuál se ha movido.',
    sugerencia: 'Devuelve la partícula con el mismo `id`. Con `p con { … }` se conserva solo.',
  },
};
