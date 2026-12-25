/**
 * El marco de `apunta` tumbado sobre la mesa, con un puesto de 8 bytes al lado de otro: el array a la izquierda y la
 * dirección de vuelta a la derecha, que es hacia donde se llena. Cada defensa está donde actúa.
 *
 * - La comprobación de tamaño es la barrera por la que entra el texto, que viene en un rollo.
 * - El canario y la dirección de vuelta tienen detrás otro igual con el que se comparan.
 * - El permiso que falta está en la página de debajo, y lo que no se sabe de una dirección, en un candado.
 * - La lista de destinos queda aparte, porque no protege este marco.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Hasta qué puesto ha tapado el texto. Con 0, el rollo espera fuera; con `null`, no hay texto. */
  readonly texto: 0 | 4 | 6 | 8 | null;
  /** La escritura con índice: todavía apunta, o ya ha caído en el puesto 7. */
  readonly indice: 'apunta' | 'escrito' | null;
  /** La comprobación de tamaño, que baja si el texto no cabe. */
  readonly barrera: 'alzada' | 'echada';
  readonly quien?: 'tamano' | 'casillas' | 'canario' | 'vuelta' | 'compara' | 'al-azar' | 'pila-sombra';
}

/** En el papel, antes de que pase nada. */
export const REPOSO: Estado = { texto: 0, indice: null, barrera: 'alzada' };
const SIN_TEXTO: Estado = { ...REPOSO, texto: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-copia-larga': [
    { ...REPOSO, barrera: 'echada', quien: 'tamano' },
    { ...REPOSO, texto: 4, quien: 'casillas' },
    { ...REPOSO, texto: 6, quien: 'canario' },
    { ...REPOSO, texto: 8, quien: 'vuelta' },
    { ...REPOSO, texto: 8, quien: 'compara' },
  ],
  'un-indice': [
    { ...SIN_TEXTO, indice: 'apunta', quien: 'casillas' },
    { ...SIN_TEXTO, indice: 'escrito', quien: 'vuelta' },
    { ...SIN_TEXTO, indice: 'escrito', quien: 'compara' },
    { ...SIN_TEXTO, indice: 'escrito', quien: 'al-azar' },
    { ...SIN_TEXTO, indice: 'escrito', quien: 'pila-sombra' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const PUESTO = { paso: 3, ancho: 2.84, fondo: 2.3 } as const;
/** El centro de un puesto. El 8 ya es de `main`. */
const x = (puesto: number): number => -10.4 + puesto * PUESTO.paso;
const ORILLA = { izquierda: x(0) - PUESTO.paso / 2, derecha: x(8) + PUESTO.paso / 2 } as const;

const PAGINA = 0.4;
const BANDEJA = 0.3;
/** A lo que se apoyan los puestos, y hasta dónde llegan los que tienen algo que guardar. */
const SUELO = PAGINA + BANDEJA;
const ALTO = 0.9;
/** De atrás adelante. */
const Z = { copias: -4.2, compara: -2.15, puestos: 0, rotulos: 2.45, pagina: 4.95 } as const;

const SUBE = {
  copias: { aparte: [0, 2.6, 0], turno: 0 },
  compara: { aparte: [0, 2, 0], turno: 0.3 },
  puestos: { aparte: [0, 1.4, 0], turno: 0.6 },
  pagina: { aparte: [0, 0.6, 0], turno: 1 },
} as const;

const enInterfaz = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz' });

/** Un rótulo inclinado hacia quien lee, con el canto de abajo apoyado. */
function rotulo(
  id: string,
  pieza: string,
  [enX, y, z]: V3,
  ancho: number,
  impresos: readonly Impreso[],
  mas: Mas = {},
): Solido {
  const [fondo, grados] = [2.15, 36];
  const media = Math.sin((grados * Math.PI) / 180) * (fondo / 2);
  return caja(id, pieza, [enX, y + media, z], [ancho, 0.12, fondo], 'papel', {
    giro: [grados, 0, 0],
    impresos,
    ...mas,
  });
}
const enDosRenglones = ([uno, otro]: readonly [string, string], cuerpo = 0.95): readonly Impreso[] => [
  enInterfaz(uno, cuerpo, [0, -0.5]),
  enInterfaz(otro, cuerpo, [0, 0.52]),
];

/* ---- El marco ---- */

interface Puesto {
  readonly pieza: string;
  readonly material: Material;
  readonly alto: number;
  readonly impresos?: readonly Impreso[];
}
const CASILLA: Puesto = {
  pieza: 'marco/casillas',
  material: 'papel',
  alto: 0.5,
  impresos: [letra('0', 1.3)],
};
const PUESTOS: readonly Puesto[] = [
  CASILLA,
  CASILLA,
  CASILLA,
  CASILLA,
  { pieza: 'marco/hueco-bajo', material: 'carton', alto: 0.06 },
  { pieza: 'marco/canario', material: 'electrodo', alto: ALTO },
  { pieza: 'marco/hueco-alto', material: 'carton', alto: 0.06 },
  { pieza: 'marco/vuelta', material: 'cobre', alto: ALTO },
  { pieza: 'marco-de-main', material: 'papel', alto: 0.5, impresos: [letra('…', 1.3)] },
];
const CANARIO = 5;
const VUELTA = 7;

/** Los rótulos que van delante: el número del puesto y qué es. El centro está corrido para que quepan los largos. */
const ROTULOS = [
  { pieza: 'marco/hueco-bajo', puesto: 4, nombre: 'hueco', corre: -0.25, ancho: 2.6 },
  { pieza: 'marco/canario', puesto: CANARIO, nombre: 'canario', corre: -0.1, ancho: 3.5 },
  { pieza: 'marco/hueco-alto', puesto: 6, nombre: 'hueco', corre: -0.05, ancho: 2.35 },
  { pieza: 'marco/vuelta', puesto: VUELTA, nombre: 'vuelta', corre: 0.15, ancho: 3 },
  { pieza: 'marco-de-main', puesto: 8, nombre: 'main', corre: 0.08, ancho: 2.5 },
] as const;

function marco({ texto, indice, quien }: Estado): readonly Solido[] {
  const tapados = texto ?? 0;
  const mira = (puesto: number): number => {
    if (quien === 'casillas') return puesto < 4 ? 1 : 0;
    if (quien === 'canario') return puesto === 4 || puesto === CANARIO ? 1 : 0;
    return quien === 'vuelta' && (puesto === VUELTA || (texto !== null && puesto === 6)) ? 1 : 0;
  };
  return [
    caja('marco', 'marco', [(x(0) + x(7)) / 2, PAGINA, 0], [8 * PUESTO.paso, BANDEJA, 2.7], 'carton'),
    caja(
      'marco-de-main',
      'marco-de-main',
      [x(8) + 0.06, PAGINA, 0],
      [PUESTO.paso - 0.1, BANDEJA, 2.7],
      'oxido',
    ),
    ...PUESTOS.map(({ pieza, material, alto, impresos = [] }, i): Solido => {
      const tapado = i < tapados;
      const elUno = i === VUELTA && indice === 'escrito';
      // Lo que se pisa se queda del alto del texto.
      const suAlto = tapado || elUno ? Math.min(alto, 0.5) : alto;
      return caja(
        `puesto-${String(i)}`,
        pieza,
        [x(i), SUELO, Z.puestos],
        [PUESTO.ancho, suAlto, PUESTO.fondo],
        elUno ? 'papel' : material,
        {
          luz: tapado ? 0 : mira(i),
          impresos: elUno ? [letra('1', 1.3)] : tapado ? [] : impresos,
          ...SUBE.puestos,
        },
      );
    }),
    ...PUESTOS.slice(0, tapados).map(({ pieza }, i) =>
      caja(`texto-${String(i)}`, pieza, [x(i), SUELO + 0.5, Z.puestos], [PUESTO.paso, 0.09, 2], 'papel', {
        impresos: [letra('AAAA', 0.95, [0, -0.45]), letra('AAAA', 0.95, [0, 0.5])],
        luz: mira(i),
        ...SUBE.puestos,
      }),
    ),
    ...(tapados > CANARIO
      ? []
      : pajaro('canario', 'marco/canario', [x(CANARIO) - 0.62, SUELO + ALTO, 0], SUBE.puestos)),
    rotulo(
      'rotulo-casillas',
      'marco/casillas',
      [x(1.5) - 0.05, PAGINA, Z.rotulos],
      4 * PUESTO.paso - 0.1,
      [
        ...[0, 1, 2, 3].map((i) => enInterfaz(String(i), 0.95, [(i - 1.5) * PUESTO.paso, -0.5])),
        letra('casillas', 0.9, [0, 0.5]),
      ],
      { ...SUBE.puestos },
    ),
    ...ROTULOS.map(({ pieza, puesto, nombre, corre, ancho }) =>
      rotulo(
        `rotulo-${String(puesto)}`,
        pieza,
        [x(puesto) + corre, PAGINA, Z.rotulos],
        ancho,
        enDosRenglones([String(puesto), nombre]),
        SUBE.puestos,
      ),
    ),
    ...(tapados > VUELTA || indice === 'escrito'
      ? []
      : [aMain('vuelta/a-main', 'marco/vuelta', [x(VUELTA), SUELO + ALTO, 0], 0, SUBE.puestos)]),
    // Un índice no pasa por los puestos de en medio.
    ...(indice === 'apunta'
      ? [
          caja('indice', 'marco/casillas', [x(0), SUELO + 0.5, 0], [1.7, 0.5, 1.7], 'papel', {
            impresos: [letra('7', 1.3)],
            luz: 1,
            ...SUBE.puestos,
          }),
          ...flecha(
            'salto',
            'marco/casillas',
            [x(0), SUELO + 1, -0.7],
            [x(VUELTA), SUELO + ALTO + 0.4, -0.6],
            { radio: 0.16, arco: 3.4 },
            SUBE.puestos,
          ),
        ]
      : []),
  ];
}

/** El que da nombre a la defensa. */
function pajaro(id: string, pieza: string, [enX, y, z]: V3, mas: Mas): readonly Solido[] {
  const parte = (cual: string, en: V3, mide: V3, material: Material, giro?: V3): Solido => ({
    id: `${id}/${cual}`,
    pieza,
    forma: cual === 'cola' || cual === 'pico' ? 'caja' : 'esfera',
    en: [enX + en[0], y + en[1], z + en[2]],
    mide,
    material,
    ...(giro !== undefined && { giro }),
    ...mas,
  });
  return [
    parte('cuerpo', [0, 0.08, 0], [1.05, 0.85, 0.8], 'oro'),
    parte('cabeza', [-0.42, 0.72, 0.05], [0.62, 0.6, 0.6], 'oro'),
    parte('ojo', [-0.53, 1.02, 0.3], [0.11, 0.11, 0.11], 'resina'),
    parte('pico', [-0.8, 0.95, 0.08], [0.3, 0.12, 0.14], 'cobre'),
    parte('cola', [0.62, 0.4, 0], [0.75, 0.12, 0.3], 'oro', [0, 0, 28]),
  ];
}

/** Adónde vuelve `apunta`, en un papel pegado encima. */
const aMain = (id: string, pieza: string, en: V3, luz: number, mas: Mas): Solido =>
  caja(id, pieza, en, [2.7, 0.06, 1.6], 'papel', { impresos: [enInterfaz('a main', 1.04)], luz, ...mas });

/* ---- Lo que se compara ---- */

/**
 * El signo que hay entre un puesto y su copia. Lleva luz cuando se está mirando. La raya que tacha el igual va aparte: la
 * del «≠» de la letra, vista desde aquí, queda de pie y se lee otra cosa.
 */
function signo(id: string, pieza: string, puesto: number, iguales: boolean, luz: number): readonly Solido[] {
  const [enX, y] = [x(puesto), SUELO + ALTO - 0.4];
  return [
    caja(id, pieza, [enX, y, Z.compara], [PUESTO.ancho, 0.3, 1.9], 'aluminio', {
      impresos: [letra('=', 1.5, [0.62, 0.05])],
      luz,
      ...SUBE.compara,
    }),
    ...(iguales
      ? []
      : [
          caja(`${id}/raya`, pieza, [enX + 0.62, y + 0.3, Z.compara + 0.05], [0.12, 0.05, 1.45], 'plastico', {
            giro: [0, -36, 0],
            tono: -0.6,
            ...SUBE.compara,
          }),
        ]),
  ];
}

function copias({ texto, indice, quien }: Estado): readonly Solido[] {
  const canarioIgual = (texto ?? 0) <= CANARIO;
  const vueltaIgual = (texto ?? 0) <= VUELTA && indice !== 'escrito';
  const mira = quien === 'pila-sombra' ? 1 : 0;
  const hoja = (SUELO + ALTO - 0.5) / 3;
  return [
    ...signo('compara-canario', 'marco/canario', CANARIO, canarioIgual, quien === 'compara' ? 1 : 0),
    caja(
      'original/pie',
      'marco/canario',
      [x(CANARIO), 0, Z.copias],
      [PUESTO.ancho, SUELO, 2],
      'plastico',
      SUBE.copias,
    ),
    caja(
      'original',
      'marco/canario',
      [x(CANARIO), SUELO, Z.copias],
      [PUESTO.ancho, ALTO, 2],
      'electrodo',
      SUBE.copias,
    ),
    ...pajaro('original', 'marco/canario', [x(CANARIO) - 0.62, SUELO + ALTO, Z.copias], SUBE.copias),
    ...signo('compara-vuelta', 'pila-sombra', VUELTA, vueltaIgual, mira),
    caja(
      'pila-sombra',
      'pila-sombra',
      [x(VUELTA) + 1.75, 0, Z.copias],
      [6.6, 0.5, 2.4],
      'plastico',
      SUBE.copias,
    ),
    // Una vuelta por cada función que está a medias. La de `apunta` es la de encima.
    ...[0, 1, 2].map((i) =>
      caja(
        `pila-sombra/${String(i)}`,
        'pila-sombra',
        [x(VUELTA), 0.5 + hoja * i, Z.copias],
        [PUESTO.ancho, hoja - 0.05, 2],
        'cobre',
        { tono: i === 2 ? 0 : -0.3, luz: i === 2 ? mira : 0, ...SUBE.copias },
      ),
    ),
    aMain('pila-sombra/a-main', 'pila-sombra', [x(VUELTA), SUELO + ALTO - 0.05, Z.copias], mira, SUBE.copias),
    rotulo(
      'rotulo-sombra',
      'pila-sombra',
      [x(8) + 0.5, 0.5, Z.copias + 0.1],
      3,
      enDosRenglones(['pila', 'sombra']),
      {
        luz: mira,
        ...SUBE.copias,
      },
    ),
  ];
}

/* ---- La barrera ---- */

const BARRERA_X = ORILLA.izquierda - 0.4;
const RADIOS = { 0: 1.2, 4: 1, 6: 0.8, 8: 0.6 } as const;

function barrera({ texto, barrera: como, quien }: Estado): readonly Solido[] {
  const luz = quien === 'tamano' ? 1 : 0;
  const pie = 1.55;
  const tapados = texto ?? 0;
  const radio = RADIOS[tapados];
  return [
    caja('barrera/poste', 'tamano', [BARRERA_X, 0, pie], [0.6, 1.5, 0.6], 'laca', SUBE.puestos),
    caja('barrera/apoyo', 'tamano', [BARRERA_X, 0, -pie], [0.5, 1.15, 0.4], 'laca', SUBE.puestos),
    {
      id: 'barrera/brazo',
      pieza: 'tamano',
      forma: 'cilindro',
      en: [BARRERA_X, 1.3, pie],
      mide: [0.3, 3.4, 0.3],
      // Alzada, se vence hacia quien mira: derecha del todo, taparía el puntero que hay detrás.
      giro: [como === 'echada' ? -90 : 20, 0, 0],
      material: 'papel',
      luz,
      ...SUBE.puestos,
    },
    rotulo(
      'rotulo-tamano',
      'tamano',
      [BARRERA_X - 1.4, 0, Z.rotulos + 0.7],
      3.7,
      enDosRenglones(['caben', '32 bytes'], 0.9),
      {
        luz,
        ...SUBE.puestos,
      },
    ),
    // El rollo avanza y va dejando el texto detrás.
    ...(texto === null
      ? []
      : [
          {
            id: 'rollo',
            forma: 'cilindro',
            en: [
              tapados === 0 ? BARRERA_X - 0.5 - radio : x(tapados) - PUESTO.paso / 2 + radio,
              (tapados === 0 ? 0 : SUELO + 0.5) + radio,
              -1,
            ],
            mide: [2 * radio, 2, 2 * radio],
            giro: [90, 0, 0],
            material: 'papel',
            impresos: tapados === 0 ? [letra('AAA', 0.8)] : [],
            ...SUBE.puestos,
          } satisfies Solido,
        ]),
  ];
}

/* ---- La página y el candado ---- */

const PERMISOS = [
  { cual: 'leer', deja: true },
  { cual: 'escribir', deja: true },
  { cual: 'ejecutar', deja: false },
] as const;
/** Lo que se sabe de una dirección de la biblioteca antes de mirar ninguna. */
const TAMBORES = ['7', '?', '?', '?', '?', '?', '?'] as const;

const CANDADO = { paso: 1.25, alto: 0.62, fondo: 2 } as const;
const ANCHO_DEL_CANDADO = TAMBORES.length * CANDADO.paso + 0.4;
const CANDADO_X = ORILLA.derecha - ANCHO_DEL_CANDADO / 2;

/** El arco, tumbado a su izquierda, y la cadena, que pasa entre dos rótulos y llega a la dirección de vuelta. */
function arcoYCadena(luz: number): readonly Solido[] {
  const [cerca, lejos] = [CANDADO_X - ANCHO_DEL_CANDADO / 2 + 0.2, CANDADO_X - ANCHO_DEL_CANDADO / 2 - 1.5];
  const [atras, delante] = [Z.pagina - 0.6, Z.pagina + 0.6];
  const y = PAGINA + 0.3;
  const de = { pieza: 'al-azar', material: 'estaño', luz, ...SUBE.pagina } as const;
  const tramo = (cual: string, en: V3, hasta: V3, radio = 0.19, arco = 0): Solido => ({
    ...de,
    id: `candado/${cual}`,
    forma: 'hilo',
    en,
    hasta,
    radio,
    arco,
  });
  const codo = (cual: string, z: number): Solido => ({
    ...de,
    id: `candado/codo-${cual}`,
    forma: 'esfera',
    en: [lejos, y - 0.19, z],
    mide: [0.38, 0.38, 0.38],
  });
  return [
    tramo('pata-de-atras', [cerca, y, atras], [lejos, y, atras]),
    codo('de-atras', atras),
    tramo('arco', [lejos, y, atras], [lejos, y, delante]),
    codo('de-delante', delante),
    tramo('pata-de-delante', [lejos, y, delante], [cerca, y, delante]),
    tramo(
      'cadena',
      [x(VUELTA) - 1.6, PAGINA + 0.5, Z.pagina - 0.9],
      [x(VUELTA) - 1.25, SUELO + 0.45, 1.15],
      0.12,
      0.35,
    ),
  ];
}

function pagina({ quien }: Estado): readonly Solido[] {
  const frente = Z.pagina + 1.15;
  const luz = quien === 'al-azar' ? 1 : 0;
  let desde = ORILLA.izquierda + 0.1;
  const teclas = PERMISOS.map(({ cual, deja }): Solido => {
    const que = {
      renglones: [cual],
      cuerpo: 0.9,
      fondo: 1.7,
      grosor: 0.34,
      material: deja ? 'cobre' : 'carton',
    } as const;
    const [ancho] = medidaDe(que);
    const suya = tarjeta(
      `permiso-${cual}`,
      'pila-sin-ejecutar',
      // El que falta está hundido, como una tecla que no se puede pulsar.
      [desde + ancho / 2, PAGINA - (deja ? 0 : 0.26), Z.pagina],
      que,
      SUBE.pagina,
    );
    desde += ancho + 0.2;
    return suya;
  });
  const { paso, alto, fondo } = CANDADO;
  return [
    caja(
      'pagina',
      'pila-sin-ejecutar',
      [(ORILLA.izquierda + ORILLA.derecha) / 2, 0, (frente - 1.7) / 2],
      [ORILLA.derecha - ORILLA.izquierda + 0.5, PAGINA, frente + 1.7],
      'aluminio',
    ),
    ...teclas,
    caja(
      'candado',
      'al-azar',
      [CANDADO_X, PAGINA, Z.pagina],
      [ANCHO_DEL_CANDADO, alto, fondo],
      'resina',
      SUBE.pagina,
    ),
    ...TAMBORES.map((cifra, i) =>
      caja(
        `tambor-${String(i)}`,
        'al-azar',
        [CANDADO_X + (i - (TAMBORES.length - 1) / 2) * paso, PAGINA + alto - 0.2, Z.pagina],
        [paso - 0.18, 0.42, 1.5],
        'papel',
        {
          impresos: [letra(cifra, 1.15)],
          luz: cifra === '?' ? luz : 0,
          ...SUBE.pagina,
        },
      ),
    ),
    ...arcoYCadena(luz),
  ];
}

/* ---- La lista de destinos ---- */

/** Las funciones de `pulsar.c`. Las dos primeras están en la lista y la otra no. */
const FUNCIONES = [
  { nombre: 'doble', admitida: true },
  { nombre: 'cierra', admitida: true },
  { nombre: 'abre_todas', admitida: false },
] as const;

function destinos(): readonly Solido[] {
  const pieza = 'destinos';
  const cuerpo = 0.96;
  const anchos = FUNCIONES.map(({ nombre }) => anchoDeLetra(nombre, cuerpo) + 0.6);
  const hueco = 0.25;
  let desde = ORILLA.izquierda + 0.3;
  const sitios = anchos.map((ancho) => {
    const enX = desde + ancho / 2;
    desde += ancho + hueco;
    return enX;
  });
  const [uno = 0, dos = 0] = sitios;
  const [anchoUno = 0, anchoDos = 0] = anchos;
  const [izquierda, derecha] = [uno - anchoUno / 2 - 0.25, dos + anchoDos / 2 + 0.25];
  const puntero: V3 = [ORILLA.izquierda - 1.95, 0.4, Z.copias];
  return [
    caja(
      'lista',
      pieza,
      [(izquierda + derecha) / 2, 0, Z.copias],
      [derecha - izquierda, 0.7, 3],
      'laca',
      SUBE.copias,
    ),
    ...FUNCIONES.flatMap(({ nombre, admitida }, i): readonly Solido[] => {
      const enX = sitios[i] ?? 0;
      const y = admitida ? 0.7 : 0;
      return [
        caja(
          `destino-${nombre}`,
          pieza,
          [enX, y, Z.copias + 0.75],
          [anchos[i] ?? 0, 0.16, 1.3],
          admitida ? 'papel' : 'carton',
          { impresos: [letra(nombre, cuerpo)], ...SUBE.copias },
        ),
        ...(admitida
          ? [
              {
                id: `destino-${nombre}/toma`,
                pieza,
                forma: 'vaso',
                en: [enX, y, Z.copias - 0.65],
                mide: [1.1, 0.35, 1.1],
                pared: 0.2,
                material: 'cobre',
                ...SUBE.copias,
              } satisfies Solido,
            ]
          : []),
      ];
    }),
    // El puntero: una variable con la dirección de una función, enchufada en la que toca.
    tarjeta(
      'puntero',
      pieza,
      puntero,
      { renglones: ['accion'], cuerpo, fondo: 1.5, grosor: 0.6, material: 'cobre' },
      SUBE.copias,
    ),
    {
      id: 'puntero/clavija',
      pieza,
      forma: 'cilindro',
      en: [uno, 0.75, Z.copias - 0.65],
      mide: [0.6, 1, 0.6],
      material: 'plastico',
      ...SUBE.copias,
    },
    {
      id: 'puntero/cable',
      pieza,
      forma: 'hilo',
      en: [puntero[0], 0.95, Z.copias - 0.45],
      hasta: [uno, 1.7, Z.copias - 0.65],
      radio: 0.13,
      arco: 1,
      material: 'cobre',
      ...SUBE.copias,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...pagina(estado),
  ...marco(estado),
  ...copias(estado),
  ...barrera(estado),
  ...destinos(),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 42 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
