/** Cómo se llama y cómo se mide lo que hay en cada una de las dos historias. */
import { escritor } from '#dominio/texto/numeros.ts';
import type { Configuracion, Pared, Remedio } from './trayecto.ts';

type De = Pick<Configuracion, 'pared'>;

const conUnDecimal = escritor({ maximumFractionDigits: 1 });
const conDos = escritor({ maximumFractionDigits: 2 });

export const cifra = (cuanto: number): string => (cuanto < 1 ? conDos : conUnDecimal)(cuanto);

/** «8 unidades» en la pared de *DOOM*, «7,5 cm» en el suelo. */
export function medida({ pared }: De, cuanto: number): string {
  const numero = cifra(cuanto);
  if (pared === 'maciza') return `${numero} cm`;
  return `${numero} ${numero === '1' ? 'unidad' : 'unidades'}`;
}

/** «Quedan 8 unidades», «queda 1 unidad». */
export const quedan = (de: De, cuanto: number): string =>
  `${cifra(cuanto) === '1' ? 'queda' : 'quedan'} ${medida(de, cuanto)}`;

interface Nombres {
  /** Con su artículo. */
  readonly cuerpo: string;
  readonly pared: string;
  readonly deLaPared: string;
  readonly alOtroLado: string;
  readonly delante: string;
}

export const NOMBRES: Readonly<Record<Pared, Nombres>> = {
  'dos-caras': {
    cuerpo: 'La bola',
    pared: 'la pared',
    deLaPared: 'de la pared',
    alOtroLado: 'al otro lado de la pared',
    delante: 'delante de la pared',
  },
  maciza: {
    cuerpo: 'La pelota',
    pared: 'el suelo',
    deLaPared: 'del suelo',
    alOtroLado: 'debajo del suelo',
    delante: 'encima del suelo',
  },
};

/** Los pasos que da la simulación en un segundo. */
export const PASOS_POR_SEGUNDO = 60;
/** Centímetros que recorre en un paso lo que va a esos metros por segundo, y al revés. */
export const avanceDe = (velocidad: number): number => (velocidad * 100) / PASOS_POR_SEGUNDO;
export const velocidadDe = ({ avance }: Pick<Configuracion, 'avance'>): number =>
  Math.round((avance * PASOS_POR_SEGUNDO) / 100);

export const COMO_AVANZA: Readonly<Record<Remedio, string>> = {
  ninguno: 'Lo hace de un salto, y se mira al final.',
  'medios-pasos': 'Lo hace en dos mitades, y se mira al final de cada una.',
  'cuatro-trozos': 'Lo hace en cuatro trozos, y se mira al final de cada uno.',
  especulativo: 'Si el hueco que tiene delante es menor, solo avanza el hueco.',
};
