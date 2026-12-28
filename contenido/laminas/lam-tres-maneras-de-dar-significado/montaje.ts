/**
 * Tres carriles, uno por semántica, y los tres van de izquierda a derecha: lo de antes, las siete vueltas del bucle y lo
 * de después. Cada vuelta cae en la misma columna en los tres.
 *
 * Los pasos son 78 láminas en fila, con la altura de lo que vale `r` después de cada uno, así que se ve dónde se resta. La
 * función son siete piezas iguales por las que pasa el almacén. Lo que se asegura son tres letreros, y el de en medio vale
 * en las siete vueltas.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { erreTras, PASOS, pasosDeLaVuelta, VUELTAS } from './pasos.ts';

export interface Estado {
  /** Lo que se enciende, por su `id`. */
  readonly luces: readonly string[];
  /** Lo que solo sale en un paso: los hilos hasta el programa, y las cuentas de la primera vuelta. */
  readonly salen?: readonly string[];
}
export const REPOSO: Estado = { luces: [] };
const PASOS_DE: Readonly<Record<string, readonly Estado[]>> = {
  'el-mismo-final': [
    { luces: ['programa', 'cuerpo', 'dato'] },
    { luces: ['final-1/r', 'pasos'] },
    { luces: ['final-2/r', 'funcion', 'hilo-de-la-funcion'] },
    { luces: ['despues', 'se-cumple', 'resto-1'], salen: ['restos'] },
  ],
  'una-vuelta': [
    { luces: ['cuerpo'] },
    { luces: ['vuelta-0'], salen: ['a-los-pasos'] },
    { luces: ['funcion-0', 'erre-0'], salen: ['a-la-funcion'] },
    { luces: ['invariante'], salen: ['al-invariante', 'cuentas'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS_DE) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Con este se lee también en el papel. */
const CUERPO = 1.38;
/** Una columna por vuelta, y a los lados, lo de antes y lo de después. */
const VUELTA = 3.2;
const [DESDE, HASTA] = [(-VUELTAS / 2) * VUELTA, (VUELTAS / 2) * VUELTA];
const LADO = 9.6;
const [ANTES, DESPUES] = [DESDE - 1.4 - LADO / 2, HASTA + 1.4 + LADO / 2];
/** El borde de detrás de cada carril. */
const CARRIL = { operacional: -3.8, denotacional: 2.1, axiomatica: 8 } as const;
type Cual = keyof typeof CARRIL;
const FONDO = { operacional: 5.4, denotacional: 5.4, axiomatica: 5.9 } as const;
/** Lo principal de un carril, y la franja que queda delante. */
const enMedio = (cual: Cual): number => CARRIL[cual] + (cual === 'axiomatica' ? 3.3 : 2.95);
const delante = (cual: Cual): number => CARRIL[cual] + (cual === 'axiomatica' ? 5.2 : 4.85);

/** Viene hacia delante lo que sube, y así no tapa lo que tiene detrás. */
const SUBE: Mas = { aparte: [0, 0.9, 0.9], turno: 0.3 };
const SUBE_MAS: Mas = { aparte: [0, 1.3, 1.2], turno: 0 };

type Luz = (id: string) => number;

/** Un rótulo del carril. No es de ninguna pieza, porque la cámara se iría a leerlo. */
const rotulo = (
  id: string,
  textos: readonly (readonly [string, number])[],
  en: V3,
  mide: V3,
  cuerpo: number,
) =>
  caja(id, null, en, mide, 'carton', {
    impresos: textos.map(([texto, x]) => letra(texto, cuerpo, [x, 0], { letra: 'interfaz' })),
  });

/* — El programa ————————————————————————————————————————————————————————————————— */

const LINEAS = [
  { id: 'programa/0', texto: 'var r = a;  var q = 0;' },
  { id: 'programa/1', texto: 'para vuelta en 0..a {' },
  { id: 'cuerpo', texto: '  si r >= b { r = r - b; q = q + 1; }' },
  { id: 'programa/3', texto: '}' },
] as const;
const RENGLON = 1.45;
const PROGRAMA = -11.2;
const lineaZ = (i: number): number => PROGRAMA + 0.4 + (i + 0.5) * RENGLON;

function programa(luz: Luz): readonly Solido[] {
  const ancho = HASTA - DESDE;
  return [
    caja('hoja', 'programa', [0, 0, PROGRAMA + 3.3], [ancho + 0.8, SUELO, 6.6], 'carton'),
    ...LINEAS.map(({ id, texto }, i) =>
      caja(
        id,
        id === 'cuerpo' ? 'programa/cuerpo' : 'programa',
        [0, SUELO, lineaZ(i)],
        [ancho, 0.35, RENGLON - 0.12],
        'papel',
        {
          ...SUBE,
          luz: Math.max(luz(id), id === 'cuerpo' ? 0 : luz('programa')),
          // En el papel, una letra de código ocupa 0,43 veces su cuerpo. La sangría cuenta como dos.
          impresos: [
            letra(texto.trim(), CUERPO, [
              0.43 * CUERPO * (texto.length - texto.trim().length / 2) + 0.4 - ancho / 2,
              0,
            ]),
          ],
        },
      ),
    ),
    // Los dos números que se le dan.
    caja('mesa-del-dato', 'programa', [DESDE - 3.4, 0, lineaZ(0) + 0.3], [5.2, SUELO, 2.4], 'carton'),
    ...['a 7', 'b 3'].map((texto, i) =>
      caja(
        `dato-${String(i)}`,
        'programa',
        [DESDE - 4.6 + i * 2.4, SUELO, lineaZ(0) + 0.3],
        [2.2, 0.5, 1.9],
        'papel',
        {
          ...SUBE,
          luz: luz('dato'),
          impresos: [letra(texto, CUERPO)],
        },
      ),
    ),
  ];
}

/* — El almacén, y el programa que queda por hacer ————————————————————————————————— */

/** Tres cajones, uno por variable. Vacíos mientras no se ha declarado ninguna. */
const almacen = (
  id: string,
  pieza: string,
  x: number,
  z: number,
  valores: readonly (readonly [string, number])[],
  luz: Luz,
): readonly Solido[] =>
  [0, 1, 2].flatMap((i): readonly Solido[] => {
    const cajon = x - 1.2 + i * 2.4;
    const [nombre, vale] = valores[i] ?? [];
    return [
      caja(`${id}/cajon-${String(i)}`, pieza, [cajon, SUELO, z], [2.3, 0.3, 2.3], 'carton', { tono: 0.3 }),
      caja(`${id}/fondo-${String(i)}`, pieza, [cajon, SUELO + 0.3, z], [2, 0.02, 1.95], 'carton', {
        tono: -0.55,
      }),
      ...(nombre === undefined
        ? []
        : [
            caja(`${id}/${nombre}`, pieza, [cajon, SUELO + 0.32, z], [1.95, 0.35, 1.9], 'papel', {
              ...SUBE_MAS,
              luz: luz(`${id}/${nombre}`),
              impresos: [letra(`${nombre} ${String(vale)}`, CUERPO)],
            }),
          ]),
    ];
  });

/** Lo que falta por hacer: una página con las líneas del programa, o en blanco. */
const pagina = (
  id: string,
  pieza: string,
  x: number,
  z: number,
  lineas: readonly string[],
): readonly Solido[] => [
  caja(id, pieza, [x - 3.7, SUELO, z], [2.2, 0.12, 2.4], 'papel', SUBE),
  ...lineas.map((texto, i) => {
    const [sangria, largo] = [texto.length - texto.trimStart().length, texto.trim().length].map(
      (n) => n * 0.048,
    );
    return caja(
      `${id}/${String(i)}`,
      pieza,
      [x - 4.65 + (sangria ?? 0) + (largo ?? 0) / 2, SUELO + 0.12, z - 0.8 + i * 0.53],
      [largo ?? 0, 0.06, 0.2],
      'carton',
      { ...SUBE, tono: -0.6 },
    );
  }),
];

/* — Los tres carriles ————————————————————————————————————————————————————————————— */

/** Las láminas de una vuelta. Las seguidas que miden lo mismo son una, repetida. */
function laminas(id: string, pasos: readonly number[], [desde, hasta]: readonly [number, number], luz: Luz) {
  const paso = (hasta - desde) / pasos.length;
  const cortes = pasos.flatMap((cual, i) => (i === 0 || erreTras(cual) !== erreTras(cual - 1) ? [i] : []));
  return cortes.map((corte, cual): Solido => {
    const cuantas = (cortes[cual + 1] ?? pasos.length) - corte;
    const alto = Math.max(0.12, (erreTras(pasos[corte] ?? 0) ?? 0) * 0.3);
    return {
      id: `${id}/${String(cual)}`,
      pieza: 'operacional/pasos',
      forma: 'caja',
      en: [desde + (corte + 0.5) * paso, SUELO + 0.08, enMedio('operacional')],
      mide: [0.12, alto, 2],
      material: 'papel',
      tono: corte % 2 === 0 ? 0 : -0.1,
      luz: Math.max(luz(id), luz('pasos') * 0.5),
      copias: { cuantas: [cuantas, 1, 1], paso: [paso, 0, 0] },
      aparte: [0, 0.5, 0],
      turno: 0.5,
    };
  });
}

function operacional(luz: Luz): readonly Solido[] {
  const z = enMedio('operacional');
  return [
    ...pagina(
      'por-hacer',
      'operacional/primero',
      ANTES,
      z,
      LINEAS.map(({ texto }) => texto),
    ),
    ...almacen('principio', 'operacional/primero', ANTES, z, [], luz),
    // La cinta en la que van. Llega de un estado al otro.
    caja('cinta', 'operacional/pasos', [0, SUELO, z], [DESPUES - ANTES - LADO, 0.08, 2.3], 'papel'),
    ...laminas('declara', [1, 2, 3], [DESDE - 1.2, DESDE - 0.1], luz),
    ...Array.from({ length: VUELTAS }, (_, vuelta) => {
      const x = DESDE + vuelta * VUELTA;
      return laminas(`vuelta-${String(vuelta)}`, pasosDeLaVuelta(vuelta), [x + 0.2, x + VUELTA - 0.2], luz);
    }).flat(),
    ...laminas('acaba', [PASOS], [HASTA + 0.2, HASTA + 0.8], luz),
    rotulo(
      'vueltas',
      [
        ['vuelta', -HASTA - 0.2],
        ...Array.from({ length: VUELTAS }, (_, i): [string, number] => [String(i), (i - 2) * VUELTA]),
      ],
      [-VUELTA, SUELO, delante('operacional')],
      [HASTA - DESDE + 2 * VUELTA, 0.02, 1.1],
      1.2,
    ),
    ...pagina('nada', 'operacional/ultimo', DESPUES, z, []),
    ...almacen(
      'final-1',
      'operacional/ultimo',
      DESPUES,
      z,
      [
        ['b', 3],
        ['r', 1],
        ['q', 2],
      ],
      luz,
    ),
  ];
}

function denotacional(luz: Luz): readonly Solido[] {
  const z = enMedio('denotacional');
  const encendido = luz('hilo-de-la-funcion');
  return [
    ...almacen(
      'entra',
      'denotacional/antes',
      ANTES,
      z,
      [
        ['b', 3],
        ['r', 7],
        ['q', 0],
      ],
      luz,
    ),
    ...Array.from({ length: VUELTAS }, (_, i) =>
      caja(
        `funcion-${String(i)}`,
        'denotacional/cuerpo',
        [DESDE + (i + 0.5) * VUELTA, SUELO, z],
        [VUELTA - 0.4, 1, 2.2],
        'papel',
        {
          ...SUBE,
          luz: Math.max(luz(`funcion-${String(i)}`), luz('funcion') * 0.5),
          impresos: [letra('si', CUERPO)],
        },
      ),
    ),
    // Con cuánto entra `r` en cada una, y con cuánto sale.
    ...Array.from({ length: VUELTAS }, (_, i) => {
      const suyos = pasosDeLaVuelta(i);
      const [entra, sale] = [erreTras((suyos[0] ?? 0) - 1), erreTras(suyos.at(-1) ?? 0)];
      return caja(
        `erre-${String(i)}`,
        'denotacional/cuerpo',
        [DESDE + (i + 0.5) * VUELTA, SUELO, z + 1.75],
        [VUELTA - 0.4, 0.3, 1.25],
        'papel',
        {
          ...SUBE,
          luz: luz(`erre-${String(i)}`),
          impresos: [letra(`${String(entra)}→${String(sale)}`, 1.3)],
        },
      );
    }),
    // El almacén pasa por todas. Entre dos se ve el hilo.
    ...flecha(
      'hilo-de-la-funcion',
      'denotacional/cuerpo',
      [ANTES + LADO / 2, SUELO + 0.5, z],
      [DESPUES - 2.4, SUELO + 0.5, z],
      { arco: 0, radio: encendido > 0 ? 0.16 : 0.11 },
      { luz: encendido },
    ),
    ...almacen(
      'final-2',
      'denotacional/despues',
      DESPUES,
      z,
      [
        ['b', 3],
        ['r', 1],
        ['q', 2],
      ],
      luz,
    ),
  ];
}

function axiomatica(luz: Luz): readonly Solido[] {
  const z = enMedio('axiomatica');
  const letrero = (id: string, pieza: string, x: number, ancho: number, textos: readonly string[]): Solido =>
    caja(id, pieza, [x, SUELO, z], [ancho, 0.45, 2.7], 'papel', {
      ...SUBE,
      luz: luz(id),
      impresos: textos.map((texto, i) => letra(texto, CUERPO, [0, (i - 0.5) * 1.25])),
    });
  const y = SUELO + 0.45;
  return [
    letrero('antes', 'axiomatica/antes', ANTES, LADO, ['b >= 1', 'a >= 0']),
    letrero('invariante', 'axiomatica/invariante', 0, HASTA - DESDE, [
      'a == r + b * q',
      'r < b  o  r <= a - vuelta',
    ]),
    letrero('despues', 'axiomatica/despues', DESPUES, LADO, ['a == r + b * q', 'r < b']),
    ...flecha(
      'de-antes',
      'axiomatica/antes',
      [ANTES + LADO / 2 - 0.4, y, z],
      [DESDE + 0.4, y, z],
      { arco: 0.6 },
      { luz: 0 },
    ),
    ...flecha(
      'de-las-vueltas',
      'axiomatica/invariante',
      [HASTA - 0.4, y, z],
      [DESPUES - LADO / 2 + 0.4, y, z],
      { arco: 0.6 },
      {
        luz: 0,
      },
    ),
    // Lo que se asegura tiene que ser verdad del último estado.
    ...flecha(
      'se-cumple',
      'axiomatica/despues',
      [DESPUES + LADO / 2 - 0.3, y, z - 0.9],
      [DESPUES + LADO / 2 - 0.1, SUELO + 0.4, enMedio('operacional') + 1.1],
      { arco: 1.4, radio: luz('se-cumple') > 0 ? 0.13 : 0.08 },
      { luz: luz('se-cumple') },
    ),
  ];
}

/** Lo que solo se ve en algún paso. */
function deUnPaso({ salen = [] }: Estado, luz: Luz): readonly Solido[] {
  const ficha = (
    id: string,
    pieza: string,
    texto: string,
    x: number,
    cual: Cual,
    ancho: number,
    mas: Mas = {},
  ) =>
    caja(id, pieza, [x, SUELO, delante(cual)], [ancho, 0.3, 1.15], 'papel', {
      luz: 0.6,
      impresos: [letra(texto, 1)],
      ...mas,
    });
  /** Del cuerpo del programa a lo que le toca en un carril, por el pasillo que queda a la izquierda de las vueltas. */
  const hilo = (id: string, a: V3, arco: number): readonly Solido[] =>
    salen.includes(id)
      ? flecha(id, 'programa/cuerpo', [DESDE + 0.4, SUELO + 0.35, lineaZ(2)], a, { arco, radio: 0.12 })
      : [];
  return [
    ...hilo('a-los-pasos', [DESDE + 0.6, SUELO + 2.4, enMedio('operacional') - 0.8], 1.2),
    ...hilo('a-la-funcion', [DESDE + 0.5, SUELO + 1, enMedio('denotacional') - 0.8], 2.6),
    ...hilo('al-invariante', [DESDE + 0.6, SUELO + 0.45, enMedio('axiomatica') - 1.1], 2.8),

    ...(salen.includes('cuentas')
      ? [
          ficha('al-empezar', 'axiomatica/invariante', '7 == 7 + 3 * 0', DESDE + 3.4, 'axiomatica', 6.6),
          ficha('al-acabar', 'axiomatica/invariante', '7 == 4 + 3 * 1', DESDE + 12.6, 'axiomatica', 6.6),
        ]
      : []),
    // Los menores que 3. Solo con uno cuadra la cuenta.
    ...(salen.includes('restos')
      ? [0, 1, 2].map((resto) =>
          ficha(
            `resto-${String(resto)}`,
            'axiomatica/despues',
            `r ${String(resto)}`,
            DESPUES + (resto - 1) * 2.9,
            'axiomatica',
            2.5,
            { luz: luz(`resto-${String(resto)}`), tono: resto === 1 ? 0 : -0.35 },
          ),
        )
      : []),
  ];
}

const TITULOS = {
  operacional: 'unos pasos',
  denotacional: 'una función',
  axiomatica: 'lo que asegura',
} as const;

function todos(estado: Estado): readonly Solido[] {
  const luz: Luz = (id) => (estado.luces.includes(id) ? 1 : 0);
  const cuales = ['operacional', 'denotacional', 'axiomatica'] as const;
  return [
    ...programa(luz),
    ...cuales.flatMap((cual) => {
      const ancho = anchoDeLetra(TITULOS[cual], 1.35);
      return [
        caja(
          `carril-${cual}`,
          cual,
          [0, 0, CARRIL[cual] + FONDO[cual] / 2],
          [2 * DESPUES + LADO + 1, SUELO, FONDO[cual]],
          'carton',
        ),
        rotulo(
          `titulo-${cual}`,
          [[TITULOS[cual], 0]],
          [ANTES - LADO / 2 + ancho / 2, SUELO, CARRIL[cual] + 0.75],
          [ancho, 0.02, 1.25],
          1.35,
        ),
      ];
    }),
    ...operacional(luz),
    ...denotacional(luz),
    ...axiomatica(luz),
    ...deUnPaso(estado, luz),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
