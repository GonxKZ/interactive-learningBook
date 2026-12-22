/**
 * El mismo programa en dos núcleos, a los dos lados de un tabique de vidrio.
 *
 * Detrás está lo que ve el programa: sus ocho instrucciones y dieciséis registros por cada núcleo. Delante, lo que no
 * ve. Las casillas, los puestos de la cola y las operaciones de la caché están todos, uno a uno. Cada instrucción
 * tiene una ficha en cada núcleo, y la ficha va del montón al decodificador, a la ALU y al vidrio.
 */
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { acabadas, casillasEnUso, planificar, PROGRAMA, SENCILLO, TRAS, ZEN_4 } from './nucleos.ts';
import type { Nucleo, Viaje } from './nucleos.ts';

export interface Estado {
  readonly ciclo: number;
}

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'dos-ritmos': [0, 1, 2, 3, 6, 10].map((ciclo) => ({ ciclo })),
  'muchas-casillas': [0, 0, 2, 6].map((ciclo) => ({ ciclo })),
};

/* ---- Medidas, en centímetros de papel. El tabique está en z = 0: detrás, la ISA; delante, los núcleos ---- */

const SUELO = 0.2;
const FICHA: V3 = [1.05, 0.34, 1.05];
const TURNOS = { arriba: 0, medio: 0.35, abajo: 0.7, tabique: 1 } as const;

interface Sitio {
  readonly letra: 's' | 'z';
  readonly nucleo: Nucleo;
  readonly viajes: readonly Viaje[];
  readonly x: number;
  readonly ancho: number;
  /** Dónde están, en x, los decodificadores y las ALU. */
  readonly bocas: readonly number[];
}
const SITIOS: readonly [sencillo: Sitio, zen: Sitio] = [
  { letra: 's', nucleo: SENCILLO, viajes: planificar(SENCILLO), x: -14, ancho: 12, bocas: [0] },
  { letra: 'z', nucleo: ZEN_4, viajes: planificar(ZEN_4), x: 6, ancho: 24, bocas: [-6, -2, 2, 6] },
];
const Z = { decodificador: 13.2, cola: 10.6, casillas: 6.9, alu: 2.6, monton: 17 } as const;

/** Lo que hay del lado del programa, para un núcleo: sus registros y su cuenta de ciclos. */
function loQueSeVe({ letra, viajes, x }: Sitio, ciclo: number): readonly Solido[] {
  const [ahora, antes] = [acabadas(viajes, ciclo), acabadas(viajes, ciclo - 1)];
  const final = viajes.at(-1)?.acaba ?? 0;
  return [
    {
      id: `${letra}-tablero-de-registros`,
      pieza: 'isa',
      forma: 'caja',
      en: [x, 0, -5.2],
      mide: [11.6, SUELO, 6.6],
      material: 'carton',
    },
    ...Array.from({ length: 16 }, (_, cual): Solido => {
      const valor = TRAS[ahora]?.[cual] ?? 0n;
      return {
        id: `${letra}-registro-${cual}`,
        pieza: 'registros-visibles',
        forma: 'caja',
        en: [x + ((cual % 4) - 1.5) * 2.8, SUELO, -7.6 + Math.floor(cual / 4) * 1.6],
        mide: [2.6, 0.3, 1.4],
        material: 'cobre',
        luz: valor === (TRAS[antes]?.[cual] ?? 0n) ? 0 : 1,
        aparte: [0, 2.4, 0],
        turno: TURNOS.arriba,
        impresos: [
          { texto: registro64(cual), en: [-0.75, 0], cuerpo: 0.46, letra: 'codigo' },
          {
            // `rsp` empieza con una dirección de la pila, que no cabe.
            texto: valor < 1000n ? String(valor) : 'pila',
            en: [0.6, 0],
            cuerpo: 0.56,
            tinta: 'acento',
            letra: 'codigo',
          },
        ],
      };
    }),
    {
      id: `${letra}-ciclos`,
      pieza: 'ciclos',
      forma: 'caja',
      en: [x, 0, -10],
      mide: [7.6, 0.5, 1.5],
      material: 'electrodo',
      luz: ciclo >= final ? 1 : 0,
      impresos: [
        {
          texto: ciclo >= final ? `ha terminado en ${final}` : `ciclo ${ciclo}`,
          en: [0, 0],
          cuerpo: 0.6,
          tinta: 'claro',
        },
      ],
    },
  ];
}

/** Dónde está la ficha de una instrucción en ese ciclo. */
function dondeVa({ letra, x, bocas, viajes, nucleo }: Sitio, cual: number, ciclo: number): V3 {
  const viaje = viajes[cual];
  if (viaje === undefined || ciclo < viaje.entra) return [x + (cual - 3.5) * 1.25, 0, Z.monton];
  if (ciclo >= viaje.acaba) return [x + (cual - 3.5) * 1.25, 0, 0.55];
  if (ciclo === viaje.entra) return [x + (bocas[cual % nucleo.ancho] ?? 0), SUELO + 0.8, Z.decodificador];
  if (ciclo === viaje.calcula) return [x + (bocas[viaje.alu] ?? 0), SUELO + 1, Z.alu];
  // Espera en su puesto de la cola. El sencillo no tiene, así que se queda a mitad de camino.
  return letra === 'z'
    ? [x - 11 + 1.2 * cual + 0.6, SUELO + 0.5, Z.cola]
    : [x + (cual - 3.5) * 1.25, SUELO, Z.cola];
}

const fichas = (sitio: Sitio, ciclo: number): readonly Solido[] =>
  PROGRAMA.map((_, cual): Solido => {
    const viaje = sitio.viajes[cual];
    const dentro = viaje !== undefined && ciclo >= viaje.entra && ciclo < viaje.acaba;
    return {
      id: `${sitio.letra}-ficha-${cual + 1}`,
      pieza: 'instrucciones',
      forma: 'caja',
      en: dondeVa(sitio, cual, ciclo),
      mide: FICHA,
      material: 'dato',
      luz: dentro ? 1 : 0,
      impresos: [{ texto: String(cual + 1), en: [0, 0], cuerpo: 0.66, letra: 'codigo' }],
    };
  });

/** Los bloques que se repiten: decodificadores y ALU, uno por boca. */
function bloques(
  { letra, x, bocas, viajes, nucleo }: Sitio,
  que: 'decodificador' | 'alu',
  pieza: string,
  ciclo: number,
): readonly Solido[] {
  return bocas.map((boca, cual): Solido => {
    const trabaja = viajes.some((viaje, puesto) =>
      que === 'alu'
        ? viaje.calcula === ciclo && viaje.alu === cual
        : viaje.entra === ciclo && puesto % nucleo.ancho === cual,
    );
    return {
      id: `${letra}-${que}-${cual}`,
      pieza,
      forma: 'caja',
      en: [x + boca, SUELO, Z[que]],
      mide: [3.2, que === 'alu' ? 1 : 0.8, 2],
      material: que === 'alu' ? 'silicio' : 'tungsteno',
      luz: trabaja ? 1 : 0,
      aparte: [0, que === 'alu' ? 3 : 1.6, 0],
      turno: que === 'alu' ? TURNOS.arriba : TURNOS.medio,
      impresos: [
        {
          texto: que === 'alu' ? `ALU ${cual}` : 'descifra',
          en: [0, 0.74],
          cuerpo: 0.42,
          tinta: 'claro',
        },
      ],
    };
  });
}

const luces = (cuantas: number, encendidas: ReadonlySet<number>): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, cual) => (encendidas.has(cual) ? 255 : 0));

/** Lo que solo tiene el sencillo: dieciséis casillas, y ninguna de sobra. */
function delSencillo({ x, ancho, viajes, nucleo }: Sitio, ciclo: number): readonly Solido[] {
  return [
    {
      id: 's-base',
      pieza: 'sencillo',
      forma: 'caja',
      en: [x, 0, 8.4],
      mide: [ancho, SUELO, 14.4],
      material: 'ceramica',
      impresos: [{ texto: 'Un núcleo sencillo', en: [0, 6.6], cuerpo: 0.7 }],
    },
    {
      id: 's-casillas',
      pieza: 's-registros',
      forma: 'caja',
      en: [x - 3.85, SUELO, Z.casillas - 0.55],
      mide: [0.9, 0.4, 0.9],
      material: 'cobre',
      aparte: [0, 1.6, 0],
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
export const CUANTO = { casillas: [32, 7], cola: [80, 4], cache: [96, 72] } as const;

function deZen4({ x, ancho, viajes, nucleo }: Sitio, ciclo: number): readonly Solido[] {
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
      en: [x + 5, 0, 8.4],
      mide: [ancho + 10, SUELO, 14.4],
      material: 'ceramica',
      impresos: [{ texto: 'Zen 4', en: [-5, 6.6], cuerpo: 0.7 }],
    },
    {
      id: 'z-casillas',
      pieza: 'z-registros',
      forma: 'caja',
      en: [x - ((porFila - 1) * 0.7) / 2, SUELO, Z.casillas - ((filas - 1) * 0.6) / 2],
      mide: [0.58, 0.4, 0.48],
      material: 'cobre',
      aparte: [0, 2.2, 0],
      turno: TURNOS.medio,
      copias: {
        cuantas: [porFila, 1, filas],
        paso: [0.7, 1, 0.6],
        luces: luces(porFila * filas, casillasEnUso(nucleo, viajes, ciclo)),
        edicion: ciclo,
      },
    },
    {
      id: 'z-cola',
      pieza: 'z-cola',
      forma: 'caja',
      en: [x - ((puestos - 1) * 0.29) / 2, SUELO, Z.cola - ((filasDeCola - 1) * 0.42) / 2],
      mide: [0.22, 0.24, 0.34],
      material: 'aluminio',
      aparte: [0, 1.2, 0],
      turno: TURNOS.abajo,
      copias: {
        cuantas: [puestos, 1, filasDeCola],
        paso: [0.29, 1, 0.42],
        luces: luces(puestos * filasDeCola, enLaCola),
        edicion: ciclo,
      },
    },
    {
      id: 'z-cache-de-operaciones',
      pieza: 'z-cache',
      forma: 'caja',
      en: [x + 13.2, SUELO, 8.9],
      mide: [0.06, 0.3, 0.06],
      material: 'oro',
      aparte: [2.4, 0.8, 0],
      turno: TURNOS.abajo,
      copias: {
        cuantas: [aLoLargo, 1, aLoAncho],
        paso: [0.09, 1, 0.09],
        luces: new Uint8Array(aLoLargo * aLoAncho),
      },
    },
    ...Array.from({ length: 3 }, (_, cual): Solido => ({
      id: `z-agu-${cual}`,
      pieza: 'z-agus',
      forma: 'caja',
      en: [x + 14 + cual * 2.8, SUELO, Z.alu],
      mide: [2.4, 0.8, 1.8],
      material: 'silicio',
      tono: 0.3,
      aparte: [1.2, 2.4, 0],
      turno: TURNOS.arriba,
      impresos: [{ texto: `AGU ${cual}`, en: [0, 0], cuerpo: 0.42, tinta: 'claro' }],
    })),
    {
      id: 'z-bru',
      pieza: 'z-saltos',
      forma: 'caja',
      en: [x + 16.8, SUELO, Z.casillas],
      mide: [4.4, 0.8, 1.8],
      material: 'silicio',
      tono: -0.3,
      aparte: [1.2, 2.4, 0],
      turno: TURNOS.arriba,
      impresos: [{ texto: 'saltos', en: [0, 0], cuerpo: 0.42, tinta: 'claro' }],
    },
  ];
}

const DEL_PROGRAMA: readonly Solido[] = [
  {
    id: 'tablero-del-programa',
    pieza: 'isa',
    forma: 'caja',
    en: [-4, 0, -14.6],
    mide: [32, SUELO, 6],
    material: 'carton',
    impresos: [{ texto: 'x86-64', en: [0, 2.3], cuerpo: 0.7 }],
  },
  ...PROGRAMA.map(({ texto }, cual): Solido => ({
    id: `instruccion-${cual + 1}`,
    pieza: 'instrucciones',
    forma: 'caja',
    en: [-15.6 + (cual % 4) * 7.7, SUELO, -16.4 + Math.floor(cual / 4) * 1.7],
    mide: [7.3, 0.16, 1.4],
    material: 'papel',
    impresos: [{ texto: `${cual + 1}  ${texto}`, en: [0, 0], cuerpo: 0.52, letra: 'codigo' }],
  })),
  {
    id: 'tabique',
    pieza: 'pared',
    forma: 'caja',
    en: [2, 0, -0.6],
    mide: [46, 5, 0.12],
    material: 'vidrio',
    aparte: [0, 7, 0],
    turno: TURNOS.tabique,
  },
];

export function montaje({ ciclo }: Estado): Montaje {
  const [sencillo, zen] = SITIOS;
  return {
    metros: 0.01,
    pose: { mira: [2, 0, 1.5], distancia: 62, grados: 0, altura: 58 },
    solidos: [
      ...DEL_PROGRAMA,
      ...SITIOS.flatMap((sitio) => loQueSeVe(sitio, ciclo)),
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
