/**
 * La potencia como una superficie. Cada núcleo es una tabla tan ancha como el cuadrado de la tensión y tan alta como su
 * frecuencia, así que lo que ocupa son sus vatios. Puestas una encima de otra, la altura de la pila es el trabajo, y
 * encima va lo que se escapa.
 *
 * El límite de calor es otra superficie. Una pila ancha llega a ella antes que una estrecha, y por eso el techo es una
 * curva: el producto del ancho por el alto es el mismo en toda ella.
 */
import {
  consumo,
  FRECUENCIA_MAXIMA,
  PASO,
  tensionPara,
  trabajoPorSegundo,
} from '#dominio/instrumentos/ins-frecuencia-y-potencia/modelo.ts';
import type { Estado } from '#dominio/instrumentos/ins-frecuencia-y-potencia/motor.ts';

/** Diez vatios por voltio al cuadrado y gigahercio, que es la cuenta del modelo. */
const VATIOS_POR_AREA = 10;

const enVoltiosAlCuadrado = (frecuencia: number): number => (tensionPara(frecuencia) / 1000) ** 2;

/** Lo que mide el papel. De ancho, el cuadrado de la tensión más alta. De alto, algo más de lo que cabe con la más baja. */
export const ANCHO = enVoltiosAlCuadrado(FRECUENCIA_MAXIMA);
export const ALTO = 14;

const alturaDe = (milivatios: number, ancho: number): number => milivatios / 1000 / VATIOS_POR_AREA / ancho;

export interface Pila {
  /** El cuadrado de la tensión, en V². */
  readonly ancho: number;
  /** Lo que mide de alto cada núcleo. */
  readonly tabla: number;
  /** Hasta dónde llegan los núcleos, y hasta dónde llega lo que se escapa, que va encima. */
  readonly trabajo: number;
  readonly entera: number;
  /** Hasta dónde cabe con este ancho. */
  readonly techo: number;
  readonly cabe: boolean;
}

export function pilaDe(estado: Pick<Estado, 'nucleos' | 'frecuencia' | 'limite'>): Pila {
  const ancho = enVoltiosAlCuadrado(estado.frecuencia);
  const { total } = consumo(estado);
  return {
    ancho,
    tabla: estado.frecuencia / 1000,
    trabajo: trabajoPorSegundo(estado) / 1000,
    entera: alturaDe(total, ancho),
    techo: alturaDe(estado.limite, ancho),
    cabe: total <= estado.limite,
  };
}

/** Los puntos de una línea, con la altura contada desde el suelo del papel. */
type Punto = readonly [ancho: number, alto: number];

const redondo = (numero: number): number => Number(numero.toFixed(3));
const enElPapel = ([ancho, alto]: Punto): string => `${redondo(ancho)} ${redondo(ALTO - alto)}`;
const linea = (puntos: readonly Punto[]): string => `M${puntos.map(enElPapel).join('L')}`;

const TROZOS = 48;

/** La curva del límite, desde donde sale por arriba del papel hasta su orilla. */
export function curvaDelTecho(limite: number): readonly Punto[] {
  const superficie = limite / 1000 / VATIOS_POR_AREA;
  const empieza = superficie / ALTO;
  return Array.from({ length: TROZOS + 1 }, (_, i): Punto => {
    const ancho = empieza + ((ANCHO - empieza) * i) / TROZOS;
    return [ancho, superficie / ancho];
  });
}

/** El disipador: las aletas cuelgan de arriba y todas acaban en la curva. */
export function aletasDe(limite: number): string {
  const curva = curvaDelTecho(limite);
  return curva
    .slice(1, -1)
    .map(([ancho, alto]) =>
      linea([
        [ancho, ALTO],
        [ancho, alto],
      ]),
    )
    .join('');
}

export const trazoDelTecho = (limite: number): string => linea(curvaDelTecho(limite));

/**
 * Por dónde pasa la esquina de la pila al subir la frecuencia, con ese número de núcleos. Al principio va recta hacia
 * arriba, porque la tensión no baja de su mínimo, y luego se tuerce: cada paso pide más tensión.
 */
export function caminoDe({ nucleos, limite }: Pick<Estado, 'nucleos' | 'limite'>): string {
  const puntos: Punto[] = [];
  for (let frecuencia = PASO; frecuencia <= FRECUENCIA_MAXIMA; frecuencia += PASO) {
    const { ancho, entera } = pilaDe({ nucleos, frecuencia, limite });
    const antes = puntos.at(-1);
    if (entera > ALTO) {
      // El último trozo se corta en el borde de arriba.
      if (antes !== undefined) {
        const parte = (ALTO - antes[1]) / (entera - antes[1]);
        puntos.push([antes[0] + (ancho - antes[0]) * parte, ALTO]);
      }
      break;
    }
    puntos.push([ancho, entera]);
  }
  return puntos.length > 1 ? linea(puntos) : '';
}
