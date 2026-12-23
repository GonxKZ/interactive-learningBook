/**
 * Dos entradas de 64 bits, una detrás de otra: la de x86-64 al fondo y la de Sv39 delante.
 *
 * Un bloque por bit, 64 en cada fila, y encendidos los que valen 1. Cada grupo va en su tarjeta de papel, y un hilo
 * une los que significan lo mismo. Donde los hilos se cruzan es donde las dos arquitecturas eligieron otro orden.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { bloquesDe, centroDe } from './bits.ts';
import type { Grupo } from './bits.ts';
import lamina from './lamina.ts';

export const RECORRIDOS = ['leer-067', 'sacar-el-marco-de-sv39'] as const;

export interface Estado {
  readonly recorrido: (typeof RECORRIDOS)[number];
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'leer-067', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

const X86 = 0x800000000009a067n;
const SV39 = 0x21fcf45bn;

const grupo = (pieza: string, texto: string, alto: number, bajo = alto) => ({ pieza, texto, alto, bajo });

const FILAS = [
  {
    id: 'x86',
    titulo: 'x86-64',
    valor: X86,
    z: -6,
    y: 1.2,
    fuera: 1,
    grupos: [
      grupo('no-ejecutar', 'XD', 63),
      grupo('clave', 'clave', 62, 59),
      grupo('libres-altos', '', 58, 52),
      grupo('marco', 'marco', 51, 12),
      grupo('libres', '', 11, 9),
      grupo('global', 'G', 8),
      grupo('clase', '', 7),
      grupo('modificada', 'D', 6),
      grupo('accedida', 'A', 5),
      grupo('clase', '', 4, 3),
      grupo('usuario', 'U', 2),
      grupo('escritura', 'W', 1),
      grupo('presente', 'P', 0),
    ],
  },
  {
    id: 'sv39',
    titulo: 'Sv39',
    valor: SV39,
    z: 6,
    y: 0,
    fuera: -1,
    grupos: [
      grupo('reservados', '', 63, 54),
      grupo('marco', 'marco', 53, 10),
      grupo('software', '', 9, 8),
      grupo('modificada', 'D', 7),
      grupo('accedida', 'A', 6),
      grupo('global', 'G', 5),
      grupo('usuario', 'U', 4),
      grupo('ejecutar', 'X', 3),
      grupo('escritura', 'W', 2),
      grupo('leer', 'R', 1),
      grupo('valida', 'V', 0),
    ],
  },
] as const;

const PASO = 1;
const PAREJAS = [
  ['marco', 'marco'],
  ['modificada', 'modificada'],
  ['accedida', 'accedida'],
  ['global', 'global'],
  ['usuario', 'usuario'],
  ['escritura', 'escritura'],
  ['presente', 'valida'],
  ['libres', 'software'],
  ['no-ejecutar', 'ejecutar'],
] as const;

const conPieza = (fila: string, { pieza, alto, bajo }: Grupo): Grupo => ({
  pieza: `${fila}/${pieza}`,
  alto,
  bajo,
});

const FILAS_EN_SOLIDOS: readonly Solido[] = FILAS.flatMap(({ id, titulo, valor, z, y, fuera, grupos }) => [
  {
    id,
    pieza: id,
    forma: 'caja' as const,
    en: [0, y, z] as const,
    mide: [66, 0.4, 5.4] as const,
    material: 'carton' as const,
    impresos: [{ texto: titulo, en: [-30, 1.9] as const, cuerpo: 1.3 }],
  },
  ...grupos.flatMap((uno, i): readonly Solido[] => {
    const suyo = conPieza(id, uno);
    const ancho = (uno.alto - uno.bajo + 1) * PASO;
    // Los grupos vecinos se apartan a distinta altura, para que quepan los rótulos.
    const aparte: V3 = [0, 2 + (i % 2) * 4, fuera * -1.5];
    const turno = i / grupos.length;
    return [
      {
        id: `${id}/${uno.alto}/tarjeta`,
        pieza: suyo.pieza,
        forma: 'caja',
        en: [centroDe(suyo, 0, PASO), y + 0.4, z - 0.4],
        mide: [ancho - 0.12, 0.15, 3.2],
        material: 'papel',
        tono: i % 2 === 0 ? 0.3 : -0.15,
        aparte,
        turno,
        ...(uno.texto === ''
          ? {}
          : {
              impresos: [
                {
                  texto: uno.texto,
                  en: [0, 1] as const,
                  cuerpo: ancho > 3 ? 1.1 : uno.texto.length > 1 ? 0.65 : 0.95,
                },
              ],
            }),
      },
      {
        ...bloquesDe(
          { id: `${id}/${uno.alto}`, valor, edicion: 0, en: [0, y + 0.55, z - 1], paso: PASO, lado: 1.4 },
          suyo,
        ),
        aparte,
        turno,
      },
    ];
  }),
]);

const HILOS: readonly Solido[] = PAREJAS.flatMap(([deX86, deSv39]): readonly Solido[] => {
  const [arriba, abajo] = FILAS;
  const una = arriba.grupos.find(({ pieza }) => pieza === deX86);
  const otra = abajo.grupos.find(({ pieza }) => pieza === deSv39);
  if (una === undefined || otra === undefined) return [];
  return [
    {
      id: `hilo-${deX86}`,
      pieza: `x86/${deX86}`,
      forma: 'hilo',
      en: [centroDe(una, 0, PASO), arriba.y + 0.5, arriba.z + 2.8],
      hasta: [centroDe(otra, 0, PASO), abajo.y + 0.5, abajo.z - 2.8],
      radio: 0.09,
      arco: 1.2,
      material: deX86 === 'no-ejecutar' ? 'cobre' : 'papel',
    },
  ];
});

/** La tarjeta de la que habla el paso se levanta con sus bits. */
const SUBE = 1.6;
const levantar = (solido: Solido): Solido => {
  const [x, y, z] = solido.en;
  return { ...solido, en: [x, y + SUBE, z] };
};

const piezaDe = ({ recorrido, paso }: Estado): string | undefined =>
  paso === null ? undefined : lamina.recorridos.find(({ id }) => id === recorrido)?.pasos[paso]?.pieza;

export function montaje(estado: Estado): Montaje {
  const pieza = piezaDe(estado);
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 0], distancia: 86, grados: -4, altura: 48 },
    solidos: [
      ...FILAS_EN_SOLIDOS.map((solido) => (solido.pieza === pieza ? levantar(solido) : solido)),
      ...HILOS,
    ],
  };
}

/**
 * En una página estrecha no caben los 64 bits a un tamaño que se pueda leer. En reposo se miran los de abajo, que
 * son los que cambian de sitio de una arquitectura a otra, y con un recorrido, el grupo del paso.
 */
export function poseEstrecha(estado: Estado): Pose {
  const pieza = piezaDe(estado);
  const suya = FILAS_EN_SOLIDOS.find((solido) => solido.pieza === pieza && solido.forma === 'caja');
  if (pieza === undefined || suya === undefined)
    return { mira: [22, 1, 0], distancia: 38, grados: -4, altura: 48 };
  const [x, y, z] = suya.en;
  const ancho = suya.forma === 'caja' ? suya.mide[0] : 0;
  return ancho < 12
    ? { mira: [x, y, z], distancia: 24, grados: -4, altura: 48 }
    : // El marco no cabe entero. Se mira su final, que es donde están los unos.
      { mira: [x + ancho / 2 - 12, y, z], distancia: 46, grados: -4, altura: 48 };
}
