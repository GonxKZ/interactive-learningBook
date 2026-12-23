/**
 * El mismo programa en dos núcleos, a los dos lados de un murete de vidrio.
 *
 * Detrás está lo que ve el programa: sus ocho instrucciones y dieciséis registros, con lo que ha dejado en ellos cada
 * núcleo. Delante, lo que no ve. Las casillas, los puestos de la cola y las operaciones de la caché están todos, uno a uno. Cada instrucción
 * tiene una ficha en cada núcleo, y la ficha va del montón al decodificador, a la ALU y al vidrio.
 */
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { acabadas, casillasEnUso, planificar, PROGRAMA, SENCILLO, TRAS, ZEN_4 } from './nucleos.ts';
import type { Nucleo, Viaje } from './nucleos.ts';

export interface Estado {
  readonly ciclo: number;
}

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'dos-ritmos': [0, 1, 2, 3, 6, 10].map((ciclo) => ({ ciclo })),
  'muchas-casillas': [0, 0, 2, 6].map((ciclo) => ({ ciclo })),
} as const satisfies Readonly<Record<string, readonly Estado[]>>;
/** En el papel, a mitad de camino: Zen 4 ya tiene dentro las ocho instrucciones, y el sencillo, dos. */
export const REPOSO: Estado = { ciclo: 2 };
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas, en centímetros de papel. El murete está en z = 0: detrás, la ISA; delante, los núcleos ---- */

const SUELO = 0.2;
const FICHA: V3 = [1.05, 0.34, 1.05];
const TURNOS = { arriba: 0, medio: 0.35, abajo: 0.7 } as const;
/** Cuánto sube al despiezar cada bloque, con su letrero y con la ficha que tenga encima. */
const SUBE = { visible: 2.4, decodificador: 1.2, alu: 1.6, casillas: 1.4, cola: 1 } as const;

interface Sitio {
  readonly letra: 's' | 'z';
  readonly nombre: string;
  readonly nucleo: Nucleo;
  readonly viajes: readonly Viaje[];
  /** El centro de la columna por la que pasan las fichas. */
  readonly x: number;
  /** Dónde están, en x, los decodificadores y las ALU. */
  readonly bocas: readonly number[];
}
const SITIOS: readonly [sencillo: Sitio, zen: Sitio] = [
  {
    letra: 's',
    nombre: 'núcleo sencillo',
    nucleo: SENCILLO,
    viajes: planificar(SENCILLO),
    x: -12,
    bocas: [0],
  },
  {
    letra: 'z',
    nombre: 'Zen 4',
    nucleo: ZEN_4,
    viajes: planificar(ZEN_4),
    x: 2.75,
    bocas: [-5.25, -1.75, 1.75, 5.25],
  },
];
const Z = { decodificador: 13.5, cola: 10.8, casillas: 7.3, alu: 3.9, monton: 17.2 } as const;
/** La ficha se pone detrás del letrero de su bloque. */
const DETRAS = 0.5;

/** Lo que hay en un registro. `rsp` empieza con una dirección de la pila, que no cabe. */
const escrito = (valor: bigint): string => (valor < 1000n ? String(valor) : 'pila');
/** El tablero de los registros, al lado del del programa. */
const REGISTROS = {
  x: 7.4,
  z: -5.365,
  ancho: 11.2,
  fondo: 7.97,
  casilla: [2.55, 1.74],
  paso: [2.7, 1.89],
} as const;

/**
 * Los registros son de la ISA, así que hay un solo tablero. En cada casilla están los dos valores: a la izquierda el
 * que ha dejado el núcleo sencillo, y a la derecha, el de Zen 4. Cuando los dos acaban, en todas hay dos veces lo mismo.
 */
function registros(ciclo: number): readonly Solido[] {
  const [ancho, fondo] = REGISTROS.casilla;
  return [
    {
      id: 'tablero-de-registros',
      pieza: 'isa',
      forma: 'caja',
      en: [REGISTROS.x, 0, REGISTROS.z],
      mide: [REGISTROS.ancho, SUELO, REGISTROS.fondo],
      material: 'carton',
    },
    ...Array.from({ length: 16 }, (_, cual) => cual).flatMap((cual): readonly Solido[] => {
      const suyo = {
        pieza: 'registros-visibles',
        aparte: [0, SUBE.visible, 0],
        turno: TURNOS.arriba,
      } as const;
      const x = REGISTROS.x + ((cual % 4) - 1.5) * REGISTROS.paso[0];
      const z = REGISTROS.z + (Math.floor(cual / 4) - 1.5) * REGISTROS.paso[1];
      return [
        {
          id: `registro-${cual}`,
          ...suyo,
          forma: 'caja',
          en: [x, SUELO, z],
          mide: [ancho, 0.3, fondo],
          material: 'cobre',
        },
        {
          id: `registro-${cual}-nombre`,
          ...suyo,
          forma: 'caja',
          en: [x, SUELO + 0.3, z - 0.42],
          mide: [ancho - 0.16, 0.06, 0.7],
          material: 'papel',
          impresos: [{ texto: registro64(cual), en: [0, 0], cuerpo: 0.52, letra: 'codigo' }],
        },
        ...SITIOS.map(({ letra, viajes }, lado): Solido => {
          const valor = TRAS[acabadas(viajes, ciclo)]?.[cual] ?? 0n;
          const antes = TRAS[acabadas(viajes, ciclo - 1)]?.[cual] ?? 0n;
          return {
            id: `${letra}-registro-${cual}`,
            ...suyo,
            forma: 'caja',
            en: [x + (lado - 0.5) * (ancho / 2 - 0.04), SUELO + 0.3, z + 0.4],
            mide: [ancho / 2 - 0.12, 0.06, 0.78],
            material: 'papel',
            luz: valor === antes ? 0 : 1,
            impresos: [
              { texto: escrito(valor), en: [0, 0], cuerpo: valor < 1000n ? 0.52 : 0.44, letra: 'codigo' },
            ],
          };
        }),
      ];
    }),
  ];
}

/** La cuenta de ciclos de cada núcleo, encima de su columna de valores. Dice de quién es cada lado. */
const contadores = (ciclo: number): readonly Solido[] =>
  SITIOS.map(({ letra, nombre, viajes }, lado): Solido => {
    const final = viajes.at(-1)?.acaba ?? 0;
    return {
      id: `${letra}-ciclos`,
      pieza: 'ciclos',
      forma: 'caja',
      en: [REGISTROS.x + (lado - 0.5) * 5.7, 0, -10.6],
      mide: [5.5, 0.4, 2],
      material: 'papel',
      luz: ciclo >= final ? 1 : 0,
      // Con los registros, que si no lo tapan.
      aparte: [0, SUBE.visible, 0],
      turno: TURNOS.arriba,
      impresos: [
        { texto: nombre, en: [0, -0.44], cuerpo: 0.56 },
        {
          texto: ciclo >= final ? `ha terminado en ${final}` : `ciclo ${ciclo}`,
          en: [0, 0.4],
          cuerpo: 0.48,
        },
      ],
    };
  });

/** Dónde está la ficha de una instrucción en ese ciclo. Si está encima de algo, se levanta con ello. */
function dondeVa(
  { letra, x, bocas, viajes, nucleo }: Sitio,
  cual: number,
  ciclo: number,
): Pick<Solido, 'en' | 'aparte' | 'turno'> {
  const viaje = viajes[cual];
  const suSitio = x + (cual - 3.5) * 1.25;
  if (viaje === undefined || ciclo < viaje.entra) return { en: [suSitio, 0, Z.monton] };
  if (ciclo >= viaje.acaba) return { en: [suSitio, 0, 0.55] };
  if (ciclo === viaje.entra) {
    return {
      en: [x + (bocas[cual % nucleo.ancho] ?? 0), SUELO + 0.8, Z.decodificador - DETRAS],
      aparte: [0, SUBE.decodificador, 0],
      turno: TURNOS.medio,
    };
  }
  if (ciclo === viaje.calcula) {
    return {
      en: [x + (bocas[viaje.alu] ?? 0), SUELO + 1, Z.alu - DETRAS],
      aparte: [0, SUBE.alu, 0],
      turno: TURNOS.arriba,
    };
  }
  // Espera en su puesto de la cola. El sencillo no tiene, así que se queda a mitad de camino.
  return letra === 'z'
    ? {
        en: [x - 7.6 + 1.2 * cual, SUELO + 0.5, Z.cola],
        aparte: [0, SUBE.cola, 0],
        turno: TURNOS.abajo,
      }
    : { en: [suSitio, SUELO, Z.cola] };
}

const fichas = (sitio: Sitio, ciclo: number): readonly Solido[] =>
  PROGRAMA.map((_, cual): Solido => {
    const viaje = sitio.viajes[cual];
    const dentro = viaje !== undefined && ciclo >= viaje.entra && ciclo < viaje.acaba;
    return {
      id: `${sitio.letra}-ficha-${cual + 1}`,
      pieza: 'fichas',
      forma: 'caja',
      ...dondeVa(sitio, cual, ciclo),
      mide: FICHA,
      material: 'dato',
      luz: dentro ? 1 : 0,
      impresos: [{ texto: String(cual + 1), en: [0, 0], cuerpo: 0.66, letra: 'codigo' }],
    };
  });

/** El nombre de un bloque, en papel: se lee igual con luz y sin ella. */
const letrero = (
  id: string,
  suyo: Pick<Solido, 'pieza' | 'aparte' | 'turno'>,
  en: V3,
  ancho: number,
  texto: string,
): Solido => ({
  id: `${id}-letrero`,
  ...suyo,
  forma: 'caja',
  en,
  mide: [ancho, 0.1, 0.8],
  material: 'papel',
  impresos: [{ texto, en: [0, 0], cuerpo: 0.54 }],
});

/** Los bloques que se repiten: decodificadores y ALU, uno por boca. */
function bloques(
  { letra, x, bocas, viajes, nucleo }: Sitio,
  que: 'decodificador' | 'alu',
  pieza: string,
  ciclo: number,
): readonly Solido[] {
  return bocas.flatMap((boca, cual): readonly Solido[] => {
    const trabaja = viajes.some((viaje, puesto) =>
      que === 'alu'
        ? viaje.calcula === ciclo && viaje.alu === cual
        : viaje.entra === ciclo && puesto % nucleo.ancho === cual,
    );
    const alto = que === 'alu' ? 1 : 0.8;
    const id = `${letra}-${que}-${cual}`;
    const suyo = {
      pieza,
      aparte: [0, SUBE[que], 0],
      turno: que === 'alu' ? TURNOS.arriba : TURNOS.medio,
    } as const;
    return [
      {
        id,
        ...suyo,
        forma: 'caja',
        en: [x + boca, SUELO, Z[que]],
        mide: [3.2, alto, 2.4],
        material: que === 'alu' ? 'silicio' : 'tungsteno',
        luz: trabaja ? 1 : 0,
      },
      letrero(
        id,
        suyo,
        [x + boca, SUELO + alto, Z[que] + 0.66],
        2.7,
        que === 'alu' ? `ALU ${cual}` : 'descifra',
      ),
    ];
  });
}

const luces = (cuantas: number, encendidas: ReadonlySet<number>): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, cual) => (encendidas.has(cual) ? 255 : 0));

/** Lo que solo tiene el sencillo: dieciséis casillas, y ninguna de sobra. */
function delSencillo({ x, viajes, nucleo }: Sitio, ciclo: number): readonly Solido[] {
  return [
    {
      id: 's-base',
      pieza: 'sencillo',
      forma: 'caja',
      en: [x, 0, 8.7],
      mide: [9.8, SUELO, 15],
      material: 'ceramica',
      impresos: [{ texto: 'Un núcleo sencillo', en: [0, 6.85], cuerpo: 0.84 }],
    },
    {
      id: 's-casillas',
      pieza: 's-registros',
      forma: 'caja',
      en: [x - 3.85, SUELO, Z.casillas - 0.55],
      mide: [0.9, 0.4, 0.9],
      material: 'cobre',
      aparte: [0, SUBE.casillas, 0],
      turno: TURNOS.medio,
      copias: {
        cuantas: [8, 1, 2],
        paso: [1.1, 1, 1.1],
        luces: luces(16, casillasEnUso(nucleo, viajes, ciclo)),
        edicion: ciclo,
      },
    },
  ];
}

/** Lo que tiene de más Zen 4, contado: 224 casillas, 320 puestos y 6912 operaciones guardadas. */
export const CUANTO = { casillas: [28, 8], cola: [64, 5], cache: [64, 108] } as const;
const PASO = { casillas: [0.6, 0.54], cola: [0.26, 0.4], cache: [0.07, 0.07] } as const;
/** Donde empiezan, para que queden centrados en su columna. */
const empieza = (que: keyof typeof CUANTO, eje: 0 | 1): number =>
  -((CUANTO[que][eje] - 1) * PASO[que][eje]) / 2;
/** A la derecha del núcleo grande van las cosas que no tienen que ver con esas ocho instrucciones. */
const AL_LADO = 13.75;

/** Una unidad que en este programa no trabaja. */
function deAlLado(
  id: string,
  pieza: string,
  x: number,
  z: number,
  ancho: number,
  texto: string,
): readonly Solido[] {
  const suyo = { pieza, aparte: [0, SUBE.alu, 0], turno: TURNOS.arriba } as const;
  return [
    {
      id,
      ...suyo,
      forma: 'caja',
      en: [x, SUELO, z],
      mide: [ancho, 0.8, 1.8],
      material: 'silicio',
      tono: 0.3,
    },
    letrero(id, suyo, [x, SUELO + 0.8, z], 1.8, texto),
  ];
}

function deZen4({ x, viajes, nucleo }: Sitio, ciclo: number): readonly Solido[] {
  const [porFila, filas] = CUANTO.casillas;
  const [puestos, filasDeCola] = CUANTO.cola;
  const [aLoLargo, aLoAncho] = CUANTO.cache;
  const enLaCola = new Set(
    viajes.flatMap(({ entra, acaba }, cual) => (ciclo > entra && ciclo < acaba ? [cual] : [])),
  );
  return [
    {
      id: 'z-base',
      pieza: 'zen4',
      forma: 'caja',
      en: [5.25, 0, 8.7],
      mide: [22.5, SUELO, 15],
      material: 'ceramica',
      impresos: [{ texto: 'Zen 4', en: [x - 5.25, 6.85], cuerpo: 0.84 }],
    },
    {
      id: 'z-casillas',
      pieza: 'z-registros',
      forma: 'caja',
      en: [x + empieza('casillas', 0), SUELO, Z.casillas + empieza('casillas', 1)],
      mide: [0.5, 0.4, 0.42],
      material: 'cobre',
      aparte: [0, SUBE.casillas, 0],
      turno: TURNOS.medio,
      copias: {
        cuantas: [porFila, 1, filas],
        paso: [PASO.casillas[0], 1, PASO.casillas[1]],
        luces: luces(porFila * filas, casillasEnUso(nucleo, viajes, ciclo)),
        edicion: ciclo,
      },
    },
    {
      id: 'z-cola',
      pieza: 'z-cola',
      forma: 'caja',
      en: [x + empieza('cola', 0), SUELO, Z.cola + empieza('cola', 1)],
      mide: [0.2, 0.24, 0.32],
      material: 'aluminio',
      aparte: [0, SUBE.cola, 0],
      turno: TURNOS.abajo,
      copias: {
        cuantas: [puestos, 1, filasDeCola],
        paso: [PASO.cola[0], 1, PASO.cola[1]],
        luces: luces(puestos * filasDeCola, enLaCola),
        edicion: ciclo,
      },
    },
    {
      id: 'z-cache-de-operaciones',
      pieza: 'z-cache',
      forma: 'caja',
      en: [AL_LADO + empieza('cache', 0), SUELO, 11.4 + empieza('cache', 1)],
      mide: [0.05, 0.3, 0.05],
      material: 'oro',
      aparte: [0, 0.8, 0],
      turno: TURNOS.abajo,
      copias: {
        cuantas: [aLoLargo, 1, aLoAncho],
        paso: [PASO.cache[0], 1, PASO.cache[1]],
        luces: new Uint8Array(aLoLargo * aLoAncho),
      },
    },
    ...[0, 1, 2].flatMap((cual) =>
      deAlLado(`z-agu-${cual}`, 'z-agus', 11 + cual * 2.1, Z.alu, 2, `AGU ${cual}`),
    ),
    ...deAlLado('z-bru', 'z-saltos', AL_LADO, 6.3, 4.4, 'saltos'),
  ];
}

const PROGRAMA_X = -7;
const MURETE_X = -0.2;
/** Lo que separa el murete, escrito encima. En dos letreros: el motor recorta los textos de más de 51 letras. */
const DEL_MURETE = [
  { id: 'murete-detras', x: -9.2, ancho: 12.4, texto: 'detrás, lo que ve un programa' },
  { id: 'murete-delante', x: 7, ancho: 17.6, texto: 'delante, lo que decide quien fabrica el chip' },
] as const;
const DEL_PROGRAMA: readonly Solido[] = [
  {
    id: 'tablero-del-programa',
    pieza: 'isa',
    forma: 'caja',
    en: [PROGRAMA_X, 0, -5.365],
    mide: [12.6, SUELO, 7.97],
    material: 'carton',
    impresos: [{ texto: 'x86-64', en: [0, 3.2], cuerpo: 0.84 }],
  },
  ...PROGRAMA.map(({ texto }, cual): Solido => ({
    id: `instruccion-${cual + 1}`,
    pieza: 'instrucciones',
    forma: 'caja',
    // En dos columnas: las cuatro primeras, a la izquierda.
    en: [PROGRAMA_X + (cual < 4 ? -3.05 : 3.05), SUELO, -8.5 + (cual % 4) * 1.55],
    mide: [6, 0.16, 1.35],
    material: 'papel',
    impresos: [{ texto: `${cual + 1}  ${texto}`, en: [0, 0], cuerpo: 0.535, letra: 'codigo' }],
  })),
  {
    id: 'murete',
    pieza: 'pared',
    forma: 'caja',
    en: [MURETE_X, 0, -0.65],
    mide: [33.6, 0.7, 0.9],
    material: 'vidrio',
  },
  ...DEL_MURETE.map(({ id, x, ancho, texto }): Solido => ({
    id,
    pieza: 'pared',
    forma: 'caja',
    en: [MURETE_X + x, 0.7, -0.65],
    mide: [ancho, 0.06, 0.8],
    material: 'papel',
    impresos: [{ texto, en: [0, 0], cuerpo: 0.62 }],
  })),
];

export function montaje({ ciclo }: Estado): Montaje {
  const [sencillo, zen] = SITIOS;
  return {
    metros: 0.01,
    pose: { mira: [-0.3, 0, 4.2], distancia: 66, grados: 0, altura: 60 },
    solidos: [
      ...DEL_PROGRAMA,
      ...registros(ciclo),
      ...contadores(ciclo),
      ...delSencillo(sencillo, ciclo),
      ...deZen4(zen, ciclo),
      ...bloques(sencillo, 'decodificador', 's-decodificador', ciclo),
      ...bloques(sencillo, 'alu', 's-alu', ciclo),
      ...bloques(zen, 'decodificador', 'z-decodificadores', ciclo),
      ...bloques(zen, 'alu', 'z-alus', ciclo),
      ...SITIOS.flatMap((sitio) => fichas(sitio, ciclo)),
    ],
  };
}
