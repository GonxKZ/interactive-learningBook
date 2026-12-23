/** Una pantalla de doce líneas con una figura que se mueve, y lo que cuesta llevarla a la tarjeta. */

export const ALTO = 12;
export const ANCHO = 24;
/** Los turnos en los que el monitor no lee nada, mientras vuelve arriba. */
export const VUELTA = 3;
export const TURNOS_POR_IMAGEN = ALTO + VUELTA;

/** La figura es un rectángulo. Va de una línea a otra, y solo cambia de columna. */
export const FIGURA = { primera: 2, ultima: 9, ancho: 4 } as const;
/** Las columnas que avanza en cada imagen que dibuja el programa. */
const AVANCE = 5;
const COLUMNAS = 4;

/** En qué columna está la figura en la imagen número `cual` del programa. */
export const columnaDe = (cual: number): number => 2 + (cual % COLUMNAS) * AVANCE;

export const esDeLaFigura = (linea: number): boolean => linea >= FIGURA.primera && linea <= FIGURA.ultima;

export type Manera = 'directo' | 'paginas-sin-esperar' | 'paginas' | 'sucios';

export const usaPaginas = (manera: Manera): boolean =>
  manera === 'paginas' || manera === 'paginas-sin-esperar';

/** Lo que hay que escribir para dejar puesta una imagen: qué líneas, y cuántos bytes en cada una. */
export interface Encargo {
  readonly primera: number;
  readonly ultima: number;
  readonly bytes: number;
}

/** Con rectángulos sucios se copia el trozo que abarca la figura donde estaba y donde va. */
export function encargoDe(manera: Manera, cual: number): Encargo {
  if (manera !== 'sucios') return { primera: 0, ultima: ALTO - 1, bytes: ANCHO };
  const [antes, ahora] = [columnaDe(Math.max(0, cual - 1)), columnaDe(cual)];
  return {
    primera: FIGURA.primera,
    ultima: FIGURA.ultima,
    bytes: Math.abs(ahora - antes) + FIGURA.ancho,
  };
}

export const MANERAS: Readonly<Record<Manera, { readonly titulo: string; readonly comoVa: string }>> = {
  directo: {
    titulo: 'En la que se ve',
    comoVa: 'Escribe la imagen entera en la memoria que está leyendo el monitor.',
  },
  'paginas-sin-esperar': {
    titulo: 'Dos páginas, sin esperar',
    comoVa: 'Dibuja en la que no se ve y cambia de página en cuanto acaba.',
  },
  paginas: {
    titulo: 'Dos páginas, esperando',
    comoVa: 'Dibuja en la que no se ve, pide el cambio y se para hasta que el monitor acaba la imagen.',
  },
  sucios: {
    titulo: 'Rectángulos sucios',
    comoVa: 'Dibuja en la RAM y copia a la tarjeta solo el trozo que ha cambiado.',
  },
};
