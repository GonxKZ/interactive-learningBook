/**
 * La primera llamada da todo el rodeo y la segunda no, y entre una y otra solo ha cambiado una casilla. Las direcciones
 * son las de `ejemplos/enlazador/perezoso`, y cada paso tiende la flecha por la que se va.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Camino =
  | 'llama'
  | 'mira-la-casilla'
  | 'vuelve'
  | 'va-a-la-cabecera'
  | 'lee-las-reservadas'
  | 'pregunta'
  | 'lee-la-nota'
  | 'escribe'
  | 'llega';
export interface Estado {
  /** Si la casilla de `hypotf` tiene ya la dirección de la biblioteca. */
  readonly resuelta: boolean;
  readonly caminos: readonly Camino[];
  readonly mira?: readonly string[];
  /** Lo que se ha ido dejando en la pila para el enlazador dinámico. */
  readonly pila?: 0 | 1 | 2;
  /** Todas las casillas rellenas antes de empezar, y la tabla cerrada. */
  readonly inmediato?: boolean;
}
export const REPOSO: Estado = { resuelta: true, caminos: ['llama', 'mira-la-casilla', 'llega'] };
const antes = (caminos: readonly Camino[], mira: readonly string[], pila: 0 | 1 | 2 = 0): Estado => ({
  resuelta: false,
  caminos,
  mira,
  pila,
});
const despues = (caminos: readonly Camino[], mira: readonly string[]): Estado => ({
  resuelta: true,
  caminos,
  mira,
});
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'primera-llamada': [
    antes(['llama'], ['rapidez']),
    antes(['mira-la-casilla'], ['1040']),
    antes(['vuelve'], ['casilla-4008', '1046']),
    antes(['va-a-la-cabecera'], ['1020', '104b'], 1),
    antes(['lee-las-reservadas'], ['casilla-3ff0', 'casilla-3ff8'], 2),
    antes(['pregunta'], ['dinamico'], 2),
    antes(['lee-la-nota'], ['nota-1']),
    despues(['escribe'], ['casilla-4008']),
    despues(['llega'], ['libm']),
  ],
  'segunda-llamada': [
    despues(['llama'], ['rapidez']),
    despues(['mira-la-casilla'], ['1040']),
    despues([], ['casilla-4008']),
    despues(['llega'], ['libm']),
  ],
  inmediato: [
    antes([], ['dinamico']),
    antes(['lee-la-nota'], ['nota-0', 'nota-1']),
    { ...despues(['escribe'], ['casilla-4000', 'casilla-4008']), inmediato: true },
    { ...despues(['llama', 'mira-la-casilla', 'llega'], ['libm']), inmediato: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.45;
const FILA = 1.95;
const alumbra = (mira: readonly string[] | undefined, id: string): number =>
  mira?.includes(id) === true ? 1 : 0;

/* — La PLT, una instrucción en cada renglón ——————————————————————————————————————— */

const PLT_X = -6.6;
const PLT_ANCHO = 12.6;
const PLT = [
  { pieza: 'ejecutable/plt/cabecera', dice: ['1020 push 3ff0', '1026 jmp *3ff8'] },
  { pieza: 'ejecutable/plt', dice: ['1030 printf'] },
  { pieza: 'ejecutable/plt/hypotf', dice: ['1040 jmp *4008', '1046 push 1', '104b jmp 1020'] },
] as const;
const ENTRE_PARADAS = 0.45;
/** El renglón de cada instrucción, por su dirección. */
const RENGLONES = PLT.flatMap(({ pieza, dice }, grupo) =>
  dice.map((texto) => ({ pieza, texto, grupo, id: texto.slice(0, 4) })),
).map((una, i) => ({ ...una, z: -6.2 + i * FILA + una.grupo * ENTRE_PARADAS }));
const pltZ = (id: string): number => RENGLONES.find((una) => una.id === id)?.z ?? 0;

const plt = ({ mira }: Estado): readonly Solido[] =>
  RENGLONES.map(({ pieza, texto, grupo, id, z }) =>
    caja(id, pieza, [PLT_X, SUELO, z], [PLT_ANCHO, 0.6, FILA - 0.12], 'papel', {
      luz: alumbra(mira, id),
      tono: grupo === 1 ? -0.12 : 0,
      aparte: [0, 1.1, (grupo - 1) * 0.6],
      turno: 0.4,
      impresos: [letra(texto, CUERPO)],
    }),
  );

/* — Lo demás del ejecutable: el salto, a la altura de su parada, y las notas delante ——— */

const CODIGO_X = -18.7;
const NOTAS = [
  { id: 'nota-0', dice: '0 printf 4000', x: -8 },
  { id: 'nota-1', dice: '1 hypotf 4008', x: 5.2 },
] as const;
const NOTAS_Z = 10.2;

function codigoYNotas({ mira }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.1, 0], turno: 0.1 };
  return [
    tarjeta(
      'rapidez',
      'ejecutable/codigo',
      [CODIGO_X, SUELO, pltZ('1040') + 0.4],
      { renglones: ['rapidez', 'jmp 1040'], cuerpo: CUERPO, ancho: 8.2, fondo: 4.2, grosor: 0.5 },
      { ...mas, luz: alumbra(mira, 'rapidez') },
    ),
    ...NOTAS.map(({ id, dice, x }) =>
      tarjeta(
        id,
        'ejecutable/notas',
        [x, SUELO, NOTAS_Z],
        { renglones: [dice], cuerpo: CUERPO, ancho: 12.6, fondo: 2.5, grosor: 0.5 },
        { ...mas, luz: alumbra(mira, id) },
      ),
    ),
  ];
}

/* — La GOT: cada casilla, con su dirección al lado ———————————————————————————————— */

const GOT_X = 6.9;
const GOT_ANCHO = 10.9;
const GUARDA = 6.6;
const ENTRE_CASILLAS = 2.52;
const CASILLAS = ['3fe8', '3ff0', '3ff8', '4000', '4008'] as const;
type Casilla = (typeof CASILLAS)[number];
const casillaZ = (cual: Casilla): number => -5.65 + CASILLAS.indexOf(cual) * ENTRE_CASILLAS;

const loQueGuarda = ({ resuelta, inmediato = false }: Estado): Readonly<Record<Casilla, string>> => ({
  '3fe8': '',
  '3ff0': 'perezoso',
  '3ff8': 'ld-linux',
  '4000': inmediato ? 'printf' : '1036',
  '4008': resuelta ? 'hypotf' : '1046',
});

function got(estado: Estado): readonly Solido[] {
  const guarda = loQueGuarda(estado);
  return CASILLAS.flatMap((cual, i): readonly Solido[] => {
    const pieza =
      i < 3 ? 'ejecutable/got/reservadas' : cual === '4008' ? 'ejecutable/got/hypotf' : 'ejecutable/got';
    const mas: Mas = { aparte: [0, 1.1, 0], turno: 0.7, luz: alumbra(estado.mira, `casilla-${cual}`) };
    const z = casillaZ(cual);
    return [
      caja(`casilla-${cual}`, pieza, [GOT_X, SUELO, z], [GOT_ANCHO, 0.5, ENTRE_CASILLAS - 0.2], 'carton', {
        ...mas,
        luz: 0,
        tono: CLARO,
        impresos: [letra(cual, CUERPO, [-GOT_ANCHO / 2 + 2.1, 0])],
      }),
      caja(
        `guarda-${cual}`,
        pieza,
        [GOT_X + (GOT_ANCHO - GUARDA) / 2 - 0.15, SUELO + 0.5, z],
        [GUARDA, 0.45, ENTRE_CASILLAS - 0.6],
        'papel',
        { ...mas, impresos: guarda[cual] === '' ? [] : [letra(guarda[cual], CUERPO)] },
      ),
    ];
  });
}

/* — Fuera del ejecutable: quien busca y lo que se busca ——————————————————————————— */

const FUERA_X = 18.7;
const LIBM_Z = -3.6;
const DINAMICO_Z = 4.8;

function fuera({ mira }: Estado): readonly Solido[] {
  const bloque = (id: 'dinamico' | 'libm', z: number, renglones: readonly string[]): readonly Solido[] => [
    caja(`mesa-${id}`, id, [FUERA_X, 0, z], [9.4, SUELO, 5.6], 'carton'),
    tarjeta(
      id,
      id,
      [FUERA_X, SUELO, z],
      { renglones, cuerpo: CUERPO, ancho: 8.6, fondo: 4.6, grosor: 1.6 },
      { luz: alumbra(mira, id), aparte: [0, 1.4, 0], turno: 0.9 },
    ),
  ];
  return [
    ...bloque('libm', LIBM_Z, ['libm.so.6', 'hypotf']),
    ...bloque('dinamico', DINAMICO_Z, ['ld-linux', 'busca']),
  ];
}

/** La pila, delante de quien la lee. La parada deja el número de la nota, y la cabecera, el archivo que pregunta. */
const PILA_Z = 10.7;
const PILA_X = FUERA_X - 1;
const EN_LA_PILA = ['1', 'perezoso'] as const;
const pilaZ = (puesto: number): number => PILA_Z - 0.1 + puesto * 1.75;

const pila = ({ pila: cuantas = 0 }: Estado): readonly Solido[] => [
  caja('mesa-de-la-pila', null, [PILA_X, 0, PILA_Z], [7.4, SUELO, 5.6], 'carton'),
  caja('rotulo-de-la-pila', null, [PILA_X, SUELO, PILA_Z - 1.85], [6.8, 0.12, 1.7], 'carton', {
    tono: CLARO,
    impresos: [letra('la pila', CUERPO)],
  }),
  ...EN_LA_PILA.map((_, i) =>
    caja(`puesto-${String(i)}`, null, [PILA_X, SUELO, pilaZ(i)], [6.6, 0.05, 1.6], 'carton', { tono: -0.25 }),
  ),
  ...EN_LA_PILA.slice(0, cuantas).map((texto, i) =>
    caja(
      `pila-${String(i)}`,
      'ejecutable/plt/cabecera',
      [PILA_X, SUELO, pilaZ(i)],
      [6.6, 0.5, 1.6],
      'papel',
      {
        luz: 0.6,
        impresos: [letra(texto, CUERPO)],
      },
    ),
  ),
];

/* — Por dónde se va ——————————————————————————————————————————————————————————————— */

const ALTO_PLT = SUELO + 0.6;
const ALTO_GOT = SUELO + 0.95;
const PLT_I = PLT_X - PLT_ANCHO / 2;
const PLT_D = PLT_X + PLT_ANCHO / 2;
const GOT_I = GOT_X - GOT_ANCHO / 2;
const GOT_D = GOT_X + GOT_ANCHO / 2;

interface Tramo {
  readonly id: string;
  readonly camino: Camino;
  readonly pieza: string;
  readonly de: V3;
  readonly a: V3;
  readonly arco: number;
}
const TRAMOS: readonly Tramo[] = [
  {
    id: 'llama',
    camino: 'llama',
    pieza: 'ejecutable/codigo',
    de: [CODIGO_X + 3.8, SUELO + 0.5, pltZ('1040') + 1.3],
    a: [PLT_I + 0.15, ALTO_PLT, pltZ('1040')],
    arco: 0.9,
  },
  {
    id: 'mira-la-casilla',
    camino: 'mira-la-casilla',
    pieza: 'ejecutable/plt/hypotf',
    de: [PLT_D - 0.3, ALTO_PLT, pltZ('1040')],
    a: [GOT_I + 0.05, ALTO_GOT - 0.4, casillaZ('4008') - 0.4],
    arco: 1.4,
  },
  {
    id: 'vuelve',
    camino: 'vuelve',
    pieza: 'ejecutable/got/hypotf',
    de: [GOT_I + 0.05, ALTO_GOT - 0.4, casillaZ('4008') + 0.4],
    a: [PLT_D - 0.3, ALTO_PLT, pltZ('1046')],
    arco: 1.2,
  },
  {
    id: 'va-a-la-cabecera',
    camino: 'va-a-la-cabecera',
    pieza: 'ejecutable/plt/hypotf',
    de: [PLT_D - 0.3, ALTO_PLT, pltZ('104b')],
    a: [PLT_D - 0.3, ALTO_PLT, pltZ('1020')],
    // Más alto, su sombra se iría al hueco de al lado.
    arco: 0.7,
  },
  ...(['3ff0', '3ff8'] as const).map((cual, i): Tramo => ({
    id: `lee-${cual}`,
    camino: 'lee-las-reservadas',
    pieza: 'ejecutable/plt/cabecera',
    de: [PLT_D - 0.3, ALTO_PLT, pltZ(i === 0 ? '1020' : '1026')],
    a: [GOT_I + 0.05, ALTO_GOT - 0.4, casillaZ(cual)],
    arco: 1.1,
  })),
  // Lo que hay en la segunda casilla va a la pila, por fuera de la tabla.
  {
    id: 'guarda-el-archivo',
    camino: 'lee-las-reservadas',
    pieza: 'ejecutable/got/reservadas',
    de: [GOT_D - 0.4, ALTO_GOT, casillaZ('3ff0')],
    a: [PILA_X - 3.1, SUELO + 0.5, pilaZ(1)],
    arco: 0.8,
  },
  {
    id: 'pregunta',
    camino: 'pregunta',
    pieza: 'ejecutable/plt/cabecera',
    de: [GOT_D - 0.4, ALTO_GOT, casillaZ('3ff8')],
    a: [FUERA_X - 4.1, SUELO + 1.6, DINAMICO_Z - 1.2],
    arco: 1.3,
  },
  {
    id: 'lee-la-nota',
    camino: 'lee-la-nota',
    pieza: 'dinamico',
    de: [FUERA_X - 4, SUELO + 1.6, DINAMICO_Z + 1.8],
    a: [NOTAS[1].x + 6, SUELO + 0.5, NOTAS_Z - 0.3],
    arco: 1,
  },
  {
    id: 'escribe',
    camino: 'escribe',
    pieza: 'dinamico',
    de: [FUERA_X - 4, SUELO + 1.6, DINAMICO_Z + 0.6],
    a: [GOT_D - 0.5, ALTO_GOT, casillaZ('4008') + 0.4],
    arco: 1,
  },
  {
    id: 'llega',
    camino: 'llega',
    pieza: 'ejecutable/got/hypotf',
    de: [GOT_D - 0.5, ALTO_GOT, casillaZ('4008') - 0.5],
    a: [FUERA_X - 4.1, SUELO + 1.6, LIBM_Z + 1.2],
    arco: 1.4,
  },
];

function solidos(estado: Estado): readonly Solido[] {
  const dentro = [...codigoYNotas(estado), ...plt(estado), ...got(estado)];
  return [
    bandeja('mesa-del-ejecutable', 'ejecutable', dentro, { margen: 0.6, grosor: SUELO }),
    ...dentro,
    ...fuera(estado),
    ...pila(estado),
    // Con todo relleno, la página de la tabla deja de poderse escribir.
    ...(estado.inmediato === true
      ? [
          tarjeta(
            'precinto',
            'ejecutable/got',
            [GOT_X, SUELO, casillaZ('4008') + 2.4],
            { renglones: ['solo lectura'], cuerpo: CUERPO, ancho: GOT_ANCHO, fondo: 2, grosor: 0.5 },
            { luz: 0.6, aparte: [0, 1.1, 0], turno: 0.7 },
          ),
        ]
      : []),
    ...TRAMOS.flatMap(({ id, camino, pieza, de, a, arco }) =>
      flecha(
        id,
        pieza,
        de,
        a,
        { arco, radio: 0.13, tendida: estado.caminos.includes(camino) },
        { luz: estado.mira !== undefined && estado.caminos.includes(camino) ? 1 : 0 },
      ),
    ),
  ];
}

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 56 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
