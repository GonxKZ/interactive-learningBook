/**
 * La vuelta de la línea: arriba, la fila abierta y la columna que se pide; en medio, lo que pone en cada viaje cada una de
 * las ocho patas del quinto chip y, a su derecha, la palabra que sale al juntar los ocho; delante, quién se queda con ella.
 * Los bytes son los del programa de la portada, de `2000` a `207f` de su ejecutable, y los tiempos, los de DDR3-1600 de
 * once ciclos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Mirada = 'fila' | 'selector' | 'patas' | 'flancos' | 'linea' | 'caches' | 'puts' | 'pantalla';

/** Ocho palabras de ocho bytes. Lo que se puede leer va como letra, lo demás en hexadecimal y en blanco lo que no se sabe. */
type Linea = readonly (readonly string[])[];

export interface Estado {
  readonly ocurre: readonly Mirada[];
  readonly linea: Linea;
  /** La columna que dice la orden, y `null` si aún no ha llegado. Su palabra es la del primer viaje. */
  readonly columna: number | null;
  /** Cuántos viajes han llegado, de 0 a 8. */
  readonly viajes: number;
  /** Las palabras que le hacen falta a alguien. */
  readonly interesan: readonly number[];
  readonly nanos: number;
  readonly caches: 'vacias' | 'llenas' | 'no-hay';
  /** Cuántos bytes de la frase ha leído ya `puts`, de 0 a 12. */
  readonly leidos: number;
  readonly escrita?: boolean;
  /** La pata que vale 8 no hace contacto. */
  readonly rota?: boolean;
  /** Se han leído las 128 líneas de la fila. */
  readonly todas?: boolean;
}

const PALABRAS = 8;
const BITS = 8;
const EL_QUINTO = 4;
const NADA = Array.from({ length: PALABRAS }, () => Array.from({ length: BITS }, () => ''));
const LA_DE_LA_FRASE: Linea = [
  ['01', '00', '02', '00', 'H', 'o', 'l', 'a'],
  [',', '␣', 'm', 'u', 'n', 'd', 'o', '00'],
  ['01', '1b', '03', '3b', '34', '00', '00', '00'],
  ['05', '00', '00', '00', '10', 'f0', 'ff', 'ff'],
  ['68', '00', '00', '00', '30', 'f0', 'ff', 'ff'],
  ['90', '00', '00', '00', '40', 'f0', 'ff', 'ff'],
  ['a8', '00', '00', '00', '50', 'f0', 'ff', 'ff'],
  ['50', '00', '00', '00', '39', 'f1', 'ff', 'ff'],
];
const LA_DE_DETRAS: Linea = [
  ['c0', '00', '00', '00', '00', '00', '00', '00'],
  ['14', '00', '00', '00', '00', '00', '00', '00'],
  ['01', '7a', '52', '00', '01', '78', '10', '01'],
  ['1b', '0c', '07', '08', '90', '01', '00', '00'],
  ['14', '00', '00', '00', '1c', '00', '00', '00'],
  ['f8', 'ef', 'ff', 'ff', '26', '00', '00', '00'],
  ['00', '44', '07', '10', '00', '00', '00', '00'],
  ['24', '00', '00', '00', '34', '00', '00', '00'],
];
/** Si la frase cayera entre dos líneas: ocho letras al final de una, y tres y el 0 al principio de la otra. */
const EL_PRINCIPIO: Linea = [...NADA.slice(1), ['H', 'o', 'l', 'a', ',', '␣', 'm', 'u']];
const EL_FINAL: Linea = [['n', 'd', 'o', '00', '', '', '', ''], ...NADA.slice(1)];

/** Dónde empieza cada fila de cosas, contando desde el fondo. */
const Z = {
  fila: -17.2,
  selector: -14.8,
  columna: -10.8,
  chips: -9.4,
  patas: -8,
  viajes: -6.7,
  caches: 10.6,
  frase: 14.6,
  cuenta: 20.4,
  pantalla: 19.6,
} as const;
const HONDO = 1.85;
/** Lo que mide un chip de delante atrás. Con menos, a «quinto chip» se le sale de la caja el rabo de la «q». */
const DEL_CHIP = 2.6;
const zDelViaje = (viaje: number): number => Z.viajes + viaje * HONDO;
/** El cuerpo de cada fila. Mengua hacia delante, y así en la página se ven todas del mismo tamaño. */
const DE_CADA_VIAJE = [2.12, 2.07, 2.01, 1.95, 1.89, 1.83, 1.77, 1.72] as const;
const cuerpoDe = (viaje: number): number => DE_CADA_VIAJE[viaje] ?? CUERPO;
const xDelBit = (bit: number): number => -20.1 + bit * 1.82;
const xDelByte = (byte: number): number => 0.45 + byte * 2.8;
const CUERPO = 1.9;
/** El de lo que está más al fondo, que se ve más pequeño. */
const CUERPO_DEL_FONDO = 2.48;
const decimales = new Intl.NumberFormat('es', { maximumFractionDigits: 3 });
const enciende = ({ ocurre }: Estado, cual: Mirada): number => (ocurre.includes(cual) ? 1 : 0);

/** El orden en el que salen las palabras según la que se pida: primero las de su mitad, dando la vuelta, y luego las otras. */
const enQueOrden = (columna: number): readonly number[] =>
  Array.from({ length: PALABRAS }, (_, viaje) => {
    const mitad = (columna & 4) ^ (viaje < 4 ? 0 : 4);
    return mitad | ((columna + viaje) & 3);
  });

const LINEAS_A_LA_VISTA = 8;
const xDeLinea = (linea: number): number => -12.42 + linea * 3.55;

/** Los amplificadores de la fila 7935. Cada bloque es una línea, y lleva escrita su primera columna. */
function fila(estado: Estado): readonly Solido[] {
  const { columna, todas = false } = estado;
  const suya = columna === null ? null : Math.floor(columna / PALABRAS);
  const luz = enciende(estado, 'fila');
  return [
    caja('fila', 'fila-abierta', [0, 0, Z.fila], [42, 0.4, 3.3], 'resina', {
      luz: luz * 0.3,
      impresos: [
        letra('7935', CUERPO_DEL_FONDO, [-17.55, 0], { tinta: 'claro' }),
        letra('+120', CUERPO_DEL_FONDO, [17.55, 0], { tinta: 'claro' }),
      ],
    }),
    ...Array.from({ length: LINEAS_A_LA_VISTA }, (_, linea) => {
      const leida = todas || linea === suya;
      return caja(
        `linea/${String(linea)}`,
        'fila-abierta',
        [xDeLinea(linea), 0.4, Z.fila],
        [3.3, leida ? 0.8 : 0.4, 2.6],
        leida ? 'papel' : 'carton',
        {
          luz: leida ? Math.max(luz, enciende(estado, 'selector')) : 0,
          impresos: [letra(String(linea * PALABRAS), CUERPO_DEL_FONDO)],
        },
      );
    }),
  ];
}

/** El selector y, delante, la orden que ha recibido. Si aún no la hay, la tarjeta espera dentro de la fila. */
function selector(estado: Estado): readonly Solido[] {
  const { columna, todas = false } = estado;
  const luz = enciende(estado, 'selector');
  const linea = columna === null ? 0 : Math.min(LINEAS_A_LA_VISTA - 1, Math.floor(columna / PALABRAS));
  return [
    caja('selector', 'selector', [0, 0, Z.selector], [42, 0.5, 1], 'plastico'),
    caja(
      'ventana',
      'selector',
      [todas ? 0 : xDeLinea(linea), columna === null ? 0.2 : 0.5, Z.selector],
      [todas ? 28.2 : 3.3, columna === null ? 0.1 : 0.5, 1],
      'cobre',
      { luz },
    ),
    columna === null
      ? caja('orden', 'selector', [-13, 0.1, Z.fila], [11, 0.05, 1], 'papel')
      : enCuesta(
          tarjeta(
            'orden',
            'selector',
            [todas ? -5 : Math.max(-13, xDeLinea(linea)), 0, Z.columna],
            {
              renglones: [todas ? 'de la 0 a la 1016' : `columna ${String(columna)}`],
              cuerpo: CUERPO,
              fondo: 2.7,
              grosor: 0.3,
            },
            { luz },
          ),
          30,
        ),
  ];
}

/** Lo que vale un byte, escrito como letra o en hexadecimal. */
function valorDe(texto: string): number | null {
  if (texto === '') return null;
  if (texto === '␣') return 0x20;
  return texto.length === 2 ? Number.parseInt(texto, 16) : (texto.codePointAt(0) ?? null);
}
const LA_DEL_8 = 4;
/** El mismo byte sin lo que vale 8, que es lo que se pierde si esa pata no toca. */
function sinElOcho(texto: string): string {
  const valor = valorDe(texto);
  if (valor === null) return texto;
  const queda = valor & ~8;
  return texto.length === 2 ? queda.toString(16).padStart(2, '0') : String.fromCodePoint(queda);
}
const loQueLlega = ({ rota = false, linea }: Estado, palabra: number, byte: number): string => {
  const texto = linea[palabra]?.[byte] ?? '';
  return rota && byte === EL_QUINTO ? sinElOcho(texto) : texto;
};

/** El quinto chip con sus ocho patas, y debajo de cada una, lo que ha ido poniendo. */
function patas(estado: Estado): readonly Solido[] {
  const { viajes, rota = false } = estado;
  const orden = enQueOrden(estado.columna ?? 0);
  const luz = enciende(estado, 'patas');
  return [
    caja('quinto', 'patas', [(xDelBit(0) + xDelBit(7)) / 2, 0, Z.chips], [15, 1, DEL_CHIP], 'resina', {
      luz: luz * 0.4,
      impresos: [letra('quinto chip', 2.12, [0, -0.13], { tinta: 'claro' })],
    }),
    ...Array.from({ length: BITS }, (_, bit) => {
      const suelta = rota && bit === LA_DEL_8;
      return caja(
        `pata/${String(bit)}`,
        'patas',
        [xDelBit(bit), suelta ? 0.7 : 0.1, Z.patas],
        [0.7, 0.3, suelta ? 0.5 : 1],
        suelta ? 'carton' : 'cobre',
        { luz: suelta ? 0 : luz },
      );
    }),
    ...Array.from({ length: PALABRAS }, (_, viaje) => {
      const ha = viaje < viajes;
      const valor = valorDe(loQueLlega(estado, orden[viaje] ?? 0, EL_QUINTO));
      const cifras = ha && valor !== null ? valor.toString(2).padStart(BITS, '0') : '';
      return Array.from({ length: BITS }, (_vacio, bit) => {
        const cifra = cifras[bit] ?? '';
        const ultimo = viaje === viajes - 1;
        return caja(
          `bit/${String(viaje)}/${String(bit)}`,
          'patas',
          [xDelBit(bit), 0, zDelViaje(viaje)],
          [1.7, ha ? 0.45 : 0.12, HONDO - 0.12],
          ha ? 'papel' : 'carton',
          {
            luz: ultimo ? Math.max(luz, enciende(estado, 'flancos')) * (cifra === '1' ? 1 : 0.35) : 0,
            tono: ha && cifra === '0' ? -0.1 : 0,
            impresos: cifra === '' ? [] : [letra(cifra, cuerpoDe(viaje))],
          },
        );
      });
    }).flat(),
  ];
}

const ALTA = -4.3;
const BAJA = -5.8;

/** La señal del reloj, de arriba abajo: un viaje por cada subida y otro por cada bajada. Y la hora. */
function flancos(estado: Estado): readonly Solido[] {
  const { viajes, nanos } = estado;
  const luz = enciende(estado, 'flancos');
  const luzDe = (viaje: number): number =>
    viaje >= viajes ? 0 : viaje === viajes - 1 ? Math.max(0.6, luz) : 0.35;
  return [
    ...Array.from({ length: PALABRAS }, (_, viaje) => [
      caja(
        `flanco/${String(viaje)}`,
        'flancos',
        [(ALTA + BAJA) / 2, 0, zDelViaje(viaje) - HONDO / 2],
        [ALTA - BAJA + 0.4, 0.4, 0.4],
        'cobre',
        { luz: luzDe(viaje) },
      ),
      caja(
        `nivel/${String(viaje)}`,
        'flancos',
        [viaje % 2 === 0 ? ALTA : BAJA, 0, zDelViaje(viaje)],
        [0.4, 0.4, HONDO - 0.4],
        'cobre',
        { luz: luzDe(viaje) },
      ),
    ]).flat(),
    enCuesta(
      tarjeta(
        'hora',
        'flancos',
        [14.4, 0, Z.columna],
        {
          renglones: [`${decimales.format(nanos)}\u202fns`],
          cuerpo: CUERPO,
          ancho: 13,
          fondo: 2.7,
          grosor: 0.3,
        },
        { luz },
      ),
      30,
    ),
  ];
}

/** Los ocho chips, y la palabra que se forma en cada viaje con un byte de cada uno. */
function linea(estado: Estado): readonly Solido[] {
  const { viajes, interesan, columna } = estado;
  const orden = enQueOrden(columna ?? 0);
  const primera = columna === null ? 0 : columna - (columna % PALABRAS);
  return [
    ...Array.from({ length: BITS }, (_, byte) =>
      caja(`chip/${String(byte + 1)}`, 'linea', [xDelByte(byte), 0, Z.chips], [2.4, 1, DEL_CHIP], 'resina', {
        luz: byte === EL_QUINTO ? 0.6 : 0,
        impresos: [letra(String(byte + 1), 2.22, [0, 0], { tinta: byte === EL_QUINTO ? 'tinta' : 'claro' })],
      }),
    ),
    ...orden.flatMap((palabra, viaje) => {
      const ha = viaje < viajes;
      const interesa = interesan.includes(palabra);
      const luz = !ha || !interesa ? 0 : enciende(estado, 'linea') > 0 ? 1 : 0.35;
      return [
        caja(
          `columna/${String(viaje)}`,
          'linea',
          [-2.5, 0, zDelViaje(viaje)],
          [2.68, ha ? 0.45 : 0.12, HONDO - 0.12],
          ha ? 'papel' : 'carton',
          { luz, impresos: ha && primera < 100 ? [letra(String(primera + palabra), cuerpoDe(viaje))] : [] },
        ),
        ...Array.from({ length: BITS }, (_, byte) => {
          const dice = ha ? loQueLlega(estado, palabra, byte) : '';
          return caja(
            `byte/${String(viaje)}/${String(byte)}`,
            'linea',
            [xDelByte(byte), 0, zDelViaje(viaje)],
            [2.68, ha ? 0.45 : 0.12, HONDO - 0.12],
            ha ? 'papel' : 'carton',
            {
              luz: dice === '' ? 0 : luz,
              tono: ha && !interesa ? -0.12 : 0,
              impresos: dice === '' ? [] : [letra(dice, cuerpoDe(viaje))],
            },
          );
        }),
      ];
    }),
  ];
}

const CACHES = [
  { nombre: 'L3', x: -17, ancho: 8 },
  { nombre: 'L2', x: -9.3, ancho: 6.4 },
  { nombre: 'L1', x: -3, ancho: 5 },
] as const;

/** Las tres cachés, de la mayor a la que está más cerca del núcleo. La copia de la línea son las ocho fichas de delante. */
function caches(estado: Estado): readonly Solido[] {
  const { caches: como } = estado;
  const luz = enciende(estado, 'caches');
  const hay = como !== 'no-hay';
  const llenas = como === 'llenas';
  return CACHES.flatMap(({ nombre, x, ancho }) => [
    caja(
      `cache/${nombre}`,
      'caches',
      [x, 0, Z.caches],
      [ancho, hay ? 0.9 : 0.25, 4],
      hay ? 'laca' : 'carton',
      { luz: luz * 0.35, impresos: hay ? [letra(nombre, CUERPO, [0, -0.7], { tinta: 'claro' })] : [] },
    ),
    {
      ...caja(
        `cache/${nombre}/copia`,
        'caches',
        [x - ancho / 2 + 0.7, llenas ? 0.9 : 0.01, Z.caches + 1.1],
        [(ancho - 1.4) / PALABRAS, llenas ? 0.4 : 0.03, 1.1],
        'papel',
        { luz: llenas ? Math.max(0.5, luz) : 0 },
      ),
      copias: { cuantas: [PALABRAS, 1, 1], paso: [(ancho - 1.4) / (PALABRAS - 1), 0, 0] },
    },
  ]);
}

const FRASE = ['H', 'o', 'l', 'a', ',', '␣', 'm', 'u', 'n', 'd', 'o', '00'] as const;
const LETRAS = FRASE.length - 1;

/** Lo que `puts` ha leído, byte a byte, y cuántas letras lleva contadas. El 0 no es una letra: es donde para. */
function puts(estado: Estado): readonly Solido[] {
  const { leidos, rota = false } = estado;
  const luz = enciende(estado, 'puts');
  const cuenta = Math.min(leidos, LETRAS);
  return [
    ...FRASE.map((texto, i) => {
      const leido = i < leidos;
      const dice = rota && (i === 0 || i === 8) ? sinElOcho(texto) : texto;
      return caja(
        `letra/${String(i)}`,
        'puts',
        [-20 + i * 2.02 + (i === LETRAS ? 0.15 : 0), 0, Z.frase],
        [i === LETRAS ? 2.2 : 1.9, leido ? 0.5 : 0.12, 2.4],
        leido ? 'papel' : 'carton',
        {
          luz: leido ? (i === leidos - 1 ? luz : luz * 0.35) : 0,
          impresos: leido ? [letra(dice, CUERPO)] : [],
        },
      );
    }),
    enCuesta(
      tarjeta(
        'cuenta',
        'puts',
        [-8.7, 0, Z.cuenta],
        {
          renglones: [
            leidos > LETRAS
              ? `puts: ${String(cuenta)} letras`
              : leidos === 0
                ? 'puts espera'
                : `puts lleva ${String(cuenta)}`,
          ],
          cuerpo: CUERPO,
          ancho: 20,
          fondo: 2.9,
          grosor: 0.3,
        },
        { luz },
      ),
      30,
    ),
  ];
}

function pantalla(estado: Estado): Solido {
  const { escrita = false, rota = false } = estado;
  return enCuesta(
    caja('pantalla', 'pantalla', [13, 0, Z.pantalla], [16.4, 0.6, 8], 'plastico', {
      luz: enciende(estado, 'pantalla') * 0.35,
      impresos: [
        letra('$ ./a.out', 1.95, [-1.6, -2], { tinta: 'claro' }),
        ...(escrita
          ? [letra(rota ? '@ola, mufdo' : 'Hola, mundo', 1.95, [-0.5, 0.7], { tinta: 'claro' })]
          : []),
      ],
    }),
    30,
  );
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...fila(estado),
  ...selector(estado),
  ...patas(estado),
  ...flancos(estado),
  ...linea(estado),
  ...caches(estado),
  ...puts(estado),
  pantalla(estado),
];

/** Las de la frase, y todas las de una línea. */
const LAS_DOS: readonly number[] = [0, 1];
const PIDE: Estado = {
  ocurre: ['fila'],
  linea: LA_DE_LA_FRASE,
  columna: null,
  viajes: 0,
  interesan: LAS_DOS,
  nanos: 13.75,
  caches: 'vacias',
  leidos: 0,
};
const LLEGADA: Estado = { ...PIDE, ocurre: ['linea'], columna: 0, viajes: 8, nanos: 32.5 };
const GUARDADA: Estado = { ...LLEGADA, ocurre: ['caches'], caches: 'llenas' };
export const REPOSO: Estado = { ...GUARDADA, ocurre: ['linea', 'pantalla'], leidos: 12, escrita: true };
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -8, altura: 47 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 3e-3, pose: POSE, solidos: solidos(estado) });

const PASOS = {
  'ocho-viajes': [
    PIDE,
    { ...PIDE, ocurre: ['selector'], columna: 0 },
    { ...PIDE, ocurre: ['patas'], columna: 0, viajes: 1, nanos: 27.5 },
    { ...PIDE, ocurre: ['flancos'], columna: 0, viajes: 2, nanos: 28.125 },
    LLEGADA,
    GUARDADA,
  ],
  'la-que-hace-falta': [
    { ...LLEGADA, viajes: 7, interesan: [6], nanos: 31.25 },
    { ...LLEGADA, ocurre: ['selector', 'linea'], columna: 6, viajes: 1, interesan: [6], nanos: 27.5 },
    { ...LLEGADA, columna: 6, interesan: [6] },
  ],
  'otra-linea': [
    { ...REPOSO, ocurre: ['fila', 'selector'], linea: LA_DE_DETRAS, columna: 8, viajes: 0, nanos: 0 },
    { ...REPOSO, ocurre: ['linea'], linea: LA_DE_DETRAS, columna: 8, interesan: [], nanos: 18.75 },
    {
      ...REPOSO,
      ocurre: ['fila', 'selector'],
      linea: NADA,
      columna: 1016,
      interesan: [],
      nanos: 640,
      todas: true,
    },
  ],
  'partida-en-dos': [
    {
      ...GUARDADA,
      ocurre: ['linea', 'puts'],
      linea: EL_PRINCIPIO,
      columna: 7,
      viajes: 1,
      interesan: [7],
      nanos: 27.5,
      leidos: 8,
    },
    {
      ...GUARDADA,
      ocurre: ['selector', 'fila'],
      linea: EL_FINAL,
      columna: 8,
      viajes: 0,
      interesan: [0],
      nanos: 27.5,
      leidos: 8,
    },
    {
      ...GUARDADA,
      ocurre: ['linea', 'puts'],
      linea: EL_FINAL,
      columna: 8,
      viajes: 1,
      interesan: [0],
      nanos: 41.25,
      leidos: 12,
    },
  ],
  'sin-guardarla': [
    { ...LLEGADA, ocurre: ['caches', 'puts'], caches: 'no-hay', leidos: 1 },
    { ...LLEGADA, ocurre: ['linea', 'puts'], caches: 'no-hay', leidos: 2, nanos: 41.25, viajes: 1 },
    { ...LLEGADA, ocurre: ['puts'], columna: 1, caches: 'no-hay', leidos: 12, nanos: 178.75, viajes: 1 },
  ],
  'una-pata-suelta': [
    { ...PIDE, ocurre: ['patas'], columna: 0, viajes: 1, nanos: 27.5, rota: true },
    { ...LLEGADA, rota: true },
    { ...GUARDADA, ocurre: ['pantalla', 'puts'], leidos: 12, escrita: true, rota: true },
  ],
  'hasta-la-pantalla': [
    { ...GUARDADA, ocurre: ['puts'], leidos: 1 },
    { ...GUARDADA, ocurre: ['puts'], leidos: 12 },
    { ...GUARDADA, ocurre: ['pantalla'], leidos: 12, escrita: true },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
