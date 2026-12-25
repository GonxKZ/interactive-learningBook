/**
 * Una casa con tres alturas. Abajo está el ejecutable, encima el código y arriba del todo los valores. A los valores se
 * sube por una escalera, la de `^^`, y se vuelve al código por cinco toboganes. Cada campo tiene el suyo, que acaba en el
 * bloque que le toca, y el ancho es el de `define_aggregate`.
 *
 * De los valores al ejecutable solo hay un camino, por fuera de la casa: el de un nombre que se ha pedido. Al separarla,
 * los valores se levantan y lo de abajo sigue entero sin ellos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  celdas,
  conCamara,
  enFila,
  flecha,
  letra,
  medidaDe,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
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
  /** La clase: abajo, a media escalera o arriba. */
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
    { ...CON_LISTA, luz: ['valores/campo'] },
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

/** A qué altura se anda en cada piso. */
const Y = { ejecutable: 1.2, codigo: 3, valores: 6.6 } as const;
/** Dónde acaba cada piso por delante, y la casa por detrás. */
const FONDO = -11.2;
const PARED = -5;
const BORDE = 5.6;
const ACERA = 11.6;
/** De lado a lado. A la izquierda de `ENTRADA` no hay piso de arriba, y es donde está la escalera. */
const IZQUIERDA = -18.2;
const ENTRADA = -11.8;
const DERECHA = 33.8;

const CASA: V3 = [0, 4.2, -3.4];
const ARRIBA: Mas = { aparte: CASA, turno: 0 };
const EN_MEDIO: Mas = { aparte: [0, 2, -1], turno: 0.4 };
const SUBE: Mas = { aparte: [0, 1.2, 0], turno: 0.7 };

/** Un campo y lo que sale de él van en la misma columna: el reflejo arriba, el tobogán y el bloque. */
const COLUMNA = 5.9;
const X = { clase: -8.5, lista: 6.95, nueva: 26.7, nombre: 30.2, texto: 32.2 } as const;
const deCampo = (i: number): number => X.lista + (i - (CAMPOS.length - 1) / 2) * COLUMNA;
const Z = { escalera: -7.4, valores: -8.2, bloques: 0.8, instruccion: 6.95, bytes: 9.9 } as const;

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

/** Un piso, con su nombre escrito en la pared que da a quien mira. */
function piso(
  id: string,
  { nombre, cuerpo, en }: { readonly nombre: string; readonly cuerpo: number; readonly en: number },
  [x0, x1]: readonly [number, number],
  z1: number,
  [y0, y1]: readonly [number, number],
  tono: number,
  mas: Mas = {},
): readonly Solido[] {
  const [ancho] = medidaDe({ renglones: [nombre], cuerpo });
  // Sin el aire de una tarjeta: la placa es del color de la pared, y solo se ve la letra.
  return [
    caja(id, id, [(x0 + x1) / 2, y0, (FONDO + z1) / 2], [x1 - x0, y1 - y0, z1 - FONDO], 'carton', {
      tono,
      ...mas,
    }),
    caja(`${id}/nombre`, id, [en, (y0 + y1) / 2, z1], [ancho - cuerpo, 0.05, cuerpo * 1.2], 'carton', {
      tono,
      giro: [90, 0, 0],
      impresos: [letra(nombre, cuerpo, [0, 0], { letra: 'interfaz' })],
      ...mas,
    }),
  ];
}

const PISOS: readonly Solido[] = [
  ...piso(
    'ejecutable',
    { nombre: 'Ejecutable', cuerpo: 0.95, en: IZQUIERDA + 4 },
    [IZQUIERDA, DERECHA + 1.8],
    ACERA,
    [0, Y.ejecutable],
    -0.5,
  ),
  ...piso(
    'codigo',
    { nombre: 'Código', cuerpo: 1.4, en: IZQUIERDA + 3.4 },
    [IZQUIERDA, DERECHA],
    BORDE,
    [Y.ejecutable, Y.codigo],
    -0.15,
  ),
  ...piso(
    'valores',
    { nombre: 'Valores', cuerpo: 1.35, en: X.clase - 0.2 },
    [ENTRADA, DERECHA],
    PARED,
    [Y.codigo, Y.valores],
    0.25,
    ARRIBA,
  ),
];

const PELDANOS = 5;
const HUELLA = (ENTRADA - IZQUIERDA - 0.4) / PELDANOS;
const CONTRAHUELLA = (Y.valores - Y.codigo) / (PELDANOS + 1);

/** La escalera de `^^`. Se ve de lado, y el último escalón es ya el piso de arriba. */
const escalera = (estado: Estado): readonly Solido[] => [
  ...Array.from({ length: PELDANOS }, (_, i) =>
    caja(
      `escalera/${String(i)}`,
      'subida/operador',
      [ENTRADA + (i + 0.5 - PELDANOS) * HUELLA, Y.codigo, Z.escalera],
      [HUELLA, (i + 1) * CONTRAHUELLA, 4.6],
      'carton',
      { tono: i % 2 === 0 ? 0.35 : 0.2, luz: enciende(estado, 'subida/operador'), ...EN_MEDIO },
    ),
  ),
  caja(
    'escalera/operador',
    'subida/operador',
    [ENTRADA - 2.1, Y.codigo + 0.95, Z.escalera + 2.3],
    [2.9, 0.12, 1.75],
    'papel',
    {
      giro: [90, 0, 0],
      luz: enciende(estado, 'subida/operador'),
      impresos: [letra('^^', 1.9)],
      ...EN_MEDIO,
    },
  ),
];

interface Tobogan {
  readonly pieza: string;
  readonly texto: string;
  readonly cuerpo: number;
  readonly x: number;
  readonly ancho: number;
  /** Lo que avanza hacia quien mira mientras baja un piso. */
  readonly avanza: number;
  readonly luz: number;
}

const inclinacion = (avanza: number): number => (Math.atan2(Y.valores - Y.codigo, avanza) * 180) / Math.PI;

/** Un punto del tobogán: 0 es arriba y 1 abajo. `sobre` es lo que se despega de él. */
const enTobogan = (x: number, avanza: number, parte: number, sobre: number): V3 => {
  const angulo = (inclinacion(avanza) * Math.PI) / 180;
  return [
    x,
    Y.valores - parte * (Y.valores - Y.codigo) + sobre * Math.cos(angulo),
    PARED + parte * avanza + sobre * Math.sin(angulo),
  ];
};

const CHAPA = 0.2;

/** Una chapa con sus dos barandas, del borde del piso de arriba al de abajo. */
function tobogan(id: string, { pieza, texto, cuerpo, x, ancho, avanza, luz }: Tobogan): readonly Solido[] {
  const largo = Math.hypot(Y.valores - Y.codigo, avanza);
  const comun: Mas = { giro: [inclinacion(avanza), 0, 0], luz, ...EN_MEDIO };
  return [
    caja(id, pieza, enTobogan(x, avanza, 0.5, 0), [ancho, CHAPA, largo], 'papel', {
      tono: 0.2,
      impresos: [letra(texto, cuerpo, [0, avanza > 3 ? -largo / 4 : 0])],
      ...comun,
    }),
    ...([-1, 1] as const).map((lado) =>
      caja(
        `${id}/baranda${lado < 0 ? '-i' : '-d'}`,
        pieza,
        enTobogan(x + lado * (ancho / 2 - 0.1), avanza, 0.5, CHAPA),
        [0.2, 0.45, largo],
        'cobre',
        comun,
      ),
    ),
  ];
}

const AVANZA = 4.1;
const TOBOGANES = (estado: Estado): readonly Solido[] => [
  ...CAMPOS.flatMap(({ nombre }, i) =>
    tobogan(`tobogan-${nombre}`, {
      pieza: 'bajada/empalme',
      texto: '[:m:]',
      cuerpo: 1.35,
      x: deCampo(i),
      ancho: 5.3,
      avanza: AVANZA,
      luz: i === MASA ? enciende(estado, 'bajada/empalme') : 0,
    }),
  ),
  ...tobogan('tobogan-nueva', {
    pieza: 'bajada/definir',
    texto: 'define_aggregate',
    cuerpo: 1.2,
    x: X.nueva,
    ancho: 13.4,
    avanza: 2.6,
    luz: enciende(estado, 'bajada/definir'),
  }),
];

/** El reflejo es una caja cerrada, siempre igual: dentro no hay nada que se pueda mirar. */
const DE_LA_CLASE: V3 = [5, 1.9, 2.8];
const BANDEJA = 0.3;
const ALTO_DE_CAMPO = 1.7;

function arriba(estado: Estado): readonly Solido[] {
  const { clase, lista, descripcion, nombre } = estado;
  const subiendo = clase === 'subiendo';
  const enLista = enciende(estado, 'valores/lista');
  const enMasa = enciende(estado, 'valores/campo');
  const desdeMasa: V3 = [deCampo(MASA) + 2.2, Y.valores + BANDEJA + ALTO_DE_CAMPO, Z.valores - 0.6];
  return [
    ...(clase === 'abajo'
      ? []
      : [
          caja(
            'reflejo-de-la-clase',
            'valores/clase',
            subiendo
              ? [ENTRADA - 2.5 * HUELLA, Y.codigo + 3.6 * CONTRAHUELLA, Z.escalera]
              : [X.clase, Y.valores, Z.valores - 0.4],
            subiendo ? [7.2, 0.6, 2.4] : DE_LA_CLASE,
            subiendo ? 'papel' : 'laca',
            {
              luz: Math.max(enciende(estado, 'valores/clase'), subiendo ? 1 : 0),
              // Entra un nombre y sale un valor.
              impresos: [subiendo ? letra('Particula', 1.25) : letra('info', 1.5)],
              ...(subiendo && { giro: [0, 0, (Math.atan2(CONTRAHUELLA, HUELLA) * 180) / Math.PI] }),
              ...ARRIBA,
            },
          ),
          ...(subiendo
            ? []
            : [
                tarjeta(
                  'quien-es-la-clase',
                  'valores/clase',
                  [X.clase, Y.valores, Z.valores + 2],
                  { renglones: ['Particula'], cuerpo: 0.95, grosor: 0.12 },
                  ARRIBA,
                ),
              ]),
        ]),
    ...(lista
      ? [
          caja(
            'bandeja-de-la-lista',
            'valores/lista',
            [X.lista, Y.valores, Z.valores + 0.3],
            [CAMPOS.length * COLUMNA + 0.4, BANDEJA, 4.9],
            'papel',
            { tono: -0.2, luz: enLista, ...ARRIBA },
          ),
          ...celdas(
            'reflejo',
            'valores/lista',
            {
              celdas: CAMPOS.map((_, i) => ({
                texto: 'info',
                pieza: i === MASA ? 'valores/campo' : 'valores/lista',
                material: 'laca' as const,
                luz: i === MASA ? Math.max(enLista, enMasa) : enLista,
              })),
              centro: [X.lista, Y.valores + BANDEJA, Z.valores - 0.6],
              mide: [COLUMNA - 0.15, ALTO_DE_CAMPO, 2.7],
              cuerpo: 1.45,
              alPie: (i) => CAMPOS[i]?.nombre ?? '',
            },
            ARRIBA,
          ).map((uno) =>
            // El nombre del que baja está justo encima de su tobogán.
            uno.id === `reflejo/${String(MASA)}/pie`
              ? { ...uno, luz: Math.max(enMasa, enciende(estado, 'bajada/empalme')) }
              : uno,
          ),
          ...flecha(
            'pregunta-los-campos',
            'valores/lista',
            [X.clase + 2.2, Y.valores + DE_LA_CLASE[1], Z.valores - 0.6],
            [deCampo(0) - 2.4, Y.valores + BANDEJA + ALTO_DE_CAMPO, Z.valores - 0.6],
            { arco: 0.6 },
            { luz: Math.max(0.1, enLista), ...ARRIBA },
          ),
        ]
      : []),
    ...(descripcion
      ? [
          tarjeta(
            'encargo',
            'valores/descripcion',
            [X.nueva, Y.valores, -6.95],
            { renglones: ['masa', 'array<double, 1000>'], cuerpo: 1.05, ancho: 13.4 },
            { luz: enciende(estado, 'valores/descripcion'), ...ARRIBA },
          ),
          ...flecha(
            'encarga',
            'valores/descripcion',
            desdeMasa,
            [X.nueva - 5.6, Y.valores + 0.4, -7.7],
            { arco: 0.9 },
            { luz: Math.max(0.1, enciende(estado, 'valores/descripcion')), ...ARRIBA },
          ),
        ]
      : []),
    ...(nombre
      ? [
          tarjeta(
            'nombre-pedido',
            'valores/nombre',
            [X.nombre, Y.valores, -9.9],
            { renglones: ['"masa"'], cuerpo: 1.3 },
            { luz: enciende(estado, 'valores/nombre'), ...ARRIBA },
          ),
          ...flecha(
            'pide-el-nombre',
            'valores/nombre',
            desdeMasa,
            [X.nombre - 2.6, Y.valores + 0.4, -10.2],
            { arco: 1.6 },
            { luz: Math.max(0.1, enciende(estado, 'valores/nombre')), ...ARRIBA },
          ),
        ]
      : []),
  ];
}

/** Una declaración escrita en su papel: el título, un renglón por campo y la llave que cierra. */
function declaracion(
  id: string,
  titulo: string,
  {
    x,
    z,
    ancho,
    cuerpo,
  }: { readonly x: number; readonly z: number; readonly ancho: number; readonly cuerpo: number },
  {
    pieza,
    deMasa,
    luz,
    luzDeMasa,
    tipoDe,
  }: {
    readonly pieza: string;
    readonly deMasa: string;
    readonly luz: number;
    readonly luzDeMasa: number;
    readonly tipoDe: (tipo: string) => string;
  },
): readonly Solido[] {
  const renglon = cuerpo * 1.48;
  const alPrincipio = (texto: string): number => -ancho / 2 + cuerpo * (0.5 + texto.length * 0.3);
  const abre = `struct ${titulo} {`;
  return [
    caja(id, pieza, [x, Y.codigo, z], [ancho, 0.25, 6.2 * renglon], 'papel', {
      luz,
      impresos: [
        letra(abre, cuerpo, [alPrincipio(abre), -2.5 * renglon]),
        letra('};', cuerpo, [alPrincipio('};'), 2.5 * renglon]),
      ],
      ...SUBE,
    }),
    ...CAMPOS.map(({ nombre, tipo }, i) => {
      const suyo = `${tipoDe(tipo)} ${nombre};`;
      const mide = ancho - cuerpo * 1.4;
      return caja(
        `${id}/${nombre}`,
        i === MASA ? deMasa : pieza,
        [x + cuerpo * 0.4, Y.codigo + 0.25, z + (i - 1.5) * renglon],
        [mide, 0.18, renglon * 0.92],
        'papel',
        {
          luz: i === MASA ? luzDeMasa : luz,
          tono: 0.3,
          impresos: [letra(suyo, cuerpo, [-mide / 2 + cuerpo * (0.4 + suyo.length * 0.3), 0])],
          ...SUBE,
        },
      );
    }),
  ];
}

const TABLERO = 0.3;

function enElCodigo(estado: Estado): readonly Solido[] {
  const { bucle, empalme, nueva } = estado;
  const enBucle = enciende(estado, 'bajada/bucle');
  const sitios = enFila(CAMPOS.length, COLUMNA, [X.lista, Y.codigo + TABLERO, Z.bloques]);
  const copia = (i: number, sitio: V3): Solido => {
    const bajando = empalme === 'bajando' && i === MASA;
    const nombre = CAMPOS[i]?.nombre ?? '';
    return caja(
      `copia-${nombre}`,
      i === MASA ? 'codigo/copia' : 'bajada/bucle',
      bajando ? enTobogan(sitio[0], AVANZA, 0.74, CHAPA) : [sitio[0], sitio[1] + 0.2, sitio[2]],
      [bajando ? 4.6 : 5.5, 0.35, 2],
      'papel',
      {
        tono: 0.3,
        luz: i === MASA ? Math.max(enciende(estado, 'codigo/copia'), bajando ? 1 : 0) : enBucle,
        impresos: [letra(`p.${nombre}`, 0.98)],
        ...(bajando && { giro: [inclinacion(AVANZA), 0, 0] }),
        ...SUBE,
      },
    );
  };
  return [
    ...declaracion(
      'particula',
      'Particula',
      { x: -11.5, z: 0.5, ancho: 12.7, cuerpo: 1.08 },
      {
        pieza: 'codigo/clase',
        deMasa: 'codigo/masa',
        luz: enciende(estado, 'codigo/clase'),
        luzDeMasa: Math.max(enciende(estado, 'codigo/clase'), enciende(estado, 'codigo/masa')),
        tipoDe: (tipo) => tipo,
      },
    ),
    ...(bucle
      ? [
          caja(
            'bucle',
            'bajada/bucle',
            [X.lista, Y.codigo, 2.35],
            [CAMPOS.length * COLUMNA + 0.4, TABLERO, 5.6],
            'carton',
            {
              tono: 0.35,
              luz: enBucle,
              impresos: [letra('template for', 1.45, [-CAMPOS.length * COLUMNA * 0.26, 1.7])],
              ...SUBE,
            },
          ),
          ...sitios.flatMap((sitio, i) => [
            caja(`bloque-${String(i)}`, 'bajada/bucle', sitio, [COLUMNA - 0.2, 0.2, 2.6], 'papel', {
              tono: -0.1,
              luz: enBucle,
              impresos: empalme === 'no' ? [letra('p.[:m:]', 1.2)] : [],
              ...SUBE,
            }),
            ...(empalme === 'no' ? [] : [copia(i, sitio)]),
          ]),
        ]
      : []),
    ...(nueva
      ? declaracion(
          'columnas',
          'Columnas',
          { x: X.nueva, z: 1.5, ancho: 13.6, cuerpo: 0.82 },
          {
            pieza: 'bajada/definir',
            deMasa: 'bajada/definir',
            luz: enciende(estado, 'bajada/definir'),
            luzDeMasa: enciende(estado, 'bajada/definir'),
            tipoDe: (tipo) => `array<${tipo}, 1000>`,
          },
        )
      : []),
  ];
}

const BYTE = 0.72;

function enElEjecutable(estado: Estado): readonly Solido[] {
  const { ejecuta, nombre, texto } = estado;
  const luz = enciende(estado, 'ejecutable/instrucciones');
  const deMasa = deCampo(MASA);
  // El campo que se lee queda debajo de su bloque.
  const inicio = deMasa - 20 * BYTE;
  return [
    ...(ejecuta
      ? [
          // Los 24 bytes de una partícula, sin nombres: aquí solo quedan los sitios.
          caja(
            'bytes',
            'ejecutable/instrucciones',
            [inicio + 12 * BYTE, Y.ejecutable, Z.bytes],
            [24 * BYTE + 0.4, 0.2, 2.6],
            'papel',
            { tono: -0.45 },
          ),
          ...CAMPOS.map(({ desde, bytes }, i) =>
            caja(
              `bytes-${String(desde)}`,
              'ejecutable/instrucciones',
              [inicio + (desde + bytes / 2) * BYTE, Y.ejecutable + 0.2, Z.bytes],
              [bytes * BYTE - 0.12, 0.8, 2.1],
              i === MASA ? 'silicio' : 'papel',
              { luz: i === MASA ? luz : 0, tono: -0.2, impresos: [letra(String(desde), 1.3)] },
            ),
          ),
          tarjeta(
            'instruccion',
            'ejecutable/instrucciones',
            [deMasa - 5.6, Y.ejecutable, Z.instruccion],
            { renglones: ['movsd xmm0, [rdi+16]'], cuerpo: 1.15, grosor: 0.35 },
            { luz },
          ),
          ...flecha(
            'lee-ocho-bytes',
            'ejecutable/instrucciones',
            [deMasa, Y.ejecutable + 0.35, Z.instruccion + 0.8],
            [deMasa, Y.ejecutable + 1, Z.bytes - 0.95],
            { arco: 0.5 },
            { luz: Math.max(0.1, luz) },
          ),
          ...flecha(
            'se-traduce',
            'ejecutable/instrucciones',
            [deMasa + 2.3, Y.codigo + TABLERO + 0.55, Z.bloques + 0.8],
            [deMasa + 1.6, Y.ejecutable + 0.35, Z.instruccion - 0.8],
            { arco: 3 },
            { luz: Math.max(0.1, luz) },
          ),
        ]
      : []),
    ...(texto
      ? [
          tarjeta(
            'texto-dentro',
            'ejecutable/textos',
            [X.texto, Y.ejecutable, 8.4],
            { renglones: ['"masa"'], cuerpo: 1.3 },
            { luz: enciende(estado, 'ejecutable/textos') },
          ),
        ]
      : []),
    ...(nombre && texto
      ? flecha(
          'el-nombre-se-cuela',
          'ejecutable/textos',
          [X.nombre + 2.9, Y.valores + 0.4, -9.9],
          [X.texto + 2.6, Y.ejecutable + 0.4, 7.7],
          { arco: 2.6 },
          { luz: Math.max(0.1, enciende(estado, 'ejecutable/textos')) },
        )
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...PISOS,
  ...escalera(estado),
  ...TOBOGANES(estado),
  ...arriba(estado),
  ...enElCodigo(estado),
  ...enElEjecutable(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
