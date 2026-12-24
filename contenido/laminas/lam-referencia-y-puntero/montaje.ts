/**
 * Dos pisos. Arriba, en el programa, tres papeles con su línea de código. Abajo, en la máquina, solo dos cosas: el entero y
 * el puntero. Los hilos de `nota` y de `r` acaban en la misma caja, y debajo de `r` el suelo está vacío, porque una
 * referencia así no ocupa sitio. El de `p` va a una caja suya, y de ahí sale otro hasta la dirección del entero.
 *
 * Delante está la llamada. Por la izquierda llega `poner(nota)` y por la derecha `poner(&nota)`, y las dos dejan en `rdi` el
 * mismo número. Los bytes del entero van en el orden de un x86-64.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Hay = 'nota' | 'r' | 'direccion' | 'p';

export interface Estado {
  readonly hay: readonly Hay[];
  readonly llamadas: readonly ('referencia' | 'puntero')[];
  readonly luz: readonly string[];
}

const TODO: Estado = { hay: ['nota', 'r', 'direccion', 'p'], llamadas: [], luz: [] };
export const REPOSO: Estado = { ...TODO, llamadas: ['referencia', 'puntero'] };

export const estadoDelPaso = pasosDe<Estado>({
  'del-programa-a-la-memoria': [
    { ...TODO, hay: [], luz: ['memoria/entero'] },
    { ...TODO, hay: ['nota'], luz: ['programa/identificador'] },
    { ...TODO, hay: ['nota', 'r'], luz: ['programa/referencia'] },
    { ...TODO, hay: ['nota', 'r', 'direccion'], luz: ['memoria/direccion'] },
    { ...TODO, luz: ['programa/puntero'] },
  ],
  'al-llamar': [
    { ...TODO, llamadas: ['referencia'], luz: ['programa/referencia'] },
    { ...REPOSO, luz: ['programa/puntero'] },
    { ...REPOSO, luz: ['memoria/registro'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.5;
const ESTANTE = 3.3;
const MITAD = 20.2;
const FONDO = -8.4;
const PARED = -4;
const DELANTE = 8.8;
const X = { r: -12.9, nota: 0, p: 12.9 } as const;
const Z = { escrito: -6.3, caja: -0.6, bytes: 1.65, direccion: 3.6, llamada: 7 } as const;
const DIRECCION = '…e4c';
/** El 7 de cuatro bytes, con el que menos vale delante. */
const BYTES = ['07', '00', '00', '00'] as const;
const BYTE = 2;

const ARRIBA: Mas = { aparte: [0, 2.6, -1.4], turno: 0 };
const ABAJO: Mas = { aparte: [0, 0.8, 0], turno: 0.5 };
const LLAMADA: Mas = { aparte: [0, 0.6, 1.6], turno: 0.3 };

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const PISOS: readonly Solido[] = [
  caja('suelo', 'memoria', [0, 0, (FONDO + DELANTE) / 2], [2 * MITAD, SUELO, DELANTE - FONDO], 'carton', {
    tono: -0.35,
  }),
  caja('suelo/rotulo', 'memoria', [X.r, SUELO, 0.4], [12, 0.05, 2.2], 'carton', {
    tono: -0.35,
    impresos: [letra('en la máquina', 1.6, [0, 0], { letra: 'interfaz' })],
  }),
  caja(
    'estante',
    'programa',
    [0, SUELO, (FONDO + PARED) / 2],
    [2 * MITAD, ESTANTE - SUELO, PARED - FONDO],
    'carton',
    { tono: 0.15, ...ARRIBA },
  ),
  caja('estante/rotulo', 'programa', [6.4, (ESTANTE + SUELO) / 2, PARED], [11, 0.05, 2], 'carton', {
    tono: 0.15,
    giro: [90, 0, 0],
    impresos: [letra('en el programa', 1.6, [0, 0], { letra: 'interfaz' })],
    ...ARRIBA,
  }),
];

const escrito = (
  id: string,
  pieza: string,
  x: number,
  ancho: number,
  texto: string,
  estado: Estado,
): Solido =>
  caja(id, pieza, [x, ESTANTE, Z.escrito], [ancho, 0.5, 2.7], 'papel', {
    luz: enciende(estado, pieza),
    impresos: [letra(texto, 1.45)],
    ...ARRIBA,
  });

const hilo = (
  id: string,
  pieza: string,
  [de, a]: readonly [V3, V3],
  estado: Estado,
  { arco = 0.5, mas = {} }: { readonly arco?: number; readonly mas?: Mas } = {},
): readonly Solido[] =>
  flecha(id, pieza, de, a, { arco, radio: 0.1 }, { luz: enciende(estado, pieza), ...mas });

/** El entero, con sus bytes delante. */
function entero(estado: Estado): readonly Solido[] {
  const luz = enciende(estado, 'memoria/entero');
  return [
    caja('entero', 'memoria/entero', [X.nota, SUELO, Z.caja], [4 * BYTE, 1.5, 2.6], 'laca', {
      luz,
      impresos: [letra('7', 1.9)],
      ...ABAJO,
    }),
    ...BYTES.map((texto, i) =>
      caja(
        `entero/${String(i)}`,
        'memoria/entero',
        [X.nota + (i - 1.5) * BYTE, SUELO, Z.bytes],
        [BYTE - 0.12, 0.5, 1.6],
        'papel',
        { luz, tono: i % 2 === 0 ? 0.1 : -0.1, impresos: [letra(texto, 1.3)], ...ABAJO },
      ),
    ),
  ];
}

function nombres(estado: Estado): readonly Solido[] {
  const { hay } = estado;
  const delEntero = SUELO + 1.5;
  return [
    ...(hay.includes('nota')
      ? [
          escrito('nota', 'programa/identificador', X.nota, 8, 'nota', estado),
          ...hilo(
            'nota/hilo',
            'programa/identificador',
            [
              [X.nota, ESTANTE + 0.5, Z.escrito + 1.2],
              [X.nota, delEntero, Z.caja - 1.2],
            ],
            estado,
            { mas: ARRIBA },
          ),
        ]
      : []),
    ...(hay.includes('r')
      ? [
          escrito('r', 'programa/referencia', X.r, 13.8, 'int& r = nota;', estado),
          ...hilo(
            'r/hilo',
            'programa/referencia',
            [
              [X.r + 6.4, ESTANTE + 0.5, Z.escrito + 1.1],
              [X.nota - 3.5, delEntero, Z.caja - 0.8],
            ],
            estado,
            { mas: ARRIBA },
          ),
        ]
      : []),
    ...(hay.includes('direccion')
      ? [
          caja(
            'direccion',
            'memoria/direccion',
            [X.nota - 1.5 * BYTE, SUELO, Z.direccion],
            [5, 0.35, 1.8],
            'cobre',
            { luz: enciende(estado, 'memoria/direccion'), impresos: [letra(DIRECCION, 1.4)], ...ABAJO },
          ),
          ...hilo(
            'direccion/hilo',
            'memoria/direccion',
            [
              [X.nota - 1.5 * BYTE, SUELO + 0.35, Z.direccion - 0.85],
              [X.nota - 1.5 * BYTE, SUELO + 0.5, Z.bytes + 0.75],
            ],
            estado,
            { arco: 0.3, mas: ABAJO },
          ),
        ]
      : []),
    ...(hay.includes('p')
      ? [
          escrito('p', 'programa/puntero', X.p, 14.4, 'int* p = &nota;', estado),
          ...hilo(
            'p/hilo',
            'programa/puntero',
            [
              [X.p + 3, ESTANTE + 0.5, Z.escrito + 1.2],
              [X.p + 3, SUELO + 1.2, Z.caja - 1],
            ],
            estado,
            { mas: ARRIBA },
          ),
          caja('p/caja', 'programa/puntero', [X.p, SUELO, Z.caja], [13.4, 1.2, 2.6], 'laca', {
            luz: enciende(estado, 'programa/puntero'),
            impresos: [letra(DIRECCION, 1.6)],
            ...ABAJO,
          }),
          caja('p/pie', 'programa/puntero', [X.p, SUELO, Z.bytes - 0.2], [13.4, 0.06, 1.6], 'papel', {
            impresos: [letra('p', 1.4)],
            ...ABAJO,
          }),
          ...hilo(
            'p/donde',
            'programa/puntero',
            [
              [X.p - 6.3, SUELO + 0.1, Z.bytes + 0.4],
              [X.nota - 0.7, SUELO + 0.35, Z.direccion + 0.1],
            ],
            estado,
            { arco: 0.4, mas: ABAJO },
          ),
        ]
      : []),
  ];
}

function llamada(estado: Estado): readonly Solido[] {
  const { llamadas } = estado;
  if (llamadas.length === 0 && !estado.luz.includes('memoria/registro')) return [registro(estado)];
  const lado = (cual: 'referencia' | 'puntero', x: number, texto: string): readonly Solido[] => {
    const pieza = `programa/${cual}`;
    if (!llamadas.includes(cual)) return [];
    const haciaDentro = x < 0 ? 1 : -1;
    return [
      caja(`llamada/${cual}`, pieza, [x, SUELO, Z.llamada], [11.8, 0.5, 2.5], 'papel', {
        luz: Math.max(enciende(estado, pieza), 0.35 * enciende(estado, 'memoria/registro')),
        impresos: [letra(texto, 1.4)],
        ...LLAMADA,
      }),
      ...flecha(
        `llamada/${cual}/hilo`,
        pieza,
        [x + haciaDentro * 5.6, SUELO + 0.5, Z.llamada],
        [haciaDentro * -4.9, SUELO + 1, Z.llamada],
        { arco: 0.7, radio: 0.12 },
        {
          luz: Math.max(enciende(estado, pieza), enciende(estado, 'memoria/registro')),
          ...LLAMADA,
        },
      ),
    ];
  };
  return [
    ...lado('referencia', X.r - 0.3, 'poner(nota)'),
    ...lado('puntero', X.p + 0.3, 'poner(&nota)'),
    registro(estado),
  ];
}

const registro = (estado: Estado): Solido =>
  caja('rdi', 'memoria/registro', [0, SUELO, Z.llamada], [10.4, 1, 2.5], 'cobre', {
    luz: enciende(estado, 'memoria/registro'),
    tono: 0.1,
    impresos: [
      letra('rdi', 1.45, [-3, 0]),
      ...(estado.llamadas.length > 0 ? [letra(DIRECCION, 1.45, [2, 0])] : []),
    ],
    ...LLAMADA,
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...PISOS,
  ...entero(estado),
  ...nombres(estado),
  ...llamada(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
