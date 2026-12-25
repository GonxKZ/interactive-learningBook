/**
 * Dos mesas para una palabra. En la del ML Kit, una región es una bandeja con valores dentro, y al quitarla se va con
 * todos. El programa es `elimpair.sml`, el de la figura 3.1 del manual, y el par que hace va a la bandeja de arriba.
 *
 * En la de Rust está `larga-fuera.rs`, del capítulo, visto línea a línea. Cada dueña es una barra que llega hasta donde
 * ella desaparece, con su valor encima. La región es una tira de papel que solo se pone al lado para medir.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASOS = ['inferencia', 'region', 'cima', 'duena', 'nombre'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  /** Cuántos pasos se han dado. En el papel no hay ninguno a medias, y se ve todo. */
  readonly van: number;
  readonly toca: Paso | null;
}
export const REPOSO: Estado = { van: PASOS.length, toca: null };
export const estadoDelPaso = pasosDe({
  'quien-decide': PASOS.map((toca, i): Estado => ({ van: i + 1, toca })),
}) satisfies EstadoDelPaso<Estado>;
const luzDe = ({ toca }: Estado, paso: Paso): number => (toca === paso ? 1 : 0);

/** Cada mesa es un zócalo con su nombre en el canto. */
const MESA = 1.6;
const KIT = { x: -8.2, ancho: 14.8 } as const;
const RUST = { x: 8, ancho: 14.8 } as const;
const FONDO = { centro: 0.7, mide: 12 } as const;

const mesas: readonly Solido[] = [
  { ...KIT, dice: 'ML Kit' },
  { ...RUST, dice: 'Rust' },
].flatMap(({ x, ancho, dice }) => [
  caja(`mesa/${dice}`, null, [x, 0, FONDO.centro], [ancho, MESA, FONDO.mide], 'carton', { canto: 0.12 }),
  caja(
    `rotulo/${dice}`,
    null,
    [x, MESA / 2, FONDO.centro + FONDO.mide / 2 + 0.08],
    [ancho - 0.6, 0.1, 1.35],
    'resina',
    { giro: [90, 0, 0], impresos: [letra(dice, 1.15, [0, 0], { letra: 'interfaz', tinta: 'claro' })] },
  ),
]);

/* ---- El ML Kit ---- */

const BANDEJA = { ancho: 11, fondo: 4, alto: 0.3, piso: 2.6, z: -1.7, atras: 0.9 } as const;
/** Lo que hay en las dos que ya estaban, con el centro y lo que mide cada valor. */
const DE_ANTES = [
  [
    { x: -1.6, ancho: 2.4 },
    { x: 1, ancho: 1.8 },
    { x: 3.7, ancho: 2.8 },
  ],
  [
    { x: -1, ancho: 3.4 },
    { x: 2.6, ancho: 1.8 },
  ],
] as const;
const alturaDe = (piso: number): number => MESA + 0.3 + piso * BANDEJA.piso;
/** Cada una queda un poco más atrás que la de debajo, para que a las dos les dé la luz. */
const fondoDe = (piso: number): number => BANDEJA.z - piso * BANDEJA.atras;

/** Una bandeja con su nombre delante, a la izquierda. Las de debajo llevan cuatro patas para la siguiente. */
function region(nombre: string, piso: number, pieza: string, mas: Mas & { corre?: V3 }): readonly Solido[] {
  const { corre = [0, 0, 0], ...resto } = mas;
  const [x, y, z] = [KIT.x + corre[0], alturaDe(piso) + corre[1], fondoDe(piso) + corre[2]];
  return [
    caja(nombre, pieza, [x, y, z], [BANDEJA.ancho, BANDEJA.alto, BANDEJA.fondo], 'electrodo', resto),
    enCuesta(
      caja(`${nombre}/nombre`, pieza, [x - 4.2, y + BANDEJA.alto, z + 1.75], [2, 0.2, 1.4], 'papel', {
        impresos: [letra(nombre, 1.15)],
        ...resto,
      }),
    ),
  ];
}
const patas = (piso: number): readonly Solido[] =>
  [-1, 1].flatMap((dx) =>
    [-1, 1].map((dz) =>
      caja(
        `pata/${String(piso)}/${String(dx)}/${String(dz)}`,
        'region',
        [
          KIT.x + dx * (BANDEJA.ancho / 2 - 0.2),
          alturaDe(piso) + BANDEJA.alto,
          fondoDe(piso + 0.5) + dz * (BANDEJA.fondo / 2 - BANDEJA.atras / 2 - 0.2),
        ],
        [0.2, BANDEJA.piso - BANDEJA.alto, 0.2],
        'plastico',
      ),
    ),
  );

/** Con esta letra, en un teléfono se leen los tres renglones o ninguno. */
const CUERPO = 1.07;
/** Lo que ocupa media letra de código. Con ella se ponen los renglones a la izquierda, con su sangría. */
const AVANZA = 0.215 * CUERPO;
const PROGRAMA: readonly (readonly [sangria: number, texto: string])[] = [
  [0, 'let region r9'],
  [2, '(3 + 4, 4 + 5) at r9'],
  [0, 'end'],
];

function elKit(estado: Estado): readonly Solido[] {
  const { van, toca } = estado;
  const [escribe, crea, quita] = [
    luzDe(estado, 'inferencia'),
    luzDe(estado, 'region'),
    luzDe(estado, 'cima'),
  ];
  // Al quitarla sube y se va hacia atrás. Después ya no vuelve, menos en el papel.
  const fuera = toca !== null && van > 2;
  const corre: V3 = fuera ? [2.4, 2.2, -1.2] : [0, 0, 0];
  const yaEsta = van > 1;
  const y = alturaDe(2) + BANDEJA.alto + corre[1];
  const aparte: V3 = [0, 1.4, 0];
  return [
    ...[0, 1].flatMap((piso) => [
      ...region(`r${String(piso)}`, piso, 'region', { luz: crea }),
      ...patas(piso),
      ...(DE_ANTES[piso] ?? []).map(({ x, ancho }, i) =>
        caja(
          `r${String(piso)}/valor-${String(i)}`,
          'region',
          [KIT.x + x, alturaDe(piso) + BANDEJA.alto, fondoDe(piso) + 1],
          [ancho, 0.8, 1.5],
          'cobre',
          { luz: crea, tono: i % 2 === 0 ? 0.3 : 0.05 },
        ),
      ),
    ]),
    ...region('r9', 2, 'cima', { luz: Math.max(quita, crea * 0.5), corre, aparte }),
    ...[7, 9].map((numero, i) =>
      yaEsta
        ? enCuesta(
            caja(
              `r9/par-${String(i)}`,
              'cima',
              [KIT.x + (i - 0.5) * 2.2 + corre[0], y, fondoDe(2) + 1.5 + corre[2]],
              [2.1, 0.5, 1.8],
              'cobre',
              {
                luz: Math.max(quita, crea * 0.5),
                tono: 0.3,
                aparte,
                impresos: [letra(String(numero), 1.35)],
              },
            ),
          )
        : caja(
            `r9/par-${String(i)}`,
            'cima',
            [KIT.x + (i - 0.5) * 2.2, alturaDe(2) + 0.1, fondoDe(2)],
            [0.5, 0.1, 0.5],
            'cobre',
            { tono: 0.3 },
          ),
    ),
    // Lo que el compilador ha apuntado en su versión del programa.
    enCuesta(
      caja('programa', 'inferencia', [KIT.x, MESA, 6], [13.6, 0.25, 4], 'papel', {
        luz: escribe,
        impresos: PROGRAMA.map(([sangria, texto], i) =>
          letra(texto, CUERPO, [
            (sangria + Array.from(texto).length) * AVANZA - 6.2 + sangria * AVANZA,
            (i - 1) * 1.25,
          ]),
        ),
      }),
    ),
    ...flecha(
      'reparte',
      'inferencia',
      [KIT.x + 5.4, MESA + 1.6, 4.1],
      [KIT.x + 5, alturaDe(2) + BANDEJA.alto, fondoDe(2) + 1.4],
      { radio: 0.13, arco: 1.2, tendida: !fuera },
      { luz: escribe },
    ),
  ];
}

/* ---- Rust ---- */

/** Las líneas de `larga-fuera.rs` en las que existe cada cosa: las dos dueñas, y `'a`. */
export const LINEAS = { una: [6, 13], otra: [9, 11], nombre: [10, 12] } as const;
const PRIMERA = LINEAS.una[0];
const CUANTAS = LINEAS.una[1] - PRIMERA + 1;
const LINEA = 1.75;
/** El borde izquierdo de una línea. */
const empieza = (linea: number): number => RUST.x + (linea - PRIMERA - CUANTAS / 2) * LINEA;
/** El centro y lo que mide algo que va de una línea a otra, las dos incluidas. */
const tramo = ([desde, hasta]: readonly [number, number]): readonly [centro: number, ancho: number] => [
  (empieza(desde) + empieza(hasta + 1)) / 2,
  (hasta - desde + 1) * LINEA - 0.12,
];

/** Una barra que va desde donde se crea hasta donde desaparece, con un tope. Encima, pegado a ella, lo que guarda. */
function duena(cual: 'una' | 'otra', valor: string, z: number, estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'duena');
  const [x, ancho] = tramo(LINEAS[cual]);
  const izquierda = x - ancho / 2;
  const [nombre, guarda] = [cual.length * 0.62, valor.length * 0.62];
  const aparte: V3 = [0, 0.8, 0];
  return [
    enCuesta(
      caja(cual, 'duena', [x, MESA, z], [ancho, 0.5, 1.7], 'electrodo', {
        luz,
        impresos: [letra(cual, 1, [(nombre - ancho) / 2 + 0.06, 0])],
        aparte,
      }),
    ),
    enCuesta(
      caja(
        `valor/${cual}`,
        'duena',
        [izquierda + nombre + 0.22 + guarda / 2, MESA + 0.52, z + 0.15],
        [guarda + 0.04, 0.3, 1.35],
        'resina',
        { luz, impresos: [letra(valor, 0.98)], aparte },
      ),
    ),
    caja(`tope/${cual}`, 'duena', [x + ancho / 2 + 0.1, MESA, z - 0.75], [0.16, 1.6, 1.8], 'resina', {
      luz,
      aparte,
    }),
  ];
}

function enRust(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'nombre');
  const puesta = estado.van > PASOS.indexOf('nombre');
  const [cabe, sobra] = [
    tramo([LINEAS.nombre[0], LINEAS.otra[1]]),
    tramo([LINEAS.otra[1] + 1, LINEAS.nombre[1]]),
  ];
  const enZ = 3.4;
  return [
    ...Array.from({ length: CUANTAS }, (_, i) => PRIMERA + i).map((linea) =>
      enCuesta(
        caja(
          `linea/${String(linea)}`,
          null,
          [tramo([linea, linea])[0], MESA, 6],
          [LINEA - 0.1, 0.15, 1.4],
          'papel',
          {
            tono: -0.08,
            impresos: [letra(String(linea), 1.1)],
          },
        ),
      ),
    ),
    // Las rayas que separan una línea de la siguiente, para seguirlas hasta el fondo.
    {
      id: 'rayas',
      forma: 'caja',
      en: [empieza(PRIMERA), MESA, -0.4],
      mide: [0.06, 0.03, 9.6],
      material: 'plastico',
      copias: { cuantas: [CUANTAS + 1, 1, 1], paso: [LINEA, 1, 1] },
    },
    // Donde se acaba `otra`, la raya es más gruesa. `'a` la cruza.
    caja('raya/de-otra', null, [empieza(LINEAS.otra[1] + 1), MESA, 2.8], [0.16, 0.05, 3.6], 'resina'),
    ...duena('una', 'cinco', -2, estado),
    ...duena('otra', 'seis', 1, estado),
    // `'a` es de papel y no sujeta nada. Hasta la línea 11 cabe en las dos dueñas, y en la 12 ya no queda `otra`.
    ...(puesta
      ? [
          enCuesta(
            caja('nombre', 'nombre', [cabe[0], MESA + 0.05, enZ], [cabe[1] + 0.12, 0.04, 1.4], 'papel', {
              luz,
              impresos: [letra("'a", 1.2)],
              aparte: [0, 1, 0.4],
            }),
          ),
          enCuesta(
            caja('nombre/sobra', 'nombre', [sobra[0], MESA + 0.05, enZ], [sobra[1], 0.04, 1.4], 'dato', {
              luz: Math.max(luz, 0.35),
              aparte: [0, 1, 0.4],
            }),
          ),
        ]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [...mesas, ...elKit(estado), ...enRust(estado)];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 38 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
