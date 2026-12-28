/**
 * Las veintiuna novedades del lenguaje que se prueban en el capítulo, con la versión en la que cada tabla dice que llegan.
 * Están en el orden de su matriz, y con los mismos nombres.
 */
import type { Compilador } from './estado.ts';

export type Como = 'no' | 'a medias' | 'sí';

interface Llegada {
  readonly desde: number;
  readonly como: Exclude<Como, 'no'>;
  /** Lo que le falta, o lo que pide. */
  readonly nota?: string;
  /** Lo mismo en dos palabras, para decir en qué versión llega. */
  readonly pide?: string;
}

export interface Novedad {
  readonly id: string;
  /** Lo que se escribe en su casilla. */
  readonly sigla: string;
  readonly nombre: string;
  readonly documento: string;
  readonly gcc: readonly Llegada[];
  readonly clang: readonly Llegada[];
  /** Lo que dice otra tabla, si no dice lo mismo. */
  readonly otraTabla?: string;
}

type Cuando = number | null | readonly Llegada[];
const llegadas = (cuando: Cuando): readonly Llegada[] => {
  if (cuando === null) return [];
  return typeof cuando === 'number' ? [{ desde: cuando, como: 'sí' }] : cuando;
};

const novedad = (
  id: string,
  sigla: string,
  nombre: string,
  documento: string,
  gcc: Cuando,
  clang: Cuando,
  otraTabla?: string,
): Novedad => ({
  id,
  sigla,
  nombre,
  documento,
  gcc: llegadas(gcc),
  clang: llegadas(clang),
  ...(otraTabla === undefined ? {} : { otraTabla }),
});

export const NOVEDADES: readonly Novedad[] = [
  novedad('indexar', '…[0]', 'indexar un paquete', 'P2662R3', 15, 19),
  novedad('sin-nombre', '_', 'una variable sin nombre, `_`', 'P2169R4', 14, 18),
  novedad('mensaje', 'msg', 'un mensaje hecho en `static_assert`', 'P2741R3', 14, 17),
  novedad('motivo', '=del', 'el motivo de un `= delete`', 'P2573R2', 15, 19),
  novedad(
    'en-un-if',
    'if[]',
    'repartir un objeto en un `if`',
    'P0963R3',
    15,
    21,
    'La de cppreference dice que Clang la aceptaba en parte desde mucho antes.',
  ),
  novedad('new', 'new', '`new` en un sitio dado, al compilar', 'P2747R2', 15, 20),
  novedad('amigos', 'fr…', 'un paquete entero de amigos', 'P2893R3', 15, 20),
  novedad('embed', '#emb', 'los bytes de un archivo, `#embed`', 'P1967R14', 15, [
    {
      desde: 19,
      como: 'a medias',
      nota: 'Lo tiene para C, y en C++ avisa de que es una extensión suya. En la tabla de C de Clang está en la 19, y así se ha visto con la 21.1.',
    },
    { desde: 24, como: 'sí' },
  ]),
  novedad('atributo', '[[ ]]', 'un atributo en una ligadura', 'P0609R3', 15, 19),
  novedad('void', 'void*', 'leer desde un `void*`, al compilar', 'P2738R1', 14, 17),
  novedad('paquete', '[…x]', 'un paquete en una ligadura', 'P1061R10', 16, 21),
  novedad('plegadas', '&&…', 'comparar restricciones plegadas', 'P2963R3', null, 19),
  novedad('indeterminado', '[[?]]', '`[[indeterminate]]`', 'P2795R5', 16, null),
  novedad('excepciones', 'throw', 'lanzar y recoger, al compilar', 'P3068R5', 16, null),
  novedad('virtual', 'virt', 'una base virtual, al compilar', 'P3533R2', 16, 24),
  novedad(
    'ligadura',
    'cx[ ]',
    'una ligadura `constexpr`',
    'P2686R4',
    [{ desde: 16, como: 'a medias', nota: 'Sin las referencias a variables `constexpr`.' }],
    null,
    'La de cppreference dice que Clang la tiene en parte desde la 22.',
  ),
  novedad('union', 'union', 'una unión con un `string` dentro', 'P3074R7', 17, null),
  novedad(
    'concepto',
    '<C>',
    'un concepto como parámetro',
    'P2841R7',
    null,
    null,
    'La de cppreference dice que Clang la tiene en parte desde la 22.',
  ),
  novedad('contratos', 'pre', 'contratos', 'P2900R14', 16, null),
  novedad(
    'reflexion',
    '^^',
    'reflexión',
    'P2996R13',
    [
      {
        desde: 16,
        como: 'sí',
        nota: 'Hay que pedirla con `-freflection`.',
        pide: 'con `-freflection`',
      },
      { desde: 17, como: 'sí' },
    ],
    null,
  ),
  novedad('repetir', 'for…', 'repetir al compilar, `template for`', 'P1306R5', 16, [
    {
      desde: 23,
      como: 'a medias',
      nota: 'Una de sus formas, la que recorre con iteradores, todavía da un error.',
    },
  ]),
];

/** Lo último que dice la tabla de ese compilador hasta esa versión. */
export const llegadaDe = (cual: Compilador, version: number, uno: Novedad): Llegada | null =>
  uno[cual].findLast((llegada) => llegada.desde <= version) ?? null;

export const comoEsta = (cual: Compilador, version: number, uno: Novedad): Como =>
  llegadaDe(cual, version, uno)?.como ?? 'no';

/** Las que se pueden usar, aunque sea a medias. */
export const lasQueTiene = (cual: Compilador, version: number): readonly Novedad[] =>
  NOVEDADES.filter((uno) => comoEsta(cual, version, uno) !== 'no');

export const lasDeLosDos = ({ gcc, clang }: Readonly<Record<Compilador, number>>): readonly Novedad[] =>
  lasQueTiene('gcc', gcc).filter((uno) => comoEsta('clang', clang, uno) !== 'no');
