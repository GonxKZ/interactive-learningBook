/**
 * Letras del sistema que hacen de respaldo mientras llega la propia, o si no llega.
 *
 * Se eligen las familias de Microsoft que traen Windows y macOS y sus gemelas libres de Linux
 * (Liberation 2, hechas para ocupar exactamente lo mismo). Al respaldo se le aplica `size-adjust`
 * para que un renglón suyo mida lo que mide uno de la letra del libro, y las métricas verticales de
 * la letra del libro para que la línea base caiga en el mismo sitio. Así, si alguna vez se ve el
 * respaldo, el texto ocupa casi las mismas líneas.
 */
import type { Medidas } from './sfnt.ts';

/** Prosa corriente del libro para promediar anchos: letras, tildes, cifras y puntuación en su proporción. */
export const TEXTO_DE_REFERENCIA =
  'Cuando un programa en C llama a una función, el compilador ya ha decidido dónde vive cada variable: ' +
  'unas en registros, otras en la pila y alguna en memoria estática. El procesador no ve nombres ni ' +
  'ámbitos, solo direcciones, bytes y saltos. Para seguir ese camino hace falta leer código fuente, ' +
  'árboles, instrucciones y volcados de memoria (0x7ffd, 4096 bytes, 64 KiB) sin perder el hilo, por pequeño ' +
  'que sea el paso. ¿Qué pasa con una variable local cuando su función termina? Que su sitio en la pila queda ' +
  'libre y la siguiente llamada lo reutiliza; por eso un puntero a ella deja de ser válido.';

/** Avance medio por carácter del texto, en emes. */
export function anchoMedio(medidas: Medidas, texto: string): number {
  // Por puntos de código: un carácter fuera del plano básico cuenta una vez.
  const caracteres = Array.from(texto);
  if (caracteres.length === 0) throw new RangeError('No se puede promediar un texto vacío');
  const total = caracteres.reduce((suma, caracter) => {
    const ancho = medidas.ancho(caracter.codePointAt(0) ?? 0);
    if (ancho === undefined) throw new RangeError(`La fuente no tiene «${caracter}»`);
    return suma + ancho;
  }, 0);
  return total / medidas.unidadesPorEm / caracteres.length;
}

export interface MetricasDeLetra {
  readonly unidadesPorEm: number;
  readonly ascendente: number;
  readonly descendente: number;
  readonly separacion: number;
  /** Medido con `anchoMedio` sobre el texto de referencia. */
  readonly anchoMedio: number;
}

/** Valores de `size-adjust` y de las tres métricas verticales, como fracción (1 = 100 %). */
export interface Ajustes {
  readonly tamano: number;
  readonly ascendente: number;
  readonly descendente: number;
  readonly separacion: number;
}

/**
 * El navegador aplica `size-adjust` también a las métricas sobrescritas, así que se dividen por él
 * para que, ya escaladas, coincidan con las de la letra del libro.
 */
export function ajustesDeRespaldo(objetivo: MetricasDeLetra, anchoDelRespaldo: number): Ajustes {
  const tamano = objetivo.anchoMedio / anchoDelRespaldo;
  const enEmes = (unidades: number): number => unidades / objetivo.unidadesPorEm / tamano;
  return {
    tamano,
    ascendente: enEmes(objetivo.ascendente),
    descendente: enEmes(objetivo.descendente),
    separacion: enEmes(objetivo.separacion),
  };
}

export type Variante = 'normal' | 'cursiva' | 'negrita' | 'negrita-cursiva';

export interface Respaldo {
  readonly variante: Variante;
  /** Nombres completos y PostScript con que `local()` encuentra la letra en el sistema. */
  readonly locales: readonly string[];
  readonly anchoMedio: number;
  /** Archivo y versión en que se midió `anchoMedio`. */
  readonly medidoEn: string;
}

/**
 * Anchos medidos con `anchoMedio` y comprobados con fontTools 4.65 sobre los archivos de Liberation 2.1.5.
 * Liberation ocupa lo mismo que Times New Roman, Arial y Courier New letra a letra, así que la medida vale
 * para las seis familias.
 */
export const RESPALDOS = {
  texto: [
    {
      variante: 'normal',
      locales: ['Times New Roman', 'TimesNewRomanPSMT', 'Liberation Serif', 'LiberationSerif'],
      anchoMedio: 0.3979106486344538,
      medidoEn: 'LiberationSerif-Regular.ttf 2.1.5',
    },
    {
      variante: 'cursiva',
      locales: [
        'Times New Roman Italic',
        'TimesNewRomanPS-ItalicMT',
        'Liberation Serif Italic',
        'LiberationSerif-Italic',
      ],
      anchoMedio: 0.4030248818277311,
      medidoEn: 'LiberationSerif-Italic.ttf 2.1.5',
    },
    {
      variante: 'negrita',
      locales: [
        'Times New Roman Bold',
        'TimesNewRomanPS-BoldMT',
        'Liberation Serif Bold',
        'LiberationSerif-Bold',
      ],
      anchoMedio: 0.421847918855042,
      medidoEn: 'LiberationSerif-Bold.ttf 2.1.5',
    },
    {
      variante: 'negrita-cursiva',
      locales: [
        'Times New Roman Bold Italic',
        'TimesNewRomanPS-BoldItalicMT',
        'Liberation Serif Bold Italic',
        'LiberationSerif-BoldItalic',
      ],
      anchoMedio: 0.41046070772058824,
      medidoEn: 'LiberationSerif-BoldItalic.ttf 2.1.5',
    },
  ],
  interfaz: [
    {
      variante: 'normal',
      locales: ['Arial', 'ArialMT', 'Liberation Sans', 'LiberationSans'],
      anchoMedio: 0.4419930081407563,
      medidoEn: 'LiberationSans-Regular.ttf 2.1.5',
    },
    {
      variante: 'negrita',
      locales: ['Arial Bold', 'Arial-BoldMT', 'Liberation Sans Bold', 'LiberationSans-Bold'],
      anchoMedio: 0.47427291228991597,
      medidoEn: 'LiberationSans-Bold.ttf 2.1.5',
    },
  ],
  codigo: [
    {
      variante: 'normal',
      locales: ['Courier New', 'CourierNewPSMT', 'Liberation Mono', 'LiberationMono'],
      anchoMedio: 0.60009765625,
      medidoEn: 'LiberationMono-Regular.ttf 2.1.5',
    },
  ],
} as const satisfies Record<'texto' | 'interfaz' | 'codigo', readonly Respaldo[]>;

/** La variante del sistema más parecida a una cara: de 600 en adelante, la negrita. */
export function varianteDe(peso: number, estilo: 'normal' | 'italic'): Variante {
  const negrita = peso >= 600;
  if (estilo === 'italic') return negrita ? 'negrita-cursiva' : 'cursiva';
  return negrita ? 'negrita' : 'normal';
}
