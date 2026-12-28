/** Hasta dónde puede tardar y pesar una página del libro, y cuáles se pasan. */

export interface Notas {
  readonly rendimiento: number;
  readonly accesibilidad: number;
  readonly practicas: number;
  readonly buscadores: number;
}

/** Lo que ha salido de una página: la mediana de varias veces. `null` es que no se ha podido medir. */
export interface Medida {
  readonly pagina: string;
  readonly veces: number;
  /** Milisegundos hasta que se pinta lo más grande de la primera pantalla (LCP). */
  readonly pintura: number | null;
  /** Milisegundos que tarda en verse la respuesta más lenta al tocar algo (INP). */
  readonly respuesta: number | null;
  /** Cuánto se mueve la página sin que nadie la toque (CLS). */
  readonly movimiento: number | null;
  /** Milisegundos en que la página está tan ocupada que no atendería un toque (TBT). */
  readonly bloqueo: number | null;
  /** Bytes de JavaScript, comprimidos, antes de tocar nada. */
  readonly codigo: number | null;
  readonly notas: Notas;
  /** De dónde sale lo que se pasa: el gesto más lento, y las reglas que bajan una nota. */
  readonly detalles: readonly string[];
}

export interface Incumplido {
  readonly que: string;
  readonly limite: string;
  readonly sale: string;
}

type Cantidad = 'pintura' | 'respuesta' | 'movimiento' | 'bloqueo' | 'codigo';

/** Hay que quedarse por debajo. El movimiento se redondea antes a dos decimales, como lo cuenta el navegador. */
export const LIMITES = {
  pintura: 1000,
  respuesta: 50,
  movimiento: 0.005,
  bloqueo: 50,
  codigo: 60_000,
} as const satisfies Readonly<Record<Cantidad, number>>;
const NOTA = 100;

const NOMBRES: Readonly<Record<Cantidad, string>> = {
  pintura: 'lo más grande se pinta',
  respuesta: 'respuesta a un toque',
  movimiento: 'lo que se mueve solo',
  bloqueo: 'hilo ocupado',
  codigo: 'código al abrir',
};
const CANTIDADES = [
  'pintura',
  'respuesta',
  'movimiento',
  'bloqueo',
  'codigo',
] as const satisfies readonly Cantidad[];
const NOTAS = [
  'rendimiento',
  'accesibilidad',
  'practicas',
  'buscadores',
] as const satisfies readonly (keyof Notas)[];

const numero = (valor: number, decimales: number): string =>
  String(Number(valor.toFixed(decimales))).replace('.', ',');

function escribir(cual: Cantidad, valor: number | null): string {
  if (valor === null || Number.isNaN(valor)) return 'sin medir';
  if (cual === 'movimiento') return numero(valor, 2);
  if (cual === 'codigo') return `${numero(valor / 1000, 1)} kB`;
  return `${numero(valor, 0)} ms`;
}
const limiteDe = (cual: Cantidad): string =>
  cual === 'movimiento' ? '0' : `menos de ${escribir(cual, LIMITES[cual])}`;
/** Se pregunta por lo que cumple: un número que no es un número no está ni por debajo ni por encima de nada. */
const sePasa = (cual: Cantidad, valor: number | null): boolean => valor === null || !(valor < LIMITES[cual]);
const escribirNota = (nota: number): string => (Number.isNaN(nota) ? 'sin medir' : numero(nota, 0));

export function incumplidos(medida: Medida): readonly Incumplido[] {
  return [
    ...CANTIDADES.filter((cual) => sePasa(cual, medida[cual])).map((cual) => ({
      que: NOMBRES[cual],
      limite: limiteDe(cual),
      sale: escribir(cual, medida[cual]),
    })),
    ...NOTAS.filter((cual) => !(medida.notas[cual] >= NOTA)).map((cual) => ({
      que: `nota de ${cual === 'practicas' ? 'buenas prácticas' : cual}`,
      limite: String(NOTA),
      sale: escribirNota(medida.notas[cual]),
    })),
  ];
}

/**
 * La de en medio. Si son pares, la peor de las dos: una mejora no puede venir de medir una vez menos. La que falta cuenta
 * como la peor de todas, y si es ella la de en medio, no hay medida.
 */
export function mediana(medidas: readonly (number | null)[]): number | null {
  const ordenadas = medidas
    .map((medida) => (medida === null || Number.isNaN(medida) ? Infinity : medida))
    .toSorted((una, otra) => una - otra);
  const suya = ordenadas[Math.floor(ordenadas.length / 2)];
  return suya === undefined || suya === Infinity ? null : suya;
}

const CABECERA = [
  '| Página | Lo más grande | Un toque | Se mueve | Hilo ocupado | Código | Notas |',
  '|---|---|---|---|---|---|---|',
];

/** Una tabla para el resumen de GitHub. Lo que se pasa de su límite va en negrita. */
export function enTabla(medidas: readonly Medida[]): string {
  const renglones = medidas.map((medida) => {
    const cantidades = CANTIDADES.map((cual) => {
      const dicho = escribir(cual, medida[cual]);
      return sePasa(cual, medida[cual]) ? `**${dicho}**` : dicho;
    });
    const notas = NOTAS.map((cual) => escribirNota(medida.notas[cual])).join(' / ');
    return `| ${[medida.pagina, ...cantidades, notas].join(' | ')} |`;
  });
  return [...CABECERA, ...renglones].join('\n');
}
