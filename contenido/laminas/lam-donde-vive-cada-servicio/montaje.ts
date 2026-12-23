/**
 * Tres ordenadores iguales y tres maneras de repartir los permisos.
 *
 * Cada isla es un ordenador, con los programas delante y el disco al fondo. El suelo de oro es donde se tienen todos los
 * permisos, y las paredes separan la memoria de cada uno. En el monolítico, los servicios comparten el oro y no hay
 * paredes entre ellos. En el micronúcleo, cada servicio está en su caja, fuera del oro. En el exonúcleo van dentro del
 * propio programa. El mismo servicio lleva el mismo dibujo en las tres, para encontrarlo de un vistazo.
 *
 * La bola que brilla es la petición de leer un archivo. Con cada paso avanza por los hilos y los deja encendidos.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Dentro de cada isla se cuenta desde su centro.
 */
import { cuaternion, girar } from '#dominio/montaje/algebra.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

/** Por dónde va la lectura en cada diseño, en orden. */
const ETAPAS_MONO = ['programa', 'archivos', 'controlador', 'disco', 'leido'] as const;
const ETAPAS_MICRO = [
  'programa',
  'mensaje-1',
  'archivos',
  'mensaje-2',
  'controlador',
  'disco',
  'aviso',
  'mensaje-3',
  'mensaje-4',
  'leido',
] as const;
const ETAPAS_EXO = ['programa', 'archivos', 'comprobar', 'duenos', 'disco', 'leido'] as const;
type EtapaMono = (typeof ETAPAS_MONO)[number];
type EtapaMicro = (typeof ETAPAS_MICRO)[number];
type EtapaExo = (typeof ETAPAS_EXO)[number];

export interface Estado {
  readonly mono: EtapaMono;
  readonly micro: EtapaMicro;
  readonly exo: EtapaExo;
  /** Hasta dónde ha llegado el error de los archivos: dos pasos en cada diseño. */
  readonly averia: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly recorrido: string | null;
  readonly paso: number;
}

/** Los tres programas están a punto de pedir lo mismo. */
export const REPOSO: Estado = {
  mono: 'programa',
  micro: 'programa',
  exo: 'programa',
  averia: 0,
  recorrido: null,
  paso: 0,
};

const de = (recorrido: string, cambio: Partial<Estado>, paso: number): Estado => ({
  ...REPOSO,
  ...cambio,
  recorrido,
  paso,
});
const PASOS = {
  'leer-en-el-monolitico': ETAPAS_MONO.map((mono, paso) => de('leer-en-el-monolitico', { mono }, paso)),
  'leer-en-el-micronucleo': ETAPAS_MICRO.map((micro, paso) => de('leer-en-el-micronucleo', { micro }, paso)),
  'leer-en-el-exonucleo': ETAPAS_EXO.map((exo, paso) => de('leer-en-el-exonucleo', { exo }, paso)),
  'se-estrella-el-de-los-archivos': ([1, 2, 3, 4, 5, 6] as const).map((averia, paso) =>
    de('se-estrella-el-de-los-archivos', { averia }, paso),
  ),
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const ISLA_X = { mono: -19.6, micro: 0, exo: 19.6 } as const;
type Diseno = keyof typeof ISLA_X;
const ISLA = { ancho: 18, fondo: 29.4, alto: 0.5 } as const;
const ORO = 0.3;
/** Lo que está unido por un hilo sube lo mismo al separarse, para que ninguno se suelte. */
const VUELO = 3.4;
const JUNTO: V3 = [0, VUELO, 0];
/** Lo que va encima de una tarjeta sube un poco más y se retira, para no tapar su nombre. */
const ENCIMA: V3 = [0, VUELO + 1.2, -0.9];
const PAREDES: V3 = [0, 1.5, 0];
/** Lo que está escondido no sale al separarse las piezas. */
const EN_SU_SITIO: V3 = [0, 0, 0];

/** Una tarjeta en su sitio: su centro y lo que mide. El alto de su cara es donde se apoya lo demás. */
interface Sitio {
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
  readonly base: number;
  readonly alto: number;
}
const sitio = (
  isla: Diseno,
  x: number,
  z: number,
  ancho: number,
  fondo: number,
  base: number,
  alto = 0.8,
): Sitio => ({
  x: ISLA_X[isla] + x,
  z,
  ancho,
  fondo,
  base,
  alto,
});
const EN_EL_ORO = ISLA.alto + ORO;
const EN_SU_CAJA = ISLA.alto + 0.2;

const MONO = {
  programa: sitio('mono', -4.4, 8.7, 7.4, 6.4, EN_SU_CAJA),
  otro: sitio('mono', 4.5, 8.7, 7.2, 6.4, EN_SU_CAJA),
  archivos: sitio('mono', -3.85, -0.95, 7.3, 4.5, EN_EL_ORO),
  memoria: sitio('mono', 3.85, -0.95, 7.3, 4.5, EN_EL_ORO),
  red: sitio('mono', -3.85, -5.85, 7.3, 4.5, EN_EL_ORO),
  controlador: sitio('mono', 3.85, -5.85, 7.3, 4.5, EN_EL_ORO),
} as const;
const MICRO = {
  programa: sitio('micro', -4.4, 8.7, 7.4, 6.4, EN_SU_CAJA),
  paginador: sitio('micro', 4.5, 8.7, 7.2, 6.4, EN_SU_CAJA),
  archivos: sitio('micro', -4.4, -5.3, 7.4, 5.2, EN_SU_CAJA),
  controlador: sitio('micro', 4.5, -5.3, 7.2, 5.2, EN_SU_CAJA),
  mensajes: sitio('micro', -4.65, 0.3, 6.5, 3.5, EN_EL_ORO, 0.5),
  hilos: sitio('micro', 1.1, 0.3, 4.6, 3.5, EN_EL_ORO, 0.5),
  espacios: sitio('micro', 5.75, 0.3, 4.4, 3.5, EN_EL_ORO, 0.5),
} as const;
const EXO = {
  programa: sitio('exo', -2.9, 7.9, 10.9, 8.5, EN_SU_CAJA, 0.4),
  otro: sitio('exo', 6, 7.9, 4.7, 8.5, EN_SU_CAJA, 0.4),
  archivos: sitio('exo', -5.35, 5.65, 4.7, 3.5, 1.4),
  memoria: sitio('exo', -0.45, 5.65, 4.7, 3.5, 1.4),
  comprobar: sitio('exo', -4.9, -0.85, 6.3, 3.1, EN_EL_ORO, 0.5),
  retirar: sitio('exo', -4.9, -4.2, 6.3, 3.1, EN_EL_ORO, 0.5),
  duenos: sitio('exo', 3.35, -2.5, 9.5, 6.5, EN_EL_ORO, 0.5),
} as const;
const DISCO_Z = -11.8;
const placaDelDisco = (isla: Diseno): Sitio => sitio(isla, 3.6, DISCO_Z, 9.6, 5, ISLA.alto, 0.5);

const cara = ({ base, alto }: Sitio): number => base + alto;
/** Un punto encima de una tarjeta, contando desde su centro. */
const sobre = (donde: Sitio, dx = 0, dz = 0, dy = 0): V3 => [donde.x + dx, cara(donde) + dy, donde.z + dz];

/* ---- Piezas de papel ---- */

type Resto = Partial<
  Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'giro' | 'impresos' | 'copias' | 'canto'>
>;
type Pieza = string | undefined;
const deQuien = (pieza: Pieza) => (pieza === undefined ? {} : { pieza });
const solido =
  (forma: 'caja' | 'cilindro' | 'esfera') =>
  (id: string, pieza: Pieza, en: V3, mide: V3, material: Material, resto: Resto = {}): Solido => ({
    id,
    ...deQuien(pieza),
    forma,
    en,
    mide,
    material,
    ...resto,
  });
const caja = solido('caja');
const cilindro = solido('cilindro');
const GRUESO = 0.25;
/** Las paredes que separan una memoria de las demás. La de delante es baja, para que se lea lo que hay dentro. */
const paredes = (
  id: string,
  pieza: Pieza,
  { x, z, ancho, fondo }: Sitio,
  base: number,
  alto: number,
  { delante = 0.95, material = 'papel' }: { readonly delante?: number; readonly material?: Material } = {},
): readonly Solido[] => {
  const [medio, hondo] = [ancho / 2 + GRUESO, fondo / 2 + GRUESO];
  const resto = { tono: 0.2, aparte: PAREDES, turno: 0.7 } as const;
  return [
    ...([-1, 1] as const).map((lado) =>
      caja(
        `${id}-${lado < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [x + lado * medio, base, z],
        [GRUESO, alto, 2 * hondo + GRUESO],
        material,
        resto,
      ),
    ),
    caja(`${id}-detras`, pieza, [x, base, z - hondo], [2 * medio - GRUESO, alto, GRUESO], material, resto),
    caja(
      `${id}-delante`,
      pieza,
      [x, base, z + hondo],
      [2 * medio - GRUESO, delante, GRUESO],
      material,
      resto,
    ),
  ];
};
const hilo = (
  id: string,
  pieza: Pieza,
  [en, hasta]: readonly [V3, V3],
  arco: number,
  encendido: boolean,
  resto: Partial<Pick<Solido, 'luz' | 'aparte' | 'turno'>> & { readonly radio?: number } = {},
): Solido => ({
  id,
  ...deQuien(pieza),
  forma: 'hilo',
  en,
  hasta,
  radio: encendido ? 0.15 : 0.1,
  arco,
  material: 'cobre',
  luz: encendido ? 0.9 : 0,
  aparte: JUNTO,
  turno: 0.4,
  ...resto,
});

const letra = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, tinta, letra: 'interfaz' });

const tarjeta = (
  id: string,
  pieza: Pieza,
  donde: Sitio,
  texto: string,
  cuerpo: number,
  resto: Resto & { readonly dz?: number } = {},
): Solido => {
  const { dz = donde.fondo / 2 - 0.35 - cuerpo / 2, ...lo } = resto;
  return caja(id, pieza, [donde.x, donde.base, donde.z], [donde.ancho, donde.alto, donde.fondo], 'carton', {
    tono: 0.25,
    aparte: JUNTO,
    turno: 0.5,
    impresos: [letra(texto, cuerpo, [0, dz])],
    ...lo,
  });
};

/* ---- El dibujo de cada servicio ---- */

type Dibujo = 'archivos' | 'memoria' | 'red' | 'controlador' | 'programa' | 'lista';

/** Lo que lleva encima la tarjeta de cada servicio. El mismo en las tres islas. */
function dibujo(cual: Dibujo, id: string, pieza: Pieza, [x, y, z]: V3): readonly Solido[] {
  const suelto = { aparte: ENCIMA, turno: 0.25 } as const;
  switch (cual) {
    case 'archivos':
      // Tres carpetas de pie, cada una con su pestaña.
      return [0, 1, 2].flatMap((i): readonly Solido[] => [
        caja(`${id}-carpeta-${String(i)}`, pieza, [x, y, z - 0.5 + i * 0.5], [3, 1.1, 0.18], 'papel', {
          tono: 0.3 - i * 0.15,
          ...suelto,
        }),
        caja(
          `${id}-pestana-${String(i)}`,
          pieza,
          [x - 0.95 + i * 0.95, y + 1.1, z - 0.5 + i * 0.5],
          [0.9, 0.35, 0.18],
          'cobre',
          suelto,
        ),
      ]);
    case 'memoria':
      return [
        caja(`${id}-chip`, pieza, [x, y + 0.12, z], [3, 0.4, 1.5], 'silicio', suelto),
        caja(`${id}-patas`, pieza, [x - 1.2, y, z - 0.95], [0.22, 0.3, 0.4], 'oro', {
          copias: { cuantas: [7, 1, 2], paso: [0.4, 0, 1.9] },
          ...suelto,
        }),
      ];
    case 'red':
      return [
        ...[-1.4, 0, 1.4].map((dx, i) =>
          cilindro(
            `${id}-poste-${String(i)}`,
            pieza,
            [x + dx, y, z],
            [0.26, i === 1 ? 1.7 : 1.1, 0.26],
            'cobre',
            suelto,
          ),
        ),
        ...[-1.4, 1.4].map((dx, i): Solido =>
          hilo(
            `${id}-cable-${String(i)}`,
            pieza,
            [
              [x + dx, y + 1.1, z],
              [x, y + 1.7, z],
            ],
            -0.35,
            false,
            { radio: 0.07, ...suelto },
          ),
        ),
      ];
    case 'controlador':
      // Un mando con su palanca.
      return [
        cilindro(`${id}-mando`, pieza, [x - 0.5, y, z], [1.8, 0.5, 1.8], 'laca', suelto),
        hilo(
          `${id}-palanca`,
          pieza,
          [
            [x - 0.5, y + 0.4, z],
            [x + 0.5, y + 1.6, z - 0.3],
          ],
          0,
          false,
          { radio: 0.13, ...suelto },
        ),
        solido('esfera')(`${id}-pomo`, pieza, [x + 0.5, y + 1.4, z - 0.3], [0.6, 0.6, 0.6], 'cobre', suelto),
        ...[0, 1].map((i) =>
          cilindro(
            `${id}-boton-${String(i)}`,
            pieza,
            [x + 1.5, y, z - 0.4 + i * 0.9],
            [0.55, 0.3, 0.55],
            i === 0 ? 'oro' : 'cobre',
            suelto,
          ),
        ),
      ];
    case 'programa':
      return [2.9, 2, 2.6].map((largo, i) =>
        caja(
          `${id}-linea-${String(i)}`,
          pieza,
          [x - (2.9 - largo) / 2 + (i === 1 ? 0.5 : 0), y, z - 0.75 + i * 0.7],
          [largo, 0.14, 0.34],
          'laca',
          suelto,
        ),
      );
    case 'lista':
      return [0, 1].map((i) =>
        caja(
          `${id}-hoja-${String(i)}`,
          pieza,
          [x + i * 0.2, y + i * 0.16, z - i * 0.12],
          [2.6, 0.14, 1.7],
          'papel',
          { tono: 0.2 + i * 0.2, ...suelto },
        ),
      );
  }
}

/** Tumba un grupo entero sobre un punto, sin descolocar lo que lleva encima. */
function tumbar(
  solidos: readonly Solido[],
  pivote: V3,
  giro: V3,
  corrido: V3 = [0, 0, 0],
): readonly Solido[] {
  const q = cuaternion(giro);
  const mover = ([x, y, z]: V3): V3 => {
    const [a, b, c] = girar([x - pivote[0], y - pivote[1], z - pivote[2]], q);
    return [pivote[0] + a + corrido[0], pivote[1] + b + corrido[1], pivote[2] + c + corrido[2]];
  };
  return solidos.map((uno) =>
    uno.forma === 'hilo'
      ? { ...uno, en: mover(uno.en), hasta: mover(uno.hasta) }
      : { ...uno, en: mover(uno.en), giro },
  );
}
const pieDe = ({ x, z, ancho, base }: Sitio): V3 => [x - ancho / 2, base, z];

/** Un servicio en su tarjeta: el nombre delante y el dibujo detrás. */
const servicio = (
  id: string,
  pieza: Pieza,
  donde: Sitio,
  cual: Dibujo,
  texto: string,
  cuerpo = 1.25,
  resto: Parameters<typeof tarjeta>[5] = {},
): readonly Solido[] => [
  tarjeta(`tarjeta-${id}`, pieza, donde, texto, cuerpo, resto),
  ...dibujo(cual, id, pieza, sobre(donde, 0, -donde.fondo / 2 + 1.2)),
];

/** Lo que se cierra, con su letrero. Hasta entonces está plegado dentro de la isla. */
const tapa = (
  id: string,
  pieza: Pieza,
  puesta: boolean,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  texto: string,
): Solido =>
  caja(id, pieza, puesta ? en : [en[0], 0.1, en[2]], puesta ? [ancho, 0.4, fondo] : [2, 0.2, 1], 'papel', {
    aparte: puesta ? ENCIMA : EN_SU_SITIO,
    turno: 0.2,
    impresos: puesta ? [letra(texto, 1.7, [0, 0], 'claro')] : [],
  });

/** Lo que se escribe donde no se debe. */
const mancha = (id: string, pieza: Pieza, en: V3, ancho: number): Solido =>
  cilindro(id, pieza, en, [ancho, 0.12, ancho * 0.8], 'laca', { tono: -0.5, aparte: ENCIMA, turno: 0.25 });

/* ---- El disco ---- */

const BLOQUES = { columnas: 8, filas: 2, paso: 1.08 } as const;
/** De quién es cada bloque: de tu programa, del otro o de nadie. */
const REPARTO = 'ttootot-' + 'o-ttoot-';
/** El que hace falta leer. Es de tu programa. */
const PEDIDO = 1;
const COLOR: Readonly<Record<string, Material>> = { t: 'papel', o: 'cobre', '-': 'estaño' };

const enLaCuadricula = (i: number): readonly [number, number] => [
  ((i % BLOQUES.columnas) - (BLOQUES.columnas - 1) / 2) * BLOQUES.paso,
  Math.floor(i / BLOQUES.columnas) * BLOQUES.paso,
];

function disco(isla: Diseno, etapa: 'quieto' | 'leyendo' | 'leido', destino: V3): readonly Solido[] {
  const pieza = `${isla}-aparato`;
  const placa = placaDelDisco(isla);
  const x = ISLA_X[isla] - 4.7;
  return [
    ...[0, 1, 2].map((i) =>
      cilindro(
        `${isla}-plato-${String(i)}`,
        pieza,
        [x, ISLA.alto + 0.2 + i * 0.55, DISCO_Z],
        [5.4, 0.2, 5.4],
        'aluminio',
        {
          tono: i * 0.15,
          aparte: [0, 0.8 + i * 1.3, 0],
          turno: 0.3,
        },
      ),
    ),
    cilindro(`${isla}-eje`, pieza, [x, ISLA.alto, DISCO_Z], [1.3, 1.9, 1.3], 'electrodo', {
      aparte: [0, 4.6, 0],
      turno: 0.2,
    }),
    tarjeta(`${isla}-placa-del-disco`, pieza, placa, 'disco', 1.35, { tono: 0, dz: -1.5 }),
    ...Array.from(REPARTO, (dueno, i): Solido => {
      const [dx, dz] = enLaCuadricula(i);
      const pedido = i === PEDIDO;
      const arriba = pedido && etapa === 'leyendo' ? 1 : 0;
      const sitioDelBloque = sobre(placa, dx, dz + 0.35, arriba);
      const fuera = pedido && etapa === 'leido';
      return caja(
        `${isla}-bloque-${String(i)}`,
        fuera ? undefined : pieza,
        fuera ? destino : sitioDelBloque,
        [0.92, 0.34, 0.92],
        isla === 'exo' ? (COLOR[dueno] ?? 'estaño') : 'papel',
        {
          tono: isla === 'exo' ? 0.2 : (i % 3) * 0.12 - 0.1,
          luz: pedido && etapa !== 'quieto' ? 1 : 0,
          aparte: ENCIMA,
          turno: 0.25,
        },
      );
    }),
  ];
}

/* ---- Lo común a las tres islas ---- */

const TITULO: Readonly<Record<Diseno, readonly [pieza: string, texto: string]>> = {
  mono: ['monolitico', 'Monolítico'],
  micro: ['micronucleo', 'Micronúcleo'],
  exo: ['exonucleo', 'Exonúcleo'],
};

const isla = (cual: Diseno): Solido =>
  caja(`isla-${cual}`, TITULO[cual][0], [ISLA_X[cual], 0, 0], [ISLA.ancho, ISLA.alto, ISLA.fondo], 'carton', {
    tono: -0.1,
    impresos: [letra(TITULO[cual][1], 1.6, [0, 13.5])],
  });

/** El suelo de quien tiene todos los permisos. Lo grande que es se ve de un vistazo. */
const suelo = (cual: Diseno, pieza: string, desde: number, hasta: number, lado = 0): Solido => {
  const fondo = hasta - desde;
  return caja(
    `oro-${cual}`,
    pieza,
    [ISLA_X[cual], ISLA.alto, (desde + hasta) / 2],
    [16.8, ORO, fondo],
    'oro',
    {
      impresos: [letra('núcleo', 1.3, [lado, fondo / 2 - 0.95])],
    },
  );
};

/** La petición, y el permiso que se pone al pisar el oro. */
function peticion(cual: Diseno, [x, y, z]: V3, conPermiso: boolean): readonly Solido[] {
  return [
    cilindro(
      `${cual}-permiso`,
      undefined,
      [x, conPermiso ? y : 0.55, z],
      conPermiso ? [2.2, 0.16, 2.2] : [1, 0.1, 1],
      'oro',
      {
        luz: conPermiso ? 0.4 : 0,
        aparte: JUNTO,
        turno: 0.4,
      },
    ),
    solido('esfera')(`${cual}-peticion`, undefined, [x, y + 0.1, z], [1.4, 1.4, 1.4], 'dato', {
      luz: 1,
      aparte: JUNTO,
      turno: 0.4,
    }),
  ];
}

/** Lo leído queda encima de quien lo pidió. */
const enSuPrograma = (donde: Sitio): V3 => sobre(donde, 2.6, -donde.fondo / 2 + 1.4);
const enLaEsquina = (donde: Sitio): V3 => sobre(donde, donde.ancho / 2 - 1, -donde.fondo / 2 + 1);

/* ---- El monolítico ---- */

function monolitico({ mono, averia }: Estado): readonly Solido[] {
  const va = ETAPAS_MONO.indexOf(mono);
  const parado = averia >= 2;
  const roto = averia >= 1;
  const caido = (id: keyof typeof MONO, grados: number, solidos: readonly Solido[]): readonly Solido[] =>
    parado || (roto && id === 'archivos') ? tumbar(solidos, pieDe(MONO[id]), [0, 0, grados]) : solidos;
  const lugar: Readonly<Record<EtapaMono, V3>> = {
    programa: enLaEsquina(MONO.programa),
    archivos: enLaEsquina(MONO.archivos),
    controlador: enLaEsquina(MONO.controlador),
    disco: sobre(placaDelDisco('mono'), 3.6, -1.5),
    leido: enLaEsquina(MONO.programa),
  };
  const nucleo: Sitio = { ...MONO.archivos, x: ISLA_X.mono, z: -3.4, ancho: 15.4, fondo: 9.7 };
  return [
    isla('mono'),
    suelo('mono', 'mono-nucleo', -8.8, 3.5),
    ...paredes('paredes-del-nucleo-mono', 'mono-nucleo', nucleo, EN_EL_ORO, 1.5, {
      delante: 0.6,
      material: 'carton',
    }),
    ...paredes('paredes-del-programa-mono', 'mono-programa', MONO.programa, ISLA.alto, 1.5),
    ...paredes('paredes-del-otro-mono', undefined, MONO.otro, ISLA.alto, 1.5),
    ...servicio('mono-programa', 'mono-programa', MONO.programa, 'programa', 'Tu programa', 1.15),
    ...servicio('mono-otro', undefined, MONO.otro, 'programa', 'otro', 1.15),
    ...caido(
      'archivos',
      9,
      servicio('mono-archivos', 'mono-archivos', MONO.archivos, 'archivos', 'archivos'),
    ),
    ...caido('memoria', 6, servicio('mono-memoria', 'mono-memoria', MONO.memoria, 'memoria', 'memoria')),
    ...caido('red', 7, servicio('mono-red', 'mono-red', MONO.red, 'red', 'red')),
    ...caido(
      'controlador',
      5,
      servicio('mono-disco', 'mono-disco', MONO.controlador, 'controlador', 'controlador'),
    ),
    // El error escribe en lo de al lado, porque nada lo separa.
    mancha(
      'mancha-mono',
      'mono-archivos',
      roto ? sobre(MONO.memoria, -2.1, 0.2, 0.05) : [MONO.archivos.x, EN_EL_ORO + 0.1, MONO.archivos.z],
      roto ? 3 : 1,
    ),
    tapa('parado', 'mono-nucleo', parado, [ISLA_X.mono, 3.6, -3], [15.6, 3.2], 'parado'),
    ...disco(
      'mono',
      mono === 'disco' ? 'leyendo' : mono === 'leido' ? 'leido' : 'quieto',
      enSuPrograma(MONO.programa),
    ),
    hilo(
      'mono-entra',
      'mono-programa',
      [sobre(MONO.programa, -1.2, -3.1), sobre(MONO.archivos, -2.6, 2.35)],
      1.6,
      va >= 1,
    ),
    hilo(
      'mono-llama',
      'mono-archivos',
      [sobre(MONO.archivos, 1.4, -1.9), sobre(MONO.controlador, -3.2, 1)],
      0.9,
      va >= 2,
    ),
    hilo(
      'mono-ordena',
      'mono-disco',
      [sobre(MONO.controlador, 0, -2), sobre(placaDelDisco('mono'), 0, 2.2)],
      1.2,
      va >= 3,
    ),
    ...peticion('mono', lugar[mono], mono === 'archivos' || mono === 'controlador'),
  ];
}

/* ---- El micronúcleo ---- */

type Micro = 'programa' | 'archivos' | 'controlador';
interface Mensaje {
  readonly id: 'mensaje-1' | 'mensaje-2' | 'aviso' | 'mensaje-3' | 'mensaje-4';
  readonly texto: string;
  /** Quién lo manda. El aviso lo escribe el núcleo cuando interrumpe el disco. */
  readonly de: Micro | 'disco';
  readonly a: Micro;
}
export const MENSAJES: readonly Mensaje[] = [
  { id: 'mensaje-1', texto: '1', de: 'programa', a: 'archivos' },
  { id: 'mensaje-2', texto: '2', de: 'archivos', a: 'controlador' },
  { id: 'aviso', texto: 'aviso', de: 'disco', a: 'controlador' },
  { id: 'mensaje-3', texto: '3', de: 'controlador', a: 'archivos' },
  { id: 'mensaje-4', texto: '4', de: 'archivos', a: 'programa' },
];

/** Dónde se apoya un sobre en la tarjeta de cada uno: a la izquierda los que llegan primero. */
const BUZON: Readonly<Record<Mensaje['id'], number>> = {
  'mensaje-1': -2.6,
  'mensaje-2': -2.55,
  aviso: 2.35,
  'mensaje-3': 2.6,
  'mensaje-4': 2.6,
};

/** El nombre de los que están detrás del núcleo se aparta del borde por el que les llegan los hilos. */
const LEJOS_DEL_BORDE = { dz: 0.95 } as const;
/** El borde de una tarjeta que da al núcleo. Por ahí entran y salen los hilos, sin cruzar su nombre. */
const enElBorde = (donde: Sitio, dx: number): V3 =>
  sobre(donde, dx, (donde.fondo / 2 + 0.1) * (donde.z > 0 ? -1 : 1));
/** Un mensaje que ya ha llegado. */
const PASADO = { radio: 0.07, luz: 0.3 } as const;
const bajo = ([x, y, z]: V3, cuanto: number): V3 => [x, y - cuanto, z];

function sobres({ micro }: Estado): readonly Solido[] {
  const va = ETAPAS_MICRO.indexOf(micro);
  return MENSAJES.flatMap(({ id, texto, de: quien, a }, i): readonly Solido[] => {
    const suyo = ETAPAS_MICRO.indexOf(id);
    const quienLoManda = quien === 'disco' ? placaDelDisco('micro') : MICRO[quien];
    const llega = sobre(MICRO[a], BUZON[id], a === 'archivos' ? -0.4 : 0.3);
    const buzon = sobre(MICRO.mensajes, -2.2 + i * 1.1, 0.25);
    const en: V3 =
      va < suyo
        ? // Los dos del servidor de archivos esperan uno encima de otro.
          [quienLoManda.x, quienLoManda.base + (id === 'mensaje-4' ? 0.45 : 0.1), quienLoManda.z]
        : va === suyo
          ? // Encima de los hilos, que entran y salen por debajo.
            [buzon[0], buzon[1] + 1.1, buzon[2]]
          : llega;
    // El hilo de cada mensaje va del que lo manda al núcleo y del núcleo al que lo recibe.
    const desde: V3 =
      quien === 'disco'
        ? sobre(quienLoManda, 1, 2.2)
        : enElBorde(quienLoManda, BUZON[id] * (quien === 'programa' ? 1 : 0.6));
    const hasta = enElBorde(MICRO[a], BUZON[id] * (a === 'programa' ? 0.6 : 1));
    return [
      caja(`sobre-${id}`, id, en, [texto.length > 1 ? 2.4 : 2.1, 0.3, 1.7], 'papel', {
        tono: 0.45,
        luz: va === suyo ? 1 : 0.1,
        aparte: ENCIMA,
        turno: 0.2,
        impresos: [letra(texto, texto.length > 1 ? 0.85 : 1.3, [0, 0])],
      }),
      ...(
        [
          ['sale', desde, buzon],
          ['llega', buzon, hasta],
        ] as const
      ).map(([tramo, uno, otro]) =>
        // Hasta que se manda está recogido en su pie. Los que ya han pasado se quedan finos.
        va < suyo
          ? hilo(`${id}-${tramo}`, id, [bajo(uno, 0.5), bajo(uno, 0.49)], 0, false)
          : hilo(
              `${id}-${tramo}`,
              id,
              [uno, otro],
              quien === 'disco' && tramo === 'sale' ? 2.1 : 1.2,
              va === suyo,
              va === suyo ? {} : PASADO,
            ),
      ),
      // Un sello por cada mensaje que ha pasado por aquí.
      cilindro(
        `sello-${id}`,
        'micro-nucleo',
        va >= suyo
          ? sobre(MICRO.mensajes, -2.2 + i * 1.1, 0.25)
          : [MICRO.mensajes.x - 2.2 + i * 1.1, EN_EL_ORO, MICRO.mensajes.z + 0.25],
        [0.8, 0.22, 0.8],
        'cobre',
        {
          luz: va === ETAPAS_MICRO.length - 1 ? 0.8 : 0,
          aparte: ENCIMA,
          turno: 0.2,
        },
      ),
    ];
  });
}

function micronucleo(estado: Estado): readonly Solido[] {
  const { micro, averia } = estado;
  const va = ETAPAS_MICRO.indexOf(micro);
  const roto = averia >= 3;
  const cerrado = averia >= 4;
  // Al otro lado del sobre que hay en ese momento.
  const enElBuzon = sobre(MICRO.mensajes, va <= 6 ? 2.3 : -2.3, -0.7);
  const lugar = (): V3 => {
    switch (micro) {
      case 'programa':
      case 'leido':
        return enLaEsquina(MICRO.programa);
      case 'archivos':
        return enLaEsquina(MICRO.archivos);
      case 'controlador':
        return enLaEsquina(MICRO.controlador);
      case 'disco':
        return sobre(placaDelDisco('micro'), 3.6, -1.5);
      case 'mensaje-1':
      case 'mensaje-2':
      case 'mensaje-3':
      case 'mensaje-4':
      case 'aviso':
        return enElBuzon;
    }
  };
  const archivos = servicio(
    'micro-archivos',
    'micro-archivos',
    MICRO.archivos,
    'archivos',
    'archivos',
    1.25,
    LEJOS_DEL_BORDE,
  );
  const nucleo: Sitio = { ...MICRO.mensajes, x: ISLA_X.micro, z: 0.3, ancho: 16, fondo: 3.7 };
  return [
    isla('micro'),
    suelo('micro', 'micro-nucleo', -1.9, 4),
    ...paredes('paredes-del-nucleo-micro', 'micro-nucleo', nucleo, EN_EL_ORO, 0.9, {
      delante: 0.4,
      material: 'carton',
    }),
    ...(['programa', 'paginador', 'archivos', 'controlador'] as const).flatMap((cual) =>
      paredes(
        `paredes-de-${cual}-micro`,
        `micro-${cual === 'controlador' ? 'disco' : cual}`,
        MICRO[cual],
        ISLA.alto,
        1.5,
      ),
    ),
    ...servicio('micro-programa', 'micro-programa', MICRO.programa, 'programa', 'Tu programa', 1.15),
    ...servicio('micro-paginador', 'micro-paginador', MICRO.paginador, 'memoria', 'paginador', 1.2),
    // El que falla se tumba en su caja. El núcleo lo saca del ordenador y pone otro en su sitio.
    ...(cerrado
      ? tumbar(archivos, pieDe(MICRO.archivos), [-16, 0, 10], [0.4, -0.4, -12.6])
      : roto
        ? tumbar(archivos, pieDe(MICRO.archivos), [0, 0, 9])
        : archivos),
    ...servicio(
      'micro-archivos-nuevo',
      undefined,
      { ...MICRO.archivos, base: cerrado ? MICRO.archivos.base : -3.2 },
      'archivos',
      'archivos',
    ).map((uno) => (cerrado ? uno : { ...uno, aparte: EN_SU_SITIO })),
    mancha(
      'mancha-micro',
      'micro-archivos',
      roto && !cerrado ? sobre(MICRO.archivos, 2.3, 0.3, 0.9) : [MICRO.archivos.x, 0.3, MICRO.archivos.z],
      roto && !cerrado ? 2 : 1,
    ),
    ...servicio('micro-disco', 'micro-disco', MICRO.controlador, 'controlador', 'controlador', 1.2),
    tarjeta('tarjeta-mensajes', 'micro-mensajes', MICRO.mensajes, 'mensajes', 0.95, { dz: 1.2 }),
    tarjeta('tarjeta-turnos', 'micro-hilos', MICRO.hilos, 'turnos', 0.95, { dz: 1.1 }),
    tarjeta('tarjeta-separacion', 'micro-espacios', MICRO.espacios, 'separación', 0.78, { dz: 1.1 }),
    // Los turnos, una rueda; la separación, dos memorias con una pared en medio.
    cilindro('rueda-de-turnos', 'micro-hilos', sobre(MICRO.hilos, 0, -0.5), [1.9, 0.4, 1.9], 'cobre', {
      aparte: ENCIMA,
      turno: 0.25,
    }),
    caja('aguja-de-turnos', 'micro-hilos', sobre(MICRO.hilos, 0, -0.5, 0.4), [0.2, 0.14, 1.6], 'laca', {
      giro: [0, -va * 40, 0],
      aparte: ENCIMA,
      turno: 0.25,
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `memoria-separada-${String(lado)}`,
        'micro-espacios',
        sobre(MICRO.espacios, lado * 0.95, -0.5),
        [1.3, 0.35, 1.5],
        'silicio',
        { aparte: ENCIMA, turno: 0.25 },
      ),
    ),
    caja('pared-de-la-separacion', 'micro-espacios', sobre(MICRO.espacios, 0, -0.5), [0.2, 1, 1.9], 'oro', {
      aparte: ENCIMA,
      turno: 0.25,
    }),
    ...sobres(estado),
    hilo(
      'micro-ordena',
      'micro-disco',
      [sobre(MICRO.controlador, 0.6, -2.3), sobre(placaDelDisco('micro'), 1.4, 2.2)],
      1.2,
      va >= 5,
    ),
    ...disco(
      'micro',
      micro === 'disco' ? 'leyendo' : va > 5 ? 'leido' : 'quieto',
      va === ETAPAS_MICRO.length - 1
        ? enSuPrograma(MICRO.programa)
        : va >= 8
          ? sobre(MICRO.archivos, 0, 0.1)
          : sobre(MICRO.controlador, 0, 0.1),
    ),
    ...peticion('micro', lugar(), va === 1 || va === 3 || (va >= 6 && va <= 8)),
  ];
}

/* ---- El exonúcleo ---- */

function exonucleo({ exo, averia }: Estado): readonly Solido[] {
  const va = ETAPAS_EXO.indexOf(exo);
  const roto = averia >= 5;
  const cerrado = averia >= 6;
  const { programa, otro, archivos, memoria, comprobar, retirar, duenos } = EXO;
  const biblioteca: Sitio = {
    ...programa,
    x: ISLA_X.exo - 2.9,
    z: 6.55,
    ancho: 9.8,
    fondo: 5.3,
    base: 1.1,
    alto: 0.2,
  };
  const laDelOtro: Sitio = { ...otro, z: 6.55, ancho: 3.8, fondo: 5.3, base: 1.1, alto: 0.2 };
  const lugar: Readonly<Record<EtapaExo, V3>> = {
    programa: sobre(programa, 4.4, 3.2),
    archivos: enLaEsquina(archivos),
    comprobar: sobre(comprobar, 2.7, -0.7),
    duenos: sobre(duenos, 3.9, -2.3),
    disco: sobre(placaDelDisco('exo'), 3.6, -1.5),
    leido: enLaEsquina(archivos),
  };
  const losArchivos = servicio('exo-archivos', 'exo-archivos', archivos, 'archivos', 'archivos', 1.05);
  return [
    isla('exo'),
    // A un lado, para que no lo cruce el hilo con el que se pide que se devuelva algo.
    suelo('exo', 'exo-nucleo', -6.2, 2.7, 4),
    ...paredes(
      'paredes-del-nucleo-exo',
      'exo-nucleo',
      { ...comprobar, x: ISLA_X.exo, z: -2.5, ancho: 16, fondo: 6.8 },
      EN_EL_ORO,
      0.9,
      { delante: 0.4, material: 'carton' },
    ),
    ...paredes('paredes-del-programa-exo', 'exo-programa', programa, ISLA.alto, 1.3, { delante: 0.6 }),
    ...paredes('paredes-del-otro-exo', undefined, otro, ISLA.alto, 1.3, { delante: 0.6 }),
    tarjeta('tarjeta-exo-programa', 'exo-programa', programa, 'Tu programa', 1.2, { dz: 3.35 }),
    tarjeta('tarjeta-exo-otro', undefined, otro, 'otro', 1.15, { dz: 3.35 }),
    // Cada programa lleva dentro su propio sistema operativo.
    ...(
      [
        ['tuya', 'exo-biblioteca', biblioteca, 'biblioteca'],
        ['del-otro', undefined, laDelOtro, ''],
      ] as const
    ).flatMap(([id, pieza, donde, texto]): readonly Solido[] => [
      ...paredes(`paredes-de-la-biblioteca-${id}`, pieza, donde, 1.1, 0.7, {
        delante: 0.35,
        material: 'carton',
      }),
      caja(
        `suelo-de-la-biblioteca-${id}`,
        pieza,
        [donde.x, donde.base, donde.z],
        [donde.ancho, 0.3, donde.fondo],
        'papel',
        {
          tono: -0.1,
          aparte: JUNTO,
          turno: 0.55,
          impresos: texto === '' ? [] : [letra(texto, 1.05, [0, 1.85])],
        },
      ),
    ]),
    ...(roto ? tumbar(losArchivos, pieDe(archivos), [0, 0, 10]) : losArchivos),
    ...servicio('exo-memoria', 'exo-memoria', memoria, 'memoria', 'memoria', 1.05),
    ...dibujo('archivos', 'otro-archivos', undefined, [laDelOtro.x, 1.4, 5]),
    ...dibujo('memoria', 'otro-memoria', undefined, [laDelOtro.x, 1.4, 7.7]),
    mancha(
      'mancha-exo',
      'exo-archivos',
      roto ? sobre(memoria, -1.4, 0.3, 0.05) : [archivos.x, 1.2, archivos.z],
      roto ? 1.8 : 1,
    ),
    tapa('cerrado', 'exo-programa', cerrado, [programa.x, 3.7, 7.4], [9.6, 3.2], 'cerrado'),
    tarjeta('tarjeta-comprobar', 'exo-comprobar', comprobar, 'comprobar', 1.05, { dz: 0.85 }),
    tarjeta('tarjeta-retirar', 'exo-retirar', retirar, 'retirar', 1.05, { dz: 0.85 }),
    tarjeta('tarjeta-duenos', 'exo-duenos', duenos, 'dueños', 1.25, { dz: -2.2 }),
    // La barrera de la comprobación se levanta si el bloque es de quien lo pide.
    cilindro('poste-de-la-barrera', 'exo-comprobar', sobre(comprobar, -2.4, -0.7), [0.5, 1.3, 0.5], 'laca', {
      aparte: ENCIMA,
      turno: 0.25,
    }),
    ...tumbar(
      [
        caja('barrera', 'exo-comprobar', sobre(comprobar, 0, -0.7, 0.9), [4.4, 0.3, 0.3], 'cobre', {
          aparte: ENCIMA,
          turno: 0.25,
        }),
      ],
      sobre(comprobar, -2.2, -0.7, 1),
      [0, 0, va >= 3 ? 62 : 0],
    ),
    // La mano que pide que se devuelva algo.
    caja('gancho', 'exo-retirar', sobre(retirar, -0.2, -0.7), [3, 0.3, 0.5], 'cobre', {
      aparte: ENCIMA,
      turno: 0.25,
    }),
    caja('punta-del-gancho', 'exo-retirar', sobre(retirar, 1.55, -0.45), [0.5, 0.3, 1], 'cobre', {
      aparte: ENCIMA,
      turno: 0.25,
    }),
    // La lista tiene una casilla por bloque, en el mismo sitio que en el disco.
    ...Array.from(REPARTO, (dueno, i): Solido => {
      const [dx, dz] = enLaCuadricula(i);
      const pedido = i === PEDIDO && va >= 3;
      return caja(
        `dueno-${String(i)}`,
        'exo-duenos',
        sobre(duenos, dx, dz * 1.35 + 0.1),
        [0.92, pedido ? 0.8 : 0.3, 1.2],
        COLOR[dueno] ?? 'estaño',
        {
          tono: 0.2,
          luz: pedido ? 1 : 0,
          aparte: ENCIMA,
          turno: 0.25,
        },
      );
    }),
    ...disco(
      'exo',
      exo === 'disco' ? 'leyendo' : exo === 'leido' ? 'leido' : 'quieto',
      sobre(archivos, 0, -0.55, 1.5),
    ),
    hilo(
      'exo-pide',
      'exo-archivos',
      [sobre(archivos, -1.8, -1.6), sobre(comprobar, -2.8, 1.3)],
      0.8,
      va >= 2,
    ),
    hilo(
      'exo-mira',
      'exo-comprobar',
      [sobre(comprobar, 3, 0.2), sobre(duenos, enLaCuadricula(PEDIDO)[0] - 0.3, 0.7)],
      0.8,
      va >= 3,
    ),
    hilo(
      'exo-lee',
      'exo-duenos',
      [
        sobre(duenos, enLaCuadricula(PEDIDO)[0], -0.5),
        sobre(placaDelDisco('exo'), enLaCuadricula(PEDIDO)[0], 0.8),
      ],
      1.4,
      va >= 4,
    ),
    hilo(
      'exo-pide-que-devuelva',
      'exo-retirar',
      [sobre(retirar, 2.8, 0), sobre(memoria, 0.6, -1.6)],
      2,
      false,
    ),
    ...peticion('exo', lugar[exo], exo === 'comprobar' || exo === 'duenos'),
  ];
}

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}

/** Lo que no se enciende aunque se hable de su pieza: lo que se ha roto o se ha cerrado. */
const APAGADOS = /^(?:mancha|parado|cerrado)/;

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (uno: Solido): Solido => {
    const suya = uno.pieza === undefined || APAGADOS.test(uno.id) ? undefined : luz.get(uno.pieza);
    return suya === undefined ? uno : { ...uno, luz: Math.max(suya, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 0], distancia: 118, grados: -12, altura: 50 },
    solidos: [...monolitico(estado), ...micronucleo(estado), ...exonucleo(estado)].map(conLuz),
  };
}
