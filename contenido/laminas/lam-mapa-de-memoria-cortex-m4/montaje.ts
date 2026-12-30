/**
 * Un Cortex-M4 pidiendo direcciones. Detrás, el mapa entero en una cajonera (`cajonera.ts`); delante, lo que hay de verdad
 * en el chip, cada cosa con un hilo hasta las casillas en las que contesta, y el procesador, con un tablero para cada
 * acceso y sus dos caminos. Lo que pasa en cada caso está en `casos.ts`.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, enCuesta, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { bitDelAlias, enHexadecimal } from '#dominio/cortex-m/mapa.ts';
import { PASOS, REPOSO } from './casos.ts';
import type { Cifras, Destino, EstadoDelMapa, Tablero, Viaje } from './casos.ts';
import {
  alLado,
  cajonAbierto,
  cajonesDeAlias,
  casillaEncendida,
  donde,
  MIB,
  mueble,
  sitioDe,
  tapaDeLaCasilla,
} from './cajonera.ts';
import type { Cajon, Ocupado } from './cajonera.ts';

export { REPOSO };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDelMapa>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<EstadoDelMapa>;

const KIB = 1024;
/** Lo que sale un cajón que tiene algo dentro, y uno del que se está pidiendo una dirección. */
const ENTORNADO = 0.9;
const ABIERTO = 2.2;

/* ---- La mesa ---- */

const MESA = { alto: 0.4, delante: 15.4, detras: 2.4, ancho: 54.2 } as const;
/** Lo que se levanta cada fila, para que la de delante no le tape la letra. */
const SOBRE = { nombre: 0.46, dentro: 0.35, variable: 0.38, tecla: 0.15 } as const;
/** El canto de delante de cada fila de fichas, y el eje de cada camino. */
const FILAS = { nombre: 5.2, variable: 7.1, teclas: 8.7, valores: 10.4, suelo: 10.7 } as const;
const CAMINOS = { sistema: 11.7, codigo: 14.2 } as const;

interface Bloque {
  readonly pieza: string;
  readonly desde: number;
  readonly hasta: number;
}
const BLOQUES = {
  flash: { pieza: 'codigo/flash', desde: -26.8, hasta: -18.2 },
  sram: { pieza: 'sram/memoria', desde: -17.6, hasta: -7 },
  puerto: { pieza: 'perifericos/puerto-a', desde: -6.4, hasta: 4.2 },
  procesador: { pieza: 'procesador', desde: 7.1, hasta: 26.8 },
} as const satisfies Readonly<Record<string, Bloque>>;

const mitad = ({ desde, hasta }: Bloque): number => (desde + hasta) / 2;

interface Ficha extends Mas {
  readonly renglones: readonly string[];
  readonly ancho: number;
  readonly cuerpo?: number;
  readonly material?: Material;
  readonly alza?: number;
  /** Lo que sobra por arriba y por abajo de los renglones, sumado. */
  readonly margen?: number;
}

const RENGLON = 1.25;
/** El cuerpo de los nombres, que son lo que está más lejos de quien mira. */
const DE_NOMBRE = 1.05;
/** Una ficha echada hacia atrás, para que su letra se lea desde donde se mira. `z` es el de su canto de delante. */
function ficha(
  id: string,
  pieza: string,
  x: number,
  z: number,
  { renglones, ancho, cuerpo = 1, material = 'papel', alza = 0, margen = 0.6, ...mas }: Ficha,
): Solido {
  const fondo = (renglones.length * RENGLON + margen) * cuerpo;
  return enCuesta(
    caja(id, pieza, [x, MESA.alto + alza, z], [ancho, 0.22, fondo], material, {
      ...mas,
      impresos: renglones.flatMap((texto, i) =>
        texto === '' ? [] : [letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * RENGLON * cuerpo])],
      ),
    }),
  );
}

const suelo = ({ pieza, desde, hasta }: Bloque, hastaZ: number, material: Material): Solido =>
  caja(
    `${pieza}/suelo`,
    pieza,
    [(desde + hasta) / 2, 0.15, (MESA.detras + hastaZ) / 2],
    [hasta - desde, 0.3, hastaZ - MESA.detras],
    material,
  );

/**
 * Lo que se acerca cada cosa al sacarla. Se mira desde arriba, así que lo que sube tapa lo que tiene detrás, y por eso las
 * filas de delante salen hacia quien mira más que hacia arriba.
 */
const FUERA = { aparte: [0, 2.4, 1.6], turno: 0.3 } as const;
const FUERA_LA_FILA = { aparte: [0, 1.2, 1.5], turno: 0.3 } as const;
/** Las filas que van debajo de un nombre suben con él: si subieran menos, les daría su sombra. */
const FUERA_CON_SU_NOMBRE = { aparte: [0, 2.4, 1.8], turno: 0.3 } as const;
/** Lo que se está usando se enciende, y vuelve a ser de papel al acabar. */
const siSeUsa = (usada: boolean, material: Material = 'papel'): Pick<Ficha, 'material' | 'luz'> => ({
  material: usada ? 'dato' : material,
  luz: usada ? 1 : 0,
});

/* ---- Las memorias y el puerto ---- */

interface Chip {
  readonly flash: readonly string[];
  readonly sram: readonly string[];
  readonly periferico: readonly string[];
  /** Lo que ocupa en el mapa. */
  readonly ocupa: readonly Ocupado[];
}

const silicio = (id: string, pieza: string, desde: number, bytes: number): Ocupado => ({
  id: `mapa/${id}`,
  pieza,
  desde,
  bytes,
  material: 'silicio',
});

const CHIPS: Readonly<Record<EstadoDelMapa['chip'], Chip>> = {
  STM32F429: {
    flash: ['flash 2 MiB', '0x08000000'],
    sram: ['SRAM 192 KiB', '0x20000000'],
    periferico: ['puerto A', '0x40020000'],
    ocupa: [
      { ...silicio('repetida', 'codigo/flash', 0, 2 * MIB), material: 'vidrio' },
      silicio('flash', 'codigo/flash', 0x08000000, 2 * MIB),
      silicio('sram', 'sram/memoria', 0x20000000, 192 * KIB),
      silicio('puerto-a', 'perifericos/puerto-a', 0x40020000, KIB),
    ],
  },
  LM3S8962: {
    flash: ['flash 256 KiB', '0x00000000'],
    sram: ['SRAM 64 KiB', '0x20000000'],
    periferico: ['sus puertos', ''],
    ocupa: [
      silicio('flash', 'codigo/flash', 0, 256 * KIB),
      silicio('sram', 'sram/memoria', 0x20000000, 64 * KIB),
    ],
  },
};

const usa = ({ viajes }: EstadoDelMapa, destino: Destino): boolean => viajes.some(({ a }) => a === destino);

function flash(estado: EstadoDelMapa): readonly Solido[] {
  const { pieza } = BLOQUES.flash;
  const x = mitad(BLOQUES.flash);
  return [
    suelo(BLOQUES.flash, FILAS.suelo, 'silicio'),
    ficha('flash/nombre', pieza, x, FILAS.nombre, {
      renglones: CHIPS[estado.chip].flash,
      ancho: 8.4,
      cuerpo: DE_NOMBRE,
      alza: SOBRE.nombre,
      ...FUERA,
    }),
    ficha('flash/tabla', pieza, x, FILAS.variable + 0.4, {
      renglones: ['tabla'],
      ancho: 6.4,
      ...siSeUsa(usa(estado, 'tabla')),
      ...FUERA,
    }),
    ficha('flash/programa', pieza, x, FILAS.valores - 0.2, {
      renglones: ['programa'],
      ancho: 6.4,
      ...siSeUsa(usa(estado, 'programa')),
      ...FUERA,
    }),
  ];
}

const BIT = 1.26;
/** Las teclas y los bits van en dos filas seguidas y son más bajos que las demás fichas, para no taparse la cifra. */
const DE_UN_BIT = { ancho: 1.14, margen: 0.35 } as const;
const xDelBit = (bit: number): number => mitad(BLOQUES.sram) + (3.5 - bit) * BIT;

function sram(estado: EstadoDelMapa): readonly Solido[] {
  const { pieza } = BLOQUES.sram;
  const { chip, enLaSram, bits, tecla, mpu } = estado;
  const x = mitad(BLOQUES.sram);
  const lados = enLaSram.split(' | ');
  return [
    suelo(BLOQUES.sram, FILAS.suelo, 'silicio'),
    ficha('sram/nombre', pieza, x, FILAS.nombre, {
      renglones: CHIPS[chip].sram,
      ancho: 8.8,
      cuerpo: DE_NOMBRE,
      alza: SOBRE.nombre,
      ...FUERA,
    }),
    ...lados.map((texto, i) =>
      ficha(
        i === 0 ? 'sram/variable' : 'sram/variable/otra',
        pieza,
        x + (i - (lados.length - 1) / 2) * 4.5,
        FILAS.variable,
        {
          renglones: [texto],
          ancho: lados.length === 1 ? 8.6 : 4.1,
          margen: 0.35,
          alza: SOBRE.variable,
          ...siSeUsa(usa(estado, texto === 'pila' ? 'pila' : 'variables')),
          ...FUERA_CON_SU_NOMBRE,
        },
      ),
    ),
    ...(mpu === 'guarda pasos'
      ? [
          caja(
            'sram/variable/marco',
            'bus-privado/mpu',
            [x, 0.32, FILAS.variable - 0.7],
            [9.6, 0.4, 2],
            'cobre',
            FUERA_CON_SU_NOMBRE,
          ),
        ]
      : []),
    ...(mpu === 'pone un tope'
      ? [
          enCuesta(
            caja(
              'sram/variable/tope',
              'bus-privado/mpu',
              [x, MESA.alto + SOBRE.variable - 0.1, FILAS.variable],
              [0.34, 0.9, 1.6],
              'cobre',
              FUERA_CON_SU_NOMBRE,
            ),
          ),
        ]
      : []),
    ...Array.from({ length: 8 }, (_, bit): readonly Solido[] => [
      ficha(`sram/tecla/${String(bit)}`, 'sram/alias', xDelBit(bit), FILAS.teclas, {
        renglones: [String(bit)],
        ...DE_UN_BIT,
        tono: 0.15,
        alza: tecla === bit ? 0 : SOBRE.tecla,
        ...siSeUsa(tecla === bit, 'carton'),
        ...FUERA_CON_SU_NOMBRE,
      }),
      ficha(`sram/bit/${String(bit)}`, 'sram/bits', xDelBit(bit), FILAS.valores, {
        renglones: [((bits >> bit) & 1) === 1 ? '1' : '0'],
        ...DE_UN_BIT,
        ...siSeUsa(((bits >> bit) & 1) === 1),
        ...FUERA_CON_SU_NOMBRE,
      }),
    ]).flat(),
  ];
}

const PATA = 0.63;
const xDeLaPata = (pata: number): number => mitad(BLOQUES.puerto) + (7.5 - pata) * PATA;

function puerto({ chip, patas, teclaDelPuerto, conReloj }: EstadoDelMapa): readonly Solido[] {
  const { pieza } = BLOQUES.puerto;
  return [
    suelo(BLOQUES.puerto, FILAS.suelo, conReloj ? 'aluminio' : 'resina'),
    ficha('puerto/nombre', pieza, mitad(BLOQUES.puerto), FILAS.nombre, {
      renglones: conReloj ? CHIPS[chip].periferico : ['puerto A', 'sin reloj'],
      ancho: 8.4,
      cuerpo: DE_NOMBRE,
      alza: SOBRE.nombre,
      ...FUERA,
    }),
    ...Array.from({ length: 16 }, (_, pata): readonly Solido[] => {
      const puesta = patas.includes(pata);
      const pulsada = teclaDelPuerto === pata;
      return [
        ficha(`puerto/tecla/${String(pata)}`, 'perifericos/alias', xDeLaPata(pata), FILAS.variable, {
          renglones: [''],
          ancho: 0.52,
          cuerpo: 0.6,
          tono: 0.15,
          alza: pulsada ? -0.05 : SOBRE.tecla,
          ...siSeUsa(pulsada, 'carton'),
          ...FUERA_CON_SU_NOMBRE,
        }),
        {
          id: `puerto/pata/${String(pata)}`,
          pieza,
          forma: 'cilindro',
          en: [xDeLaPata(pata), 0.3, FILAS.variable + 0.85],
          mide: [0.48, puesta ? 1.1 : 0.55, 0.48],
          ...{ material: puesta ? 'dato' : 'vidrio', luz: puesta ? 1 : 0 },
          ...FUERA_CON_SU_NOMBRE,
        },
      ];
    }).flat(),
    ...patas.map((pata): Solido =>
      ficha(`puerto/numero/${String(pata)}`, pieza, xDeLaPata(pata), FILAS.valores - 0.4, {
        renglones: [String(pata)],
        ancho: pata > 9 ? 1.7 : 1.1,
        ...FUERA_CON_SU_NOMBRE,
      }),
    ),
  ];
}

/* ---- El procesador ---- */

const COLUMNAS = { titulo: 11.55, prefijo: 16.7, cifra: 18.2 } as const;
const PASO_DE_CIFRA = 1.13;
const ZETAS = { dentro: FILAS.nombre, dato: 9.6, instruccion: 14.2 } as const;

const mirada = (cifras: Cifras | undefined, cual: number): boolean =>
  cifras === 'resto' ? cual > 2 : cifras === cual + 1;

function tablero(
  cual: 'dato' | 'instruccion',
  { titulo, dice, direccion, cifras, mal = false }: Tablero,
): readonly Solido[] {
  const z = ZETAS[cual];
  const pone = direccion === null ? '' : enHexadecimal(direccion).slice(2);
  const id = `procesador/${cual}`;
  return [
    ficha(`${id}/titulo`, 'procesador', COLUMNAS.titulo, z, {
      renglones: [titulo, dice],
      ancho: 8.4,
      cuerpo: 1.04,
      material: mal ? 'cobre' : 'papel',
      ...FUERA_LA_FILA,
    }),
    ficha(`${id}/0x`, 'procesador', COLUMNAS.prefijo, z, {
      renglones: ['0x'],
      ancho: 1.65,
      cuerpo: 1.6,
      tono: -0.2,
      ...FUERA_LA_FILA,
    }),
    ...Array.from({ length: 8 }, (_, i): Solido =>
      ficha(`${id}/cifra/${String(i)}`, 'procesador', COLUMNAS.cifra + i * PASO_DE_CIFRA, z, {
        renglones: [pone.charAt(i)],
        ancho: 1.06,
        cuerpo: 1.6,
        alza: mirada(cifras, i) ? 0.8 : 0,
        ...siSeUsa(mirada(cifras, i)),
        ...FUERA_LA_FILA,
      }),
    ),
  ];
}

const PUERTAS = { x: 4.7, ancho: 5, barrera: 1.9 } as const;

function puertas({ cerrada, viajes, mpu }: EstadoDelMapa): readonly Solido[] {
  const quien = mpu === 'apagada' ? 'procesador' : 'bus-privado/mpu';
  return (['sistema', 'codigo'] as const).flatMap((cual): readonly Solido[] => {
    const z = CAMINOS[cual];
    const usada = viajes.some(({ por, de }) => por === cual && de === undefined);
    return [
      ficha(`puerta/${cual}`, 'procesador', PUERTAS.x, z + 0.8, {
        renglones: [cual === 'codigo' ? 'código' : 'sistema'],
        ancho: PUERTAS.ancho,
        alza: 0.5,
        ...siSeUsa(usada, cerrada === cual ? 'cobre' : 'aluminio'),
        ...FUERA_LA_FILA,
      }),
      ...(cerrada === cual
        ? [
            caja(
              `puerta/${cual}/barrera`,
              quien,
              [PUERTAS.barrera, 0.3, z],
              [0.35, 2.4, 1.7],
              'cobre',
              FUERA_LA_FILA,
            ),
          ]
        : []),
    ];
  });
}

/** Los circuitos que el procesador lleva dentro: la MPU, el VTOR y los registros en los que apunta los fallos. */
function porDentro({ cerrada, vtor, guardado, mpu, dato }: EstadoDelMapa): readonly Solido[] {
  const z = ZETAS.dentro;
  const escribe = (desde: number, hasta: number): boolean =>
    cerrada === null && dato.direccion !== null && dato.direccion >= desde && dato.direccion <= hasta;
  return [
    caja('dentro/suelo', 'bus-privado', [16.95, 0.3, 3.85], [19.3, 0.16, 3], 'aluminio', FUERA),
    ficha('dentro/mpu', 'bus-privado/mpu', 10.6, z, {
      renglones: ['MPU', mpu],
      ancho: mpu.length > 9 ? 7.5 : 6.2,
      cuerpo: DE_NOMBRE,
      alza: SOBRE.dentro,
      ...siSeUsa(escribe(0xe000ed90, 0xe000eda3), mpu === 'apagada' ? 'papel' : 'cobre'),
      ...FUERA,
    }),
    ficha('dentro/vtor', 'bus-privado/vtor', 18, z, {
      renglones: ['VTOR', enHexadecimal(vtor)],
      ancho: 6.9,
      cuerpo: DE_NOMBRE,
      alza: SOBRE.dentro,
      ...siSeUsa(escribe(0xe000ed08, 0xe000ed0b)),
      ...FUERA,
    }),
    ...(guardado === null
      ? []
      : [
          ficha('dentro/guardado', 'bus-privado', 25, z, {
            renglones: guardado,
            ancho: 6.9,
            cuerpo: DE_NOMBRE,
            alza: SOBRE.dentro,
            material: 'cobre',
            ...FUERA,
          }),
        ]),
    ...(cerrada === 'dentro'
      ? [caja('dentro/barrera', 'bus-privado', [16.95, 0.3, 5.75], [19.3, 1.05, 0.4], 'cobre', FUERA)]
      : []),
  ];
}

/* ---- Los caminos ---- */

/** Donde empieza un viaje, los codos por los que se sube a cada memoria y la altura a la que va. */
const PUERTA = 2.1;
const SUBE = { codigo: -20.4, sistema: -14.7, puerto: -5.6 } as const;
const Y = 0.75;
/** El DMA, que sale al camino sin pasar por ninguna puerta. */
const DMA = { x: 5.65, z: 9 } as const;

/** Lo que se suelda fuera del chip: dónde está su placa, por dónde le llega lo que se le manda y por dónde baja su hilo. */
const DE_FUERA = {
  memoria: {
    pieza: 'ram-externa',
    nombre: 'memoria',
    material: 'silicio',
    desde: 0x60000000,
    x: -2,
    llega: -0.5,
    baja: [
      [-6.7, 2.8, 2.6],
      [-6.7, 1, 16.7],
    ],
  },
  pantalla: {
    pieza: 'dispositivos-externos',
    nombre: 'pantalla',
    material: 'aluminio',
    desde: 0xa0000000,
    x: 5.5,
    llega: 0.2,
    baja: [
      [5.65, 2.8, 2.6],
      [5.65, 1, 10.7],
      [1.9, 1, 10.7],
      [1.9, 1, 16.7],
    ],
  },
} as const satisfies Readonly<
  Record<
    NonNullable<EstadoDelMapa['fuera']>['que'],
    {
      pieza: string;
      nombre: string;
      material: Material;
      desde: number;
      x: number;
      llega: number;
      baja: readonly V3[];
    }
  >
>;

/** Los puntos por los que va un viaje, de quien lo empieza a quien contesta. */
function ruta({ por, a, de }: Viaje, estado: EstadoDelMapa): readonly V3[] {
  const { tecla, teclaDelPuerto, fuera, enLaSram } = estado;
  const z = CAMINOS[por];
  const sale: readonly V3[] =
    de === 'dma'
      ? [
          [DMA.x, Y, DMA.z + 0.2],
          [DMA.x, Y, z],
        ]
      : [[PUERTA, Y, z]];
  const llega = (x: number, hasta: number): readonly V3[] => [...sale, [x, Y, z], [x, Y, hasta]];
  switch (a) {
    case 'tabla':
      return llega(SUBE.codigo + 0.9, FILAS.variable + 0.5);
    case 'programa':
      return llega(SUBE.codigo, FILAS.valores + 0.1);
    case 'variables':
      return llega(-17.2, FILAS.variable + 0.2);
    case 'pila':
      return llega(enLaSram.startsWith('pila') ? -17.2 : -7.15, FILAS.variable + 0.2);
    case 'tecla':
      return llega(xDelBit(tecla ?? 0), FILAS.valores + 0.3);
    case 'bits':
      return llega(SUBE.sistema, FILAS.valores + 0.3);
    case 'puerto-a':
      return llega(
        teclaDelPuerto === null ? SUBE.puerto : xDeLaPata(teclaDelPuerto),
        teclaDelPuerto === null ? FILAS.suelo : FILAS.teclas + 0.3,
      );
    case 'fuera': {
      const { llega: x } = DE_FUERA[fuera?.que ?? 'memoria'];
      return [...sale, [x, Y, z], [x, 2.2, CAMINOS.codigo], [x, Y, 16.3]];
    }
    case 'nadie':
      return [...sale, [por === 'codigo' ? SUBE.codigo : -17.2, Y, z]];
  }
}

const tira = (id: string, pieza: string, [x0, z0]: [number, number], [x1, z1]: [number, number]): Solido =>
  caja(
    id,
    pieza,
    [(x0 + x1) / 2, 0.3, (z0 + z1) / 2],
    [Math.abs(x1 - x0) + 1, 0.12, Math.abs(z1 - z0) + 1],
    'cobre',
    { aparte: [0, 0.4, 0.6], turno: 0.5 },
  );

/** Con quién habla el procesador en cada viaje dentro del chip. */
const DE_QUIEN: Readonly<Record<Exclude<Destino, 'fuera' | 'nadie'>, string>> = {
  tabla: 'codigo/flash',
  programa: 'codigo/flash',
  variables: 'sram/memoria',
  pila: 'sram/memoria',
  tecla: 'sram/alias',
  bits: 'sram/bits',
  'puerto-a': 'perifericos/puerto-a',
};

/**
 * Lo que lleva un viaje, en una vagoneta. Va cerca de donde se carga, donde no tape lo que hay detrás, y es de la pieza que
 * lo recibe o lo manda, para que al hablar de ella quede dentro del encuadre. Si no contesta nadie o hay que salir del
 * chip, es del camino.
 */
function vagoneta(id: string, { por, a, lleva }: Viaje): readonly Solido[] {
  if (lleva === '') return [];
  const camino = por === 'codigo' ? 'codigo' : 'sram';
  const pieza = a === 'nadie' || a === 'fuera' ? camino : DE_QUIEN[a];
  const ancho = anchoDeLetra(lleva, 1) + 1;
  const x = por === 'codigo' ? -13.5 : a === 'puerto-a' || a === 'fuera' ? 1.5 - ancho / 2 : -5.5 + ancho / 2;
  return [
    ficha(`${id}/lleva`, pieza, x, CAMINOS[por] + (por === 'codigo' ? 0.5 : 0.8), {
      renglones: [lleva],
      ancho,
      alza: 0.5,
      ...siSeUsa(true),
    }),
  ];
}

function caminos(estado: EstadoDelMapa): readonly Solido[] {
  const { viajes, espera, dma } = estado;
  return [
    tira('camino/codigo', 'codigo', [SUBE.codigo, CAMINOS.codigo], [6.6, CAMINOS.codigo]),
    tira(
      'camino/codigo/flash',
      'codigo',
      [SUBE.codigo, FILAS.suelo + 0.4],
      [SUBE.codigo, CAMINOS.codigo - 1],
    ),
    tira('camino/sistema', 'sram', [-17, CAMINOS.sistema], [6.6, CAMINOS.sistema]),
    ...viajes.flatMap((uno, i): readonly Solido[] => {
      const id = `viaje/${String(i)}`;
      const puntos = ruta(uno, estado);
      return [
        ...flechaConCodos(
          id,
          uno.por === 'codigo' ? 'codigo' : 'sram',
          uno.vuelve ? puntos.toReversed() : puntos,
          {
            radio: 0.17,
            material: 'dato',
          },
        ),
        ...vagoneta(id, uno),
      ];
    }),
    ...(espera === null
      ? []
      : [
          ficha('espera', 'codigo', -0.4, CAMINOS.sistema + 0.8, {
            renglones: [espera],
            ancho: 4.8,
            alza: 0.5,
          }),
        ]),
    ...(dma
      ? [ficha('dma', 'perifericos', DMA.x, DMA.z, { renglones: ['DMA'], ancho: 2.5, material: 'aluminio' })]
      : []),
  ];
}

/* ---- Lo de fuera ---- */

function deFuera(estado: EstadoDelMapa): readonly Solido[] {
  const { fuera } = estado;
  if (fuera === null) return [];
  const { pieza, nombre, material, x } = DE_FUERA[fuera.que];
  return [
    caja('fuera/placa', pieza, [x, -0.3, 17.2], [13.2, 0.6, 2.2], material),
    ficha('fuera/nombre', pieza, x - 3.1, 18, { renglones: [nombre], ancho: 5.8, alza: -0.1 }),
    ficha('fuera/pone', pieza, x + 3.1, 18, {
      renglones: [fuera.pone],
      ancho: 6,
      alza: -0.1,
      ...siSeUsa(usa(estado, 'fuera')),
    }),
  ];
}

/* ---- El mapa ---- */

const EN_CUALQUIERA = [
  { ...silicio('bits', 'sram/bits', 0x20000000, MIB), material: 'carton' },
  silicio('bus-privado', 'bus-privado', 0xe0000000, MIB),
] as const satisfies readonly Ocupado[];

/** De qué pieza es cada armario, y con él los cajones suyos en los que no hay nada. */
const PIEZA_DEL_ARMARIO = [
  ...['codigo', 'codigo', 'sram', 'sram', 'perifericos', 'perifericos'],
  ...['ram-externa', 'ram-externa', 'ram-externa', 'ram-externa'],
  ...['dispositivos-externos', 'dispositivos-externos', 'dispositivos-externos', 'dispositivos-externos'],
] as const;
const piezaDe = (armario: number): string => PIEZA_DEL_ARMARIO[armario] ?? 'fabricante';

const claveDe = (direccion: number): string => {
  const { armario, cajon } = sitioDe(direccion);
  return `${String(armario)}/${String(cajon)}`;
};

/** Las direcciones que hay en los tableros. La de una tecla lleva también a la palabra en la que está su bit. */
const pedidasEn = ({ instruccion, dato }: EstadoDelMapa) =>
  [instruccion, dato].flatMap(({ direccion, cifras }) =>
    direccion === null
      ? []
      : [direccion, bitDelAlias(direccion)?.direccion ?? direccion]
          .filter((una, i, todas) => todas.indexOf(una) === i)
          .map((una) => ({ direccion: una, cifras })),
  );

/** Lo que sale el cajón de una dirección: mucho si se está pidiendo, y si solo tiene algo, una rendija. */
const sale = (estado: EstadoDelMapa, direccion: number): number =>
  pedidasEn(estado).some((una) => una.cifras !== 1 && claveDe(una.direccion) === claveDe(direccion))
    ? ABIERTO
    : ENTORNADO;

function mapa(estado: EstadoDelMapa): readonly Solido[] {
  const { chip, cartel, fuera, mpu } = estado;
  const pedidas = pedidasEn(estado);
  const ocupado: readonly Ocupado[] = [
    ...EN_CUALQUIERA,
    ...CHIPS[chip].ocupa,
    ...(fuera?.que === 'memoria' ? [silicio('fuera', 'ram-externa', 0x60000000, 8 * MIB)] : []),
    ...(fuera?.que === 'pantalla' ? [silicio('fuera', 'dispositivos-externos', 0xa0000000, KIB)] : []),
  ];
  const abiertos = new Map(
    [...ocupado.map(({ desde }) => desde), ...pedidas.map(({ direccion }) => direccion)].map((una) => [
      claveDe(una),
      una,
    ]),
  );
  return [
    ...mueble(pedidas.flatMap(({ direccion, cifras }) => (cifras === 1 ? [sitioDe(direccion).armario] : []))),
    cajonesDeAlias('sram/alias', 2),
    cajonesDeAlias('perifericos/alias', 4),
    ...[...abiertos].flatMap(([clave, una]) => {
      const { armario, cajon } = sitioDe(una);
      const suyo: Cajon = {
        armario,
        cajon,
        sale: sale(estado, una),
        pieza: piezaDe(armario),
        ocupado: ocupado.filter(({ desde }) => claveDe(desde) === clave),
      };
      return cajonAbierto(suyo);
    }),
    ...pedidas.flatMap(({ direccion, cifras }, i) =>
      cifras === 1 || cifras === 2
        ? []
        : [casillaEncendida(`casilla/${String(i)}`, piezaDe(sitioDe(direccion).armario), direccion, ABIERTO)],
    ),
    ...(mpu === 'tapa la 0' ? [tapaDeLaCasilla('bus-privado/mpu', 0, sale(estado, 0))] : []),
    ...(cartel === null
      ? []
      : alLado(piezaDe(sitioDe(cartel.direccion).armario), cartel.direccion, cartel.texto, (cual) =>
          mirada(cartel.cifras, cual),
        )),
  ];
}

/** El hilo que va del VTOR a la tabla que mira el procesador. Pasa por detrás de los nombres y entre dos bloques. */
function elDelVtor(vtor: number): readonly Solido[] {
  const [pasillo, z] = vtor === 0 ? [-17.9, FILAS.variable - 0.2] : [-6.7, FILAS.variable - 0.5];
  return flechaConCodos(
    'hilo/vtor',
    'bus-privado/vtor',
    [
      [18, 2.8, 2.7],
      [pasillo, 2.8, 2.7],
      [pasillo, 1.1, z],
      [pasillo - 1.4, 1.1, z],
    ],
    { radio: 0.12, material: 'oro' },
    { luz: 0 },
  );
}

/** El hilo que va del cajón a lo que hay fuera del chip. Baja entre dos bloques y pasa por encima de los caminos. */
function elDeFuera(estado: EstadoDelMapa): readonly Solido[] {
  const { fuera } = estado;
  if (fuera === null) return [];
  const { pieza, desde, baja } = DE_FUERA[fuera.que];
  return flechaConCodos(
    'hilo/fuera',
    pieza,
    [donde(desde, sale(estado, desde)), ...baja],
    { radio: 0.07 },
    { luz: 0 },
  );
}

/**
 * Los hilos salen de su cajón hacia delante y bajan por un plano que queda por delante de cualquier cajón abierto, hasta el
 * canto de atrás del nombre de cada cosa.
 */
const HILOS = { z: 2.55, abajo: 2.75 } as const;
const alNombre = (x: number): V3 => [x, HILOS.abajo, HILOS.z];

/** Los hilos que van de cada cosa a las casillas en las que contesta. */
function hilos(estado: EstadoDelMapa): readonly Solido[] {
  const { chip, vtor, apunta, tecla, teclaDelPuerto } = estado;
  const hilo = (
    id: string,
    pieza: string,
    direccion: number,
    hasta: V3,
    encendido = false,
  ): readonly Solido[] => {
    const desde = donde(direccion, sale(estado, direccion));
    return flechaConCodos(
      `hilo/${id}`,
      pieza,
      [desde, [desde[0], desde[1], HILOS.z], hasta],
      { radio: encendido ? 0.11 : 0.07, material: encendido ? 'dato' : 'cobre' },
      { luz: encendido ? 1 : 0 },
    );
  };
  const enLaFlash = alNombre(-23.3);
  return [
    ...(chip === 'STM32F429'
      ? [
          ...hilo('flash', 'codigo/flash', 0x08100000, enLaFlash),
          ...hilo('repetida', 'codigo/flash', 0x00100000, enLaFlash),
          ...hilo('puerto-a', 'perifericos/puerto-a', 0x40020000, alNombre(-3.8)),
        ]
      : hilo('flash', 'codigo/flash', 0x00020000, enLaFlash)),
    ...hilo('sram', 'sram/memoria', 0x20018000, alNombre(-14.6)),
    ...hilo('bus-privado', 'bus-privado', 0xe0080000, [21.9, 0.6, HILOS.z]),
    ...(tecla === null ? [] : hilo('tecla', 'sram/alias', 0x22002000 + 4 * tecla, alNombre(-13.2), true)),
    ...(teclaDelPuerto === null
      ? []
      : hilo('tecla-del-puerto', 'perifericos/alias', 0x42400280 + 4 * teclaDelPuerto, alNombre(-2.4), true)),
    ...elDeFuera(estado),
    ...(apunta ? elDelVtor(vtor) : []),
  ];
}

/* ---- Todo ---- */

export function montaje(estado: EstadoDelMapa): Montaje {
  return conCamara(
    [
      ...mapa(estado),
      ...hilos(estado),
      caja(
        'mesa',
        'fabricante',
        [0, -0.3, (MESA.detras + MESA.delante) / 2],
        [MESA.ancho, 0.45, MESA.delante - MESA.detras + 0.8],
        'laca',
      ),
      ficha('mesa/nombre', 'fabricante', -24.1, 12.9, {
        renglones: [estado.chip],
        ancho: 5.6,
        cuerpo: 0.95,
        alza: -0.35,
        ...FUERA,
      }),
      ...flash(estado),
      ...sram(estado),
      ...puerto(estado),
      suelo(BLOQUES.procesador, 15, 'silicio'),
      ...tablero('dato', estado.dato),
      ...tablero('instruccion', estado.instruccion),
      ...puertas(estado),
      ...porDentro(estado),
      ...caminos(estado),
      ...deFuera(estado),
    ],
    { grados: -4, altura: 42 },
  );
}
