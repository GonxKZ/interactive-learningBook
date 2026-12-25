/**
 * Detrás, los archivos, con el grueso que les toca por las líneas que ponen: las 220 de `<stdio.h>` son una pila y las
 * diez de `principal.c`, una hoja. Delante, la unidad entera en una tira, a una raya por línea, y al final de ella
 * `principal.o`. `fisica.c` queda aparte, y de la cabecera solo sale hacia ella lo que las dos comparten.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Copias, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las líneas que deja cada cabecera del sistema, de la que menos a la que más: `cuanto-texto`, paso `reparto`. */
const CABECERAS = [1, 1, 2, 2, 5, 5, 9, 40, 63, 92] as const;
const DEL_SISTEMA = CABECERAS.reduce((suma, lineas) => suma + lineas, 0);
/** Lo que va en la unidad, en su orden. */
const TROZOS = [
  { de: 'stdio', lineas: DEL_SISTEMA },
  { de: 'particulas', lineas: 10 },
  { de: 'principal', lineas: 10 },
] as const;
/** La línea de `printf`, contando solo las 240 que no están vacías. */
const LINEA_DE_PRINTF = 152;

export interface Estado {
  readonly habla?: string;
  /** Cuántos trozos se han pegado ya en la unidad. */
  readonly pegados: number;
  /** Está el objeto. */
  readonly traducida: boolean;
  /** `fisica.c` se ha compilado con otra cabecera, y en el byte 8 espera otra cosa. */
  readonly otraCabecera?: boolean;
}

export const REPOSO: Estado = { pegados: 3, traducida: true };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'del-archivo-a-la-unidad': [
    { habla: 'principal', pegados: 0, traducida: false },
    { habla: 'principal/include-sistema', pegados: 0, traducida: false },
    { habla: 'stdio', pegados: 1, traducida: false },
    { habla: 'principal/include-propio', pegados: 1, traducida: false },
    { habla: 'particulas', pegados: 2, traducida: false },
    { habla: 'unidad', pegados: 3, traducida: false },
  ],
  'lo-que-no-se-ve': [
    { habla: 'particulas/struct', pegados: 3, traducida: false },
    { habla: 'objeto', pegados: 3, traducida: true },
    { habla: 'particulas/declaraciones', pegados: 3, traducida: true },
    { habla: 'fisica', pegados: 3, traducida: true, otraCabecera: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Lo que levanta una línea, en la pila y en las hojas. */
const LINEA = 0.02;
const FONDO = -13.4;
const FRENTE = -0.1;
/** Los renglones de las hojas. Los de `particulas.h` y `fisica.c` se corresponden, y así sus hilos van rectos. */
const RENGLON = { titulo: -12.2, primero: -9.6, segundo: -7.4, tercero: -3.4, cuarto: -1.3 } as const;
const CUERPO = 1.67;
/** Lo que va encima de una hoja sube y viene hacia delante. En la imagen no se mueve, y el título queda a la vista. */
const SUBE: Mas = { aparte: [0, 1.1, 0.8], turno: 0.6 };

interface Contexto {
  readonly estado: Estado;
  readonly luz: (pieza: string) => number;
}

/** Una solapa pegada en una hoja, por su borde izquierdo. Mide lo que su letra. */
function solapa(
  id: string,
  pieza: string,
  texto: string,
  [desde, z]: readonly [number, number],
  { ancho = 0, luz = 0, tono = 0 }: { ancho?: number; luz?: number; tono?: number } = {},
): Solido {
  const mide = Math.max(ancho, texto.length * 0.55 * CUERPO + 0.6);
  return caja(id, pieza, [desde + mide / 2, 0.2, z], [mide, 0.4, 2], 'papel', {
    ...SUBE,
    luz,
    tono,
    impresos: [letra(texto, CUERPO)],
  });
}

const hilo = (
  id: string,
  pieza: string,
  de: V3,
  a: V3,
  { arco = 0.7, tendida = true, luz = 0 }: { arco?: number; tendida?: boolean; luz?: number } = {},
): readonly Solido[] =>
  flecha(id, pieza, de, a, { arco, tendida, radio: luz > 0 ? 0.14 : 0.09 }, { ...SUBE, luz });

const HOJAS = {
  principal: { desde: -19.4, ancho: 15.4, titulo: 'principal.c' },
  particulas: { desde: -2.8, ancho: 21.6, titulo: 'particulas.h' },
  fisica: { desde: 20.6, ancho: 9.8, titulo: 'fisica.c' },
} as const;
const hoja = (pieza: keyof typeof HOJAS, luz: number, tono: number): Solido => {
  const { desde, ancho, titulo } = HOJAS[pieza];
  return caja(
    `hoja-${pieza}`,
    pieza,
    [desde + ancho / 2, 0, (FONDO + FRENTE) / 2],
    [ancho, 10 * LINEA, FRENTE - FONDO],
    'papel',
    { luz, tono, impresos: [letra(titulo, CUERPO, [0, RENGLON.titulo - (FONDO + FRENTE) / 2])] },
  );
};

/** Las líneas de un archivo, cada una con su sangría y su largo. */
const renglones = (
  pieza: string,
  desde: number,
  z: number,
  largos: readonly (readonly [sangria: number, letras: number])[],
): readonly Solido[] =>
  largos.map(([sangria, letras], i) =>
    caja(
      `${pieza}-linea-${String(i)}`,
      pieza,
      [desde + (sangria + letras / 2) * 0.2, 0.2, z + i * 0.38],
      [letras * 0.2, 0.05, 0.16],
      'carton',
      { ...SUBE, tono: -0.55 },
    ),
  );
/** `main`, línea a línea. */
const MAIN = [
  [0, 16],
  [4, 62],
  [4, 30],
  [8, 18],
  [8, 47],
  [15, 26],
  [4, 1],
  [4, 58],
  [11, 23],
  [0, 1],
] as const;

function delSistema({ estado, luz }: Contexto): readonly Solido[] {
  const encendida = luz('stdio');
  let y = 0;
  return [
    ...CABECERAS.map((lineas, i) => {
      const alto = lineas * LINEA;
      const suelo = y;
      y += alto;
      return caja(
        `cabecera-${String(i)}`,
        'stdio',
        [-26 + (i % 2) * 0.16, suelo, -7 - (i % 3) * 0.12],
        [9.8, alto - 0.006, 8.4],
        'papel',
        {
          tono: i % 2 === 0 ? 0 : -0.14,
          luz: encendida,
          aparte: [0, i * 0.32, 0],
          turno: 0,
          impresos: i === CABECERAS.length - 1 ? [letra('stdio.h', CUERPO)] : [],
        },
      );
    }),
    ...hilo('pega-stdio', 'stdio', [-26, 0.6, -2.7], [-26, 0.7, TIRA_Z - 2.1], {
      tendida: estado.pegados > 0,
      luz: encendida,
    }),
  ];
}

function principal({ estado, luz }: Contexto): readonly Solido[] {
  const { desde, ancho } = HOJAS.principal;
  const delSistemaLuz = luz('principal/include-sistema');
  const propio = luz('principal/include-propio');
  return [
    hoja('principal', luz('principal'), 0),
    solapa('incluye-stdio', 'principal/include-sistema', '<stdio.h>', [desde + 0.5, RENGLON.primero], {
      luz: delSistemaLuz,
      tono: -0.12,
    }),
    ...hilo(
      'pide-stdio',
      'principal/include-sistema',
      [desde + 0.5, 0.5, RENGLON.primero],
      [-21, 3.4, RENGLON.primero],
      {
        luz: delSistemaLuz,
      },
    ),
    solapa(
      'incluye-particulas',
      'principal/include-propio',
      '"particulas.h"',
      [desde + 0.5, RENGLON.segundo],
      {
        luz: propio,
        tono: -0.12,
      },
    ),
    ...hilo(
      'pide-particulas',
      'principal/include-propio',
      [desde + 13.7, 0.5, RENGLON.segundo],
      [HOJAS.particulas.desde, 0.3, RENGLON.segundo],
      { luz: propio },
    ),
    ...renglones('principal', desde + 0.8, -5.3, MAIN),
    ...hilo(
      'pega-principal',
      'principal',
      [desde + ancho - 3, 0.3, FRENTE],
      [enLaTira(235), 0.7, TIRA_Z - 2.1],
      {
        arco: 0.9,
        tendida: estado.pegados > 2,
        luz: estado.pegados > 2 ? luz('unidad') : 0,
      },
    ),
  ];
}

const CAMPOS = ['id', 'x', 'y', 'vx', 'vy', 'viva', 'edad'] as const;

function particulas({ estado, luz }: Contexto): readonly Solido[] {
  const { desde } = HOJAS.particulas;
  const campos = luz('particulas/struct');
  const macro = luz('particulas/gravedad');
  const nombres = luz('particulas/declaraciones');
  let x: number = desde + 0.6;
  let enY = x;
  const estructura = CAMPOS.map((nombre, i) => {
    const mide = nombre.length > 2 ? 4.3 : 2.35;
    const centro = x + mide / 2;
    if (nombre === 'y') enY = centro;
    x += mide + 0.06;
    return caja(
      `campo-${nombre}`,
      'particulas/struct',
      [centro, 0.2, RENGLON.segundo],
      [mide, 0.5, 2],
      'papel',
      {
        ...SUBE,
        tono: i % 2 === 0 ? 0 : -0.12,
        luz: nombre === 'y' ? campos : campos * 0.3,
        impresos: [letra(nombre, CUERPO)],
      },
    );
  });
  return [
    hoja('particulas', luz('particulas'), -0.12),
    solapa('gravedad', 'particulas/gravedad', 'GRAVEDAD', [desde + 0.6, RENGLON.primero], { luz: macro }),
    ...hilo(
      'gravedad-en-fisica',
      'particulas/gravedad',
      [desde + 8.3, 0.5, RENGLON.primero],
      [HOJAS.fisica.desde + 0.5, 0.5, RENGLON.primero],
      { luz: macro },
    ),
    ...estructura,
    // A cuántos bytes del principio está `y`. Es lo que se lleva el objeto.
    caja('byte-de-y', 'particulas/struct', [enY, 0.2, RENGLON.segundo + 1.8], [2.35, 0.1, 1.5], 'carton', {
      ...SUBE,
      luz: campos,
      impresos: [letra('8', 1.6)],
    }),
    ...hilo(
      'ocho-en-el-objeto',
      'particulas/struct',
      [enY + 1, 0.4, RENGLON.segundo + 2],
      [OBJETO[0] - 4.4, 0.7, OBJETO[2] - 0.6],
      { arco: 0.5, tendida: estado.traducida, luz: Math.max(campos, luz('objeto')) },
    ),
    solapa('declara-avanza', 'particulas/declaraciones', 'avanza', [desde + 0.6, RENGLON.tercero], {
      luz: nombres,
    }),
    solapa('declara-rapidez', 'particulas/declaraciones', 'rapidez', [desde + 13, RENGLON.tercero], {
      luz: nombres,
    }),
    solapa('declara-pasos', 'particulas/declaraciones', 'pasos_dados', [desde + 0.6, RENGLON.cuarto], {
      luz: nombres,
    }),
    ...hilo(
      'estan-en-fisica',
      'particulas/declaraciones',
      [desde + 19.8, 0.5, RENGLON.tercero],
      [HOJAS.fisica.desde + 0.6, 0.5, RENGLON.tercero],
      { luz: nombres },
    ),
    ...hilo(
      'pega-particulas',
      'particulas',
      [enLaTira(225) + 1.4, 0.3, FRENTE],
      [enLaTira(225), 0.7, TIRA_Z - 2.1],
      {
        tendida: estado.pegados > 1,
        luz: luz('particulas'),
      },
    ),
  ];
}

function fisica({ estado, luz }: Contexto): readonly Solido[] {
  const { desde } = HOJAS.fisica;
  const suya = luz('fisica');
  return [
    hoja('fisica', estado.otraCabecera === true ? 0 : suya, 0),
    solapa('usa-gravedad', 'fisica', '9.8f', [desde + 0.6, RENGLON.primero], { luz: 0 }),
    solapa('cuerpo-de-avanza', 'fisica', 'avanza', [desde + 0.7, RENGLON.tercero], { ancho: 8.2 }),
    solapa('cuerpo-de-rapidez', 'fisica', 'rapidez', [desde + 0.7, RENGLON.cuarto], { ancho: 8.2 }),
    ...(estado.otraCabecera === true
      ? [
          // Con la cabecera de `a-medias`, la velocidad va delante, y en el byte 8 está `vy`.
          solapa('su-byte-8', 'fisica', '8: vy', [desde + 2.4, RENGLON.segundo], { luz: 1 }),
        ]
      : []),
  ];
}

const TIRA_Z = 3.6;
const TIRA = { desde: -31, ancho: 46 } as const;
const LINEAS = TROZOS.reduce((suma, { lineas }) => suma + lineas, 0);
const PASO = TIRA.ancho / LINEAS;
/** Una raya para cada una de tantas líneas. */
const porLinea = (lineas: number): Copias => ({ cuantas: [lineas, 1, 1], paso: [PASO, 1, 1] });
/** El centro de una línea en la tira. La primera es la 1. */
const enLaTira = (linea: number): number => TIRA.desde + (linea - 0.5) * PASO;

function unidad({ estado, luz }: Contexto): readonly Solido[] {
  const entera = luz('unidad');
  const dePrintf = luz('stdio/printf');
  let antes = 0;
  const trozos = TROZOS.flatMap(({ de, lineas }, i): readonly Solido[] => {
    const primera = antes + 1;
    antes += lineas;
    const centro = (enLaTira(primera) + enLaTira(antes)) / 2;
    const ancho = lineas * PASO - 0.05;
    const pegado = i < estado.pegados;
    const nuevo = estado.habla === de ? 1 : entera;
    return [
      caja(
        `trozo-${de}`,
        'unidad',
        [centro, 0.4, TIRA_Z],
        [ancho, pegado ? 0.3 : 0.05, 4],
        pegado ? 'papel' : 'carton',
        {
          ...SUBE,
          tono: pegado ? (i === 1 ? -0.12 : 0) : -0.2,
          luz: pegado ? nuevo : 0,
        },
      ),
      ...(pegado
        ? [
            {
              ...caja(
                `rayas-${de}`,
                'unidad',
                [enLaTira(primera), 0.7, TIRA_Z],
                [PASO * 0.4, 0.05, 3.5],
                'carton',
                {
                  ...SUBE,
                  tono: -0.55,
                },
              ),
              copias: porLinea(lineas),
            },
            caja(
              `cuantas-${de}`,
              'unidad',
              [centro, 0.4, TIRA_Z + 3.05],
              [Math.max(1.86, i === 0 ? 4 : 0), 0.05, 1.7],
              'carton',
              {
                ...SUBE,
                impresos: [letra(String(lineas), 1.45)],
              },
            ),
          ]
        : []),
    ];
  });
  return [
    caja(
      'bandeja-de-la-tira',
      'unidad',
      [TIRA.desde + TIRA.ancho / 2, 0, TIRA_Z + 0.95],
      [TIRA.ancho + 0.8, 0.4, 6.7],
      'carton',
    ),
    ...trozos,
    ...(estado.pegados > 0
      ? [
          caja(
            'linea-de-printf',
            'stdio/printf',
            [enLaTira(LINEA_DE_PRINTF), 0.7, TIRA_Z],
            [PASO, 0.5, 4.2],
            'papel',
            {
              ...SUBE,
              tono: -0.35,
              luz: dePrintf,
            },
          ),
          solapa(
            'rotulo-de-printf',
            'stdio/printf',
            'printf',
            [enLaTira(LINEA_DE_PRINTF) + 0.5, TIRA_Z + 3.05],
            {
              luz: dePrintf,
            },
          ),
          ...hilo(
            'sirve-a-main',
            'stdio/printf',
            [enLaTira(LINEA_DE_PRINTF), 1.2, TIRA_Z - 2],
            [HOJAS.principal.desde + 11, 0.3, -2.6],
            { luz: dePrintf },
          ),
        ]
      : []),
  ];
}

const OBJETO: V3 = [25.4, 0, 4.4];

function objeto({ estado, luz }: Contexto): readonly Solido[] {
  const { traducida } = estado;
  const suya = luz('objeto');
  const [x, , z] = OBJETO;
  const renglon = (id: string, texto: string, corre: number, tono: number): Solido =>
    caja(id, 'objeto', [x, 0.4, z + corre], [10.4, 0.4, 2], 'papel', {
      ...SUBE,
      tono,
      luz: suya,
      impresos: [letra(texto, 1.5)],
    });
  return [
    caja('hoja-del-objeto', 'objeto', [x, 0, z], [11.6, 0.4, 7.6], traducida ? 'papel' : 'carton', {
      tono: traducida ? -0.12 : -0.2,
      impresos: traducida ? [letra('principal.o', 1.5, [0, -2.6])] : [],
    }),
    ...(traducida
      ? [renglon('usa-el-ocho', '0x8(%rsp)', -0.3, 0), renglon('le-falta', '¿avanza?', 2, 0)]
      : []),
    ...hilo(
      'se-traduce',
      'unidad',
      [TIRA.desde + TIRA.ancho, 0.7, TIRA_Z + 0.4],
      [x - 5.8, 0.4, TIRA_Z + 0.4],
      { tendida: traducida, luz: suya },
    ),
  ];
}

function todos(estado: Estado): readonly Solido[] {
  const contexto: Contexto = { estado, luz: (pieza) => (estado.habla === pieza ? 1 : 0) };
  return [delSistema, principal, particulas, fisica, unidad, objeto].flatMap((parte) => parte(contexto));
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -8, altura: 56 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
