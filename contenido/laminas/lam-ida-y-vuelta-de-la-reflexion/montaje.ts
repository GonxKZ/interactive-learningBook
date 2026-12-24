/**
 * Una casa en tres terrazas. En la de en medio está el código, en la de arriba los valores y en la de abajo el
 * ejecutable. Se sube por la rampa de la izquierda y se baja por las otras tres. La clase sube, arriba se convierte en
 * cuatro reflejos, y el último vuelve a bajar y se posa en el código como `p.masa`.
 *
 * De la terraza de arriba al ejecutable solo hay un camino, por fuera de la casa: el de un nombre que se ha pedido. Al
 * separarla, la planta de los valores se levanta, y lo de abajo sigue entero sin ella.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, celdas, conCamara, enFila, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los campos de `Particula`, con el byte en que empieza cada uno y los que ocupa. */
const CAMPOS = [
  { nombre: 'x', tipo: 'float', desde: 0, bytes: 4 },
  { nombre: 'y', tipo: 'float', desde: 4, bytes: 4 },
  { nombre: 'vecinas', tipo: 'int', desde: 8, bytes: 4 },
  { nombre: 'masa', tipo: 'double', desde: 16, bytes: 8 },
] as const;
const MASA = CAMPOS.length - 1;

export interface Estado {
  /** La clase: abajo, a media rampa o arriba. */
  readonly clase: 'abajo' | 'subiendo' | 'arriba';
  readonly lista: boolean;
  readonly bucle: boolean;
  readonly empalme: 'no' | 'bajando' | 'puesto';
  readonly ejecuta: boolean;
  readonly descripcion: boolean;
  readonly nueva: boolean;
  readonly nombre: boolean;
  readonly texto: boolean;
  readonly luz: readonly string[];
}

const NADA: Estado = {
  clase: 'abajo',
  lista: false,
  bucle: false,
  empalme: 'no',
  ejecuta: false,
  descripcion: false,
  nueva: false,
  nombre: false,
  texto: false,
  luz: [],
};
const CON_LISTA: Estado = { ...NADA, clase: 'arriba', lista: true };
export const REPOSO: Estado = {
  ...CON_LISTA,
  bucle: true,
  empalme: 'puesto',
  ejecuta: true,
  descripcion: true,
  nueva: true,
  nombre: true,
  texto: true,
};

export const estadoDelPaso = pasosDe<Estado>({
  'de-masa-a-masa': [
    { ...NADA, luz: ['codigo/clase'] },
    { ...NADA, clase: 'subiendo', luz: ['subida/operador'] },
    { ...NADA, clase: 'arriba', luz: ['valores/clase'] },
    { ...CON_LISTA, luz: ['valores/lista'] },
    { ...CON_LISTA, luz: ['valores/campo', 'codigo/masa'] },
    { ...CON_LISTA, bucle: true, luz: ['bajada/bucle'] },
    { ...CON_LISTA, bucle: true, empalme: 'bajando', luz: ['bajada/empalme'] },
    { ...CON_LISTA, bucle: true, empalme: 'puesto', luz: ['codigo/copia'] },
    { ...CON_LISTA, bucle: true, empalme: 'puesto', ejecuta: true, luz: ['ejecutable/instrucciones'] },
  ],
  'un-tipo-nuevo': [
    { ...CON_LISTA, luz: ['valores/campo'] },
    { ...CON_LISTA, descripcion: true, luz: ['valores/descripcion'] },
    { ...CON_LISTA, descripcion: true, nueva: true, luz: ['bajada/definir'] },
  ],
  'por-donde-se-cuela-un-nombre': [
    { ...CON_LISTA, luz: ['valores/campo'] },
    { ...CON_LISTA, nombre: true, luz: ['valores/nombre'] },
    { ...CON_LISTA, nombre: true, texto: true, luz: ['ejecutable/textos'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const ABAJO = 0.6;
const EN_MEDIO = 3.8;
const ARRIBA = 7.8;
/** Dónde acaba, por detrás, cada terraza. La de arriba llega hasta `FONDO`. */
const FONDO = -13.2;
const PARED = -4.6;
const BORDE = 4.8;
const ACERA = 11.4;
const MITAD = 21.5;
/** Hasta dónde llega el piso del código por la derecha. Más allá pasa el camino de los nombres. */
const ESQUINA = 14.4;

const CASA = { valores: [0, 4.2, -3.4], codigo: [0, 0, 0] } as const satisfies Record<string, V3>;
const ALZADO: Mas = { aparte: CASA.valores, turno: 0 };
const X = { clase: -16.6, lista: -4.6, bucle: -8.4, empalme: -0.6, descripcion: 8.4, nombre: 17.9 } as const;
const Z = { valores: -9.4, codigo: 1, ejecutable: 7.4 } as const;

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const piso = (
  id: string,
  nombre: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  tono: number,
  mas: Mas = {},
): Solido =>
  caja(id, id, [(x0 + x1) / 2, y0, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], 'carton', {
    tono,
    impresos: [
      letra(nombre, 1.15, [-(x1 - x0) / 2 + 0.8 + nombre.length * 0.3, (z1 - z0) / 2 - 0.8], {
        letra: 'interfaz',
      }),
    ],
    ...mas,
  });

const TERRAZAS: readonly Solido[] = [
  piso('ejecutable', 'Ejecutable', [-MITAD, MITAD], [FONDO, ACERA], [0, ABAJO], -0.55),
  piso('codigo', 'Código', [-MITAD, ESQUINA], [FONDO, BORDE], [ABAJO, EN_MEDIO], -0.15),
  piso(
    'valores',
    'Valores, solo mientras se compila',
    [-MITAD, MITAD],
    [FONDO, PARED],
    [EN_MEDIO, ARRIBA],
    0.25,
    ALZADO,
  ),
];

const INCLINADA = 56;
const LARGO = (ARRIBA - EN_MEDIO) / Math.sin((INCLINADA * Math.PI) / 180);
const AVANZA = LARGO * Math.cos((INCLINADA * Math.PI) / 180);

/** Una rampa apoyada en la pared, con el nombre de lo que lleva de un piso a otro. */
const rampa = (pieza: string, x: number, texto: string, ancho: number, estado: Estado): Solido =>
  tarjeta(
    `rampa-${pieza}`,
    pieza,
    [x, (EN_MEDIO + ARRIBA) / 2, PARED + AVANZA / 2],
    { renglones: [texto], cuerpo: 1.05, ancho, fondo: LARGO, grosor: 0.25 },
    {
      giro: [INCLINADA, 0, 0],
      luz: enciende(estado, pieza),
      tono: 0.2,
      aparte: [0, 1.6, 1.2],
      turno: 0.4,
    },
  );

/** Un sitio a media rampa, un poco despegado de ella. */
const aMedia = (x: number): V3 => [x, (EN_MEDIO + ARRIBA) / 2 + 0.6, PARED + AVANZA / 2 + 0.5];

/** El reflejo es una caja cerrada, siempre del mismo tamaño: dentro no hay nada que se pueda mirar. */
const REFLEJO = { mide: [5.4, 2, 3] as V3, material: 'laca' } as const;

function arriba(estado: Estado): readonly Solido[] {
  const { clase, lista, descripcion, nombre } = estado;
  const suelo = (x: number): V3 => [x, ARRIBA, Z.valores];
  const subiendo = clase === 'subiendo';
  const suyos = CAMPOS.map(({ nombre: campo }, i) => ({
    texto: 'info',
    pieza: i === MASA ? 'valores/campo' : 'valores/lista',
    material: 'laca' as const,
    luz:
      estado.luz.includes('valores/lista') ||
      (i === MASA && estado.luz.some((una) => una === 'valores/campo' || una === 'bajada/empalme'))
        ? 1
        : 0,
    campo,
  }));
  const desdeMasa: V3 = [X.lista + 5.7, ARRIBA + 2, Z.valores - 0.4];
  return [
    ...(clase === 'abajo'
      ? []
      : [
          caja(
            'reflejo-de-la-clase',
            'valores/clase',
            subiendo ? aMedia(X.clase) : suelo(X.clase),
            REFLEJO.mide,
            REFLEJO.material,
            {
              luz: Math.max(enciende(estado, 'valores/clase'), subiendo ? 1 : 0),
              ...(subiendo && { giro: [INCLINADA, 0, 0] }),
              impresos: [letra('info', 1.3)],
              ...ALZADO,
            },
          ),
          ...(subiendo
            ? []
            : [
                tarjeta(
                  'quien-es-la-clase',
                  'valores/clase',
                  [X.clase, ARRIBA, Z.valores + 2.3],
                  { renglones: ['Particula'], cuerpo: 0.9, ancho: REFLEJO.mide[0], grosor: 0.12 },
                  ALZADO,
                ),
              ]),
        ]),
    ...(lista
      ? [
          caja(
            'bandeja-de-la-lista',
            'valores/lista',
            [X.lista, ARRIBA, Z.valores + 0.5],
            [15.4, 0.3, 5.4],
            'papel',
            {
              tono: -0.2,
              ...ALZADO,
            },
          ),
          ...celdas(
            'reflejo',
            'valores/lista',
            {
              celdas: suyos,
              centro: [X.lista, ARRIBA + 0.3, Z.valores],
              mide: [3.5, 1.7, 2.6],
              cuerpo: 1,
              alPie: (i) => CAMPOS[i]?.nombre ?? '',
            },
            ALZADO,
          ),
          ...flecha(
            'pregunta-los-campos',
            'valores/lista',
            [X.clase + 2.7, ARRIBA + 1.4, Z.valores],
            [X.lista - 7.4, ARRIBA + 1.2, Z.valores],
            { arco: 0.6 },
            { luz: estado.luz.includes('valores/lista') ? 1 : 0.1, ...ALZADO },
          ),
        ]
      : []),
    ...(descripcion
      ? [
          tarjeta(
            'encargo',
            'valores/descripcion',
            [X.descripcion, ARRIBA, Z.valores + 0.4],
            { renglones: ['masa', 'array<double, 1000>'], cuerpo: 0.9, ancho: 11.6, fondo: 3.4 },
            { luz: enciende(estado, 'valores/descripcion'), ...ALZADO },
          ),
          ...flecha(
            'encarga',
            'valores/descripcion',
            desdeMasa,
            [X.descripcion - 3, ARRIBA + 0.5, Z.valores - 0.9],
            { arco: 1.2 },
            { luz: Math.max(0.1, enciende(estado, 'valores/descripcion')), ...ALZADO },
          ),
        ]
      : []),
    ...(nombre
      ? [
          tarjeta(
            'nombre-pedido',
            'valores/nombre',
            [X.nombre, ARRIBA, Z.valores + 0.4],
            { renglones: ['"masa"'], cuerpo: 1.3, ancho: 6, fondo: 3 },
            { luz: enciende(estado, 'valores/nombre'), ...ALZADO },
          ),
          ...flecha(
            'pide-el-nombre',
            'valores/nombre',
            desdeMasa,
            [X.nombre - 1.6, ARRIBA + 0.5, Z.valores - 0.9],
            { arco: 3.2 },
            { luz: Math.max(0.1, enciende(estado, 'valores/nombre')), ...ALZADO },
          ),
        ]
      : []),
  ];
}

/** Una declaración escrita en su papel: el título y un renglón por campo. */
function declaracion(
  id: string,
  titulo: string,
  x: number,
  ancho: number,
  {
    pieza,
    deMasa,
    luz,
    luzDeMasa,
    tipoDe,
  }: {
    pieza: string;
    deMasa: string;
    luz: number;
    luzDeMasa: number;
    tipoDe: (tipo: string) => string;
  },
): readonly Solido[] {
  const renglon = 1.2;
  const sube: Mas = { aparte: [0, 1.4, 0], turno: 0.7 };
  return [
    caja(id, pieza, [x, EN_MEDIO, Z.codigo], [ancho, 0.25, 6.4], 'papel', {
      luz,
      impresos: [
        letra(`struct ${titulo} {`, 0.85, [-ancho / 2 + 0.4 + `struct ${titulo} {`.length * 0.265, -2.45]),
        letra('};', 0.85, [-ancho / 2 + 0.95, 2.6]),
      ],
      ...sube,
    }),
    ...CAMPOS.map(({ nombre, tipo }, i) =>
      tarjeta(
        `${id}/${nombre}`,
        i === MASA ? deMasa : pieza,
        [x + 0.3, EN_MEDIO + 0.25, Z.codigo - 1.4 + i * renglon * 0.95],
        {
          renglones: [`${tipoDe(tipo)} ${nombre};`],
          cuerpo: 0.8,
          ancho: ancho - 1.2,
          fondo: 1.05,
          grosor: 0.18,
        },
        { ...sube, luz: i === MASA ? luzDeMasa : luz, tono: 0.3 },
      ),
    ),
  ];
}

function enElCodigo(estado: Estado): readonly Solido[] {
  const { bucle, empalme, nueva } = estado;
  const columnas = enFila(2, 6.1, [-4.4, EN_MEDIO, 0]);
  const hueco = (i: number): V3 => [
    columnas[i % 2]?.[0] ?? 0,
    EN_MEDIO,
    Z.codigo - 1.4 + Math.floor(i / 2) * 3,
  ];
  const sube: Mas = { aparte: [0, 1.4, 0], turno: 0.7 };
  return [
    ...declaracion('particula', 'Particula', X.clase, 9, {
      pieza: 'codigo/clase',
      deMasa: 'codigo/masa',
      luz: enciende(estado, 'codigo/clase'),
      luzDeMasa: Math.max(enciende(estado, 'codigo/clase'), enciende(estado, 'codigo/masa')),
      tipoDe: (tipo) => tipo,
    }),
    ...(bucle
      ? CAMPOS.flatMap(({ nombre }, i) => {
          const [x, y, z] = hueco(i);
          const suya = i === MASA ? 'codigo/copia' : 'bajada/bucle';
          const encendida = i === MASA ? enciende(estado, 'codigo/copia') : 0;
          return [
            caja(`bloque-${nombre}`, 'bajada/bucle', hueco(i), [5.9, 0.35, 2.7], 'carton', {
              tono: 0.35,
              luz: enciende(estado, 'bajada/bucle'),
              impresos: empalme === 'no' ? [letra('{ p.[:m:] }', 0.85)] : [],
              ...sube,
            }),
            ...(empalme === 'no'
              ? []
              : [
                  tarjeta(
                    `copia-${nombre}`,
                    suya,
                    empalme === 'bajando'
                      ? i === MASA
                        ? aMedia(X.empalme)
                        : [x, y + 0.35, z]
                      : [x, y + 0.35, z],
                    { renglones: [`p.${nombre}`], cuerpo: 0.9, ancho: 5.3, fondo: 2, grosor: 0.35 },
                    {
                      ...sube,
                      luz: Math.max(encendida, empalme === 'bajando' && i === MASA ? 1 : 0),
                      ...(empalme === 'bajando' && i === MASA && { giro: [INCLINADA, 0, 0] }),
                    },
                  ),
                ]),
          ];
        })
      : []),
    ...(nueva
      ? declaracion('columnas', 'Columnas', X.descripcion, 11.6, {
          pieza: 'bajada/definir',
          deMasa: 'bajada/definir',
          luz: enciende(estado, 'bajada/definir'),
          luzDeMasa: enciende(estado, 'bajada/definir'),
          tipoDe: (tipo) => `array<${tipo}, 1000>`,
        })
      : []),
  ];
}

const BYTE = 0.68;

function enElEjecutable(estado: Estado): readonly Solido[] {
  const { ejecuta, nombre, texto } = estado;
  const inicio = -14.6;
  const z = Z.ejecutable;
  return [
    ...(ejecuta
      ? [
          // Los 24 bytes de una partícula, sin nombres: aquí solo quedan los sitios.
          ...CAMPOS.map(({ desde, bytes }, i) =>
            caja(
              `bytes-${String(desde)}`,
              'ejecutable/instrucciones',
              [inicio + (desde + bytes / 2) * BYTE, ABAJO, z - 0.9],
              [bytes * BYTE - 0.1, 0.8, 2],
              i === MASA ? 'silicio' : 'papel',
              {
                luz: i === MASA ? Math.max(0.2, enciende(estado, 'ejecutable/instrucciones')) : 0,
                tono: -0.25,
                impresos: [letra(String(desde), 0.9)],
              },
            ),
          ),
          tarjeta(
            'instruccion',
            'ejecutable/instrucciones',
            [9.2, ABAJO, z - 0.9],
            { renglones: ['movsd xmm0, [rdi+16]'], cuerpo: 0.95, ancho: 13.4, fondo: 2, grosor: 0.3 },
            { luz: enciende(estado, 'ejecutable/instrucciones') },
          ),
          ...flecha(
            'lee-ocho-bytes',
            'ejecutable/instrucciones',
            [2.5, ABAJO + 0.3, z - 0.9],
            [inicio + 24 * BYTE + 0.1, ABAJO + 0.5, z - 0.9],
            { arco: 0.5 },
            { luz: Math.max(0.1, enciende(estado, 'ejecutable/instrucciones')) },
          ),
          ...flecha(
            'se-traduce',
            'ejecutable/instrucciones',
            [-1.4, EN_MEDIO + 0.4, Z.codigo + 2.9],
            [inicio + 20 * BYTE, ABAJO + 0.8, z - 1.6],
            { arco: 0.8 },
            { luz: Math.max(0.1, enciende(estado, 'ejecutable/instrucciones')) },
          ),
        ]
      : []),
    ...(texto
      ? [
          tarjeta(
            'texto-dentro',
            'ejecutable/textos',
            [X.nombre, ABAJO, z + 0.8],
            { renglones: ['"masa"'], cuerpo: 1.3, ancho: 6, fondo: 3 },
            { luz: enciende(estado, 'ejecutable/textos') },
          ),
        ]
      : []),
    ...(nombre && texto
      ? flecha(
          'el-nombre-se-cuela',
          'ejecutable/textos',
          [X.nombre, ARRIBA + 0.3, PARED - 1.2],
          [X.nombre, ABAJO + 0.6, z - 0.6],
          { arco: 2.4 },
          { luz: Math.max(0.1, enciende(estado, 'ejecutable/textos')) },
        )
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...TERRAZAS,
  rampa('subida/operador', X.clase, '^^Particula', 8.4, estado),
  rampa('bajada/bucle', X.bucle, 'template for', 8, estado),
  rampa('bajada/empalme', X.empalme, '[:m:]', 5.6, estado),
  rampa('bajada/definir', X.descripcion, 'define_aggregate', 11.4, estado),
  ...arriba(estado),
  ...enElCodigo(estado),
  ...enElEjecutable(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
