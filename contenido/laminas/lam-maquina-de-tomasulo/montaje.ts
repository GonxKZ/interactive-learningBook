/**
 * La unidad de coma flotante del Model 91 sobre la mesa.
 *
 * Los números de las chapas son los del artículo de Tomasulo: 1 a 6 para los búferes de carga, 8 y 9 para las
 * estaciones de multiplicar y 10 a 12 para las de sumar. El bus llega a todo lo que pone o recoge valores, y cada uno
 * viaja por él al lado de una chapa con su número.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'la-suma-adelanta-a-la-division';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'la-suma-adelanta-a-la-division', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(['la-suma-adelanta-a-la-division'], recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

/** Los pasos en los que cambia algo de sitio. */
const PASO = {
  cargar: 0,
  dividir: 1,
  guardar: 2,
  otraCarga: 3,
  sumar: 4,
  llegan: 5,
  acabaLaSuma: 6,
  acabaLaDivision: 7,
} as const;

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.4;
const BUS_Z = 13;
const FILA = 1.7;

interface Casillero {
  readonly pieza: string;
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly etiquetas: readonly string[];
  readonly turno: number;
}

const zDe = ({ z, etiquetas }: Casillero, cual: number): number =>
  z + (cual - (etiquetas.length - 1) / 2) * FILA;

/** Una bandeja con un hueco por etiqueta, y el número de cada hueco impreso a su izquierda. */
const casillero = (cual: Casillero): readonly Solido[] => [
  {
    id: `bandeja-${cual.pieza}`,
    pieza: cual.pieza,
    forma: 'caja',
    en: [cual.x, 0, cual.z],
    mide: [cual.ancho, SUELO, cual.etiquetas.length * FILA + 0.8],
    material: 'silicio',
    tono: 0.1,
    aparte: [0, 1, 0],
    turno: cual.turno,
  },
  ...cual.etiquetas.map((texto, lugar): Solido => ({
    id: `hueco-${cual.pieza}-${texto}`,
    pieza: cual.pieza,
    forma: 'caja',
    en: [cual.x, SUELO, zDe(cual, lugar)],
    mide: [cual.ancho - 0.8, 0.25, FILA * 0.8],
    material: 'papel',
    tono: -0.15,
    aparte: [0, 1.8, 0],
    turno: cual.turno + 0.01 * lugar,
    impresos: [{ texto, en: [-(cual.ancho - 0.8) / 2 + 0.9, 0], cuerpo: 0.9, letra: 'codigo' }],
  })),
];

const CARGA: Casillero = {
  pieza: 'bufer-de-carga',
  x: -18,
  z: 0,
  ancho: 7,
  etiquetas: ['1', '2', '3', '4', '5', '6'],
  turno: 0.2,
};
const REGISTROS: Casillero = {
  pieza: 'registros',
  x: -7,
  z: -1.5,
  ancho: 9,
  etiquetas: ['F0', 'F2', 'F4', 'F6'],
  turno: 0.3,
};
const SUMAR: Casillero = {
  pieza: 'estaciones-de-suma',
  x: 5,
  z: -1.5,
  ancho: 9,
  etiquetas: ['10', '11', '12'],
  turno: 0.45,
};
const MULTIPLICAR: Casillero = {
  pieza: 'estaciones-de-multiplicar',
  x: 16.5,
  z: -1.5,
  ancho: 9,
  etiquetas: ['8', '9'],
  turno: 0.6,
};
const GUARDADO: Casillero = {
  pieza: 'bufer-de-guardado',
  x: 16.5,
  z: -11,
  ancho: 9,
  etiquetas: ['A', 'B', 'C'],
  turno: 0.75,
};

/** Por dónde pasa el cable del búfer de guardado, a la derecha de todo. */
const AL_MARGEN = 21.7;

const PROGRAMA = ['LD F0', 'DD F0', 'STD F0', 'LD F0', 'AD F0'];
const PILA = { x: -14, z: -11 };

const MAQUINA: readonly Solido[] = [
  ...[CARGA, REGISTROS, SUMAR, MULTIPLICAR, GUARDADO].flatMap(casillero),
  {
    id: 'bandeja-de-la-pila',
    pieza: 'pila',
    forma: 'caja',
    en: [PILA.x, 0, PILA.z],
    mide: [7.5, 0.2, 3],
    material: 'silicio',
    turno: 0,
  },
  {
    id: 'decodificador',
    pieza: 'decodificador',
    forma: 'caja',
    en: [-3, 0, PILA.z],
    mide: [6, 1.4, 4],
    material: 'laca',
    aparte: [0, 2, 0],
    turno: 0.1,
  },
  {
    // El primer operando de la estación 10, con sitio para el valor y para la etiqueta de quien lo traerá.
    id: 'sitio-del-operando',
    pieza: 'operando',
    forma: 'caja',
    en: [SUMAR.x + 1.2, SUELO + 0.25, zDe(SUMAR, 0)],
    mide: [4, 0.1, FILA * 0.7],
    material: 'carton',
    aparte: [0, 2.2, 0],
    turno: 0.47,
  },
  {
    id: 'sumador',
    pieza: 'sumador',
    forma: 'caja',
    en: [SUMAR.x, 0, 5],
    mide: [6, 2, 4],
    material: 'laca',
    tono: 0.3,
    aparte: [0, 2.4, 0],
    turno: 0.5,
    impresos: impreso('+', 2.4),
  },
  {
    id: 'multiplicador',
    pieza: 'multiplicador',
    forma: 'caja',
    en: [MULTIPLICAR.x, 0, 5],
    mide: [7.5, 2.6, 4],
    material: 'laca',
    tono: 0.3,
    aparte: [0, 2.8, 0],
    turno: 0.65,
    impresos: impreso('× ÷', 2.2),
  },
  {
    id: 'bus',
    pieza: 'bus',
    forma: 'caja',
    en: [0, 0, BUS_Z],
    mide: [44, 0.5, 1.8],
    material: 'cobre',
    aparte: [0, 0.8, 0],
    turno: 0.85,
  },
  {
    id: 'prioridad',
    pieza: 'prioridad',
    forma: 'caja',
    en: [20.5, 0.5, BUS_Z],
    mide: [2.6, 1.4, 2.6],
    material: 'laca',
    aparte: [0, 2.4, 0],
    turno: 0.9,
  },
];

const cable = (id: string, pieza: string, x: number, desde: number, hasta: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en: [x, 0, (desde + hasta) / 2],
  mide: [0.5, 0.3, hasta - desde],
  material: 'cobre',
  tono: -0.2,
  aparte: [0, 0.8, 0],
  turno: 0.87,
});

const bordeDe = ({ z, etiquetas }: Casillero): number => z + (etiquetas.length * FILA + 0.8) / 2;
const DELANTE_DEL_BUS = BUS_Z - 0.9;
const DERECHA_DEL_GUARDADO = GUARDADO.x + GUARDADO.ancho / 2;

/** Lo que une el bus con cada bandeja: sale de su esquina derecha. La de guardado pasa por fuera de las demás. */
const BAJADAS: readonly Solido[] = [
  ...[CARGA, REGISTROS, SUMAR, MULTIPLICAR].map((cual) =>
    cable(`bajada-${cual.pieza}`, 'bus', cual.x + cual.ancho / 2 - 0.4, bordeDe(cual), DELANTE_DEL_BUS),
  ),
  cable(`bajada-${GUARDADO.pieza}`, 'bus', AL_MARGEN, GUARDADO.z + 0.25, DELANTE_DEL_BUS),
  {
    id: 'codo-del-guardado',
    pieza: 'bus',
    forma: 'caja',
    en: [(DERECHA_DEL_GUARDADO + AL_MARGEN + 0.25) / 2, 0, GUARDADO.z],
    mide: [AL_MARGEN - DERECHA_DEL_GUARDADO + 0.25, 0.3, 0.5],
    material: 'cobre',
    tono: -0.2,
    aparte: [0, 0.8, 0],
    turno: 0.87,
  },
];

/** De las estaciones a su unidad y de la unidad al bus, por donde entran los operandos y sale el resultado. */
const UNIDADES: readonly Solido[] = [
  { cual: SUMAR, unidad: 'sumador' },
  { cual: MULTIPLICAR, unidad: 'multiplicador' },
].flatMap(({ cual, unidad }) => [
  cable(`entra-en-${unidad}`, unidad, cual.x, bordeDe(cual), 3),
  cable(`sale-de-${unidad}`, unidad, cual.x, 7, DELANTE_DEL_BUS),
]);

/** Las que quedan por salir. En cada uno de los cinco primeros pasos sale una y pasa por el decodificador. */
const pila = (ahora: number): readonly Solido[] =>
  PROGRAMA.map((texto, lugar): Solido => {
    const sale = ahora === lugar;
    return {
      id: `operacion-${String(lugar)}`,
      pieza: sale ? 'decodificador' : 'pila',
      forma: 'caja',
      en: sale ? [-3, 1.4, PILA.z] : [PILA.x, 0.2 + 0.35 * (PROGRAMA.length - 1 - lugar), PILA.z],
      mide: [6.5, 0.28, 2],
      material: 'papel',
      tono: lugar % 2 === 0 ? 0.1 : -0.1,
      aparte: [0, 0.6 * (PROGRAMA.length - lugar), 0],
      turno: 0.02 * lugar,
      impresos: impreso(texto, 0.95),
    };
  }).slice(Math.max(0, ahora));

/** Qué etiqueta hay en F0 después de cada paso. */
function etiquetaDeF0(ahora: number): string {
  if (ahora >= PASO.acabaLaSuma) return '';
  if (ahora >= PASO.sumar) return '10';
  if (ahora >= PASO.otraCarga) return '3';
  return ahora >= PASO.dividir ? '8' : ahora >= PASO.cargar ? '1' : '';
}

function chapa(id: string, pieza: string, texto: string, en: V3, luz?: number): Solido {
  return {
    id,
    pieza,
    forma: 'cilindro',
    en,
    mide: [1.5, 0.35, 1.5],
    material: 'oro',
    ...(luz === undefined ? {} : { luz }),
    aparte: [0, 3, 0],
    turno: 0.4,
    impresos: impreso(texto, 0.8),
  };
}

const enHueco = (cual: Casillero, lugar: number, aLaDerecha: number): V3 => [
  cual.x + aLaDerecha,
  SUELO + (cual === SUMAR ? 0.35 : 0.25),
  zDe(cual, lugar),
];

function f0(ahora: number): readonly Solido[] {
  const etiqueta = etiquetaDeF0(ahora);
  const ocupado = etiqueta !== '';
  const conValor = ahora >= PASO.acabaLaSuma;
  return [
    {
      id: 'f0-valor',
      pieza: 'f0',
      forma: 'caja',
      en: enHueco(REGISTROS, 0, 0.2),
      mide: [2.8, 0.35, FILA * 0.66],
      material: conValor ? 'dato' : 'papel',
      ...(conValor ? { luz: 1 } : {}),
      aparte: [0, 2.6, 0],
      turno: 0.34,
    },
    {
      id: 'f0-ocupado',
      pieza: 'ocupado',
      forma: 'esfera',
      en: enHueco(REGISTROS, 0, 2.2),
      mide: [0.8, 0.8, 0.8],
      material: ocupado ? 'dato' : 'papel',
      ...(ocupado ? { luz: 0.8 } : {}),
      aparte: [0, 2.8, 0],
      turno: 0.36,
    },
    {
      ...chapa('f0-etiqueta', 'etiqueta-f0', etiqueta, enHueco(REGISTROS, 0, 3.4)),
      material: ocupado ? 'oro' : 'papel',
    },
  ];
}

/** El punto del bus que queda debajo de la bandeja de los registros. */
const DELANTE_DE_F0 = REGISTROS.x;

/** Quién espera a quién: la chapa está en el hueco de quien espera, y su número dice de quién. */
function esperas(ahora: number): readonly Solido[] {
  const enElBus = (x: number): V3 => [x, 0.5, BUS_Z];
  const llegado = ahora >= PASO.llegan;
  return [
    ...(ahora >= PASO.dividir && ahora <= PASO.llegan
      ? [
          chapa(
            'espera-la-division',
            llegado ? 'bus' : 'estaciones-de-multiplicar',
            '1',
            llegado ? enElBus(-4) : enHueco(MULTIPLICAR, 0, 2),
          ),
        ]
      : []),
    ...(ahora >= PASO.sumar && ahora <= PASO.llegan
      ? [
          chapa(
            'espera-la-suma',
            llegado ? 'bus' : 'operando',
            '3',
            llegado ? enElBus(-1) : enHueco(SUMAR, 0, 2),
          ),
        ]
      : []),
    ...(ahora >= PASO.guardar
      ? [
          chapa(
            'espera-el-guardado',
            'bufer-de-guardado',
            '8',
            enHueco(GUARDADO, 0, 2),
            ahora >= PASO.acabaLaDivision ? 1 : undefined,
          ),
        ]
      : []),
    ...(ahora === PASO.acabaLaSuma
      ? [chapa('sale-la-suma', 'bus', '10', enElBus(DELANTE_DE_F0 + 2.2), 1)]
      : []),
    ...(ahora === PASO.acabaLaDivision
      ? [chapa('sale-la-division', 'bus', '8', enElBus(DELANTE_DE_F0 + 2.2), 1)]
      : []),
  ];
}

/** Un valor. Mientras no llega, su sitio está reservado y vacío. */
const dato = (id: string, pieza: string, en: V3, ha: 'llegado' | 'de-llegar' = 'llegado'): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [2, 0.5, 1.1],
  material: ha === 'llegado' ? 'dato' : 'papel',
  ...(ha === 'llegado' ? { luz: 1 } : {}),
  aparte: [0, 3.4, 0],
  turno: 0.55,
});

/** Los valores: vienen de la memoria, llegan a su estación y salen por el bus. */
function valores(ahora: number): readonly Solido[] {
  const llegado = ahora >= PASO.llegan;
  return [
    ...(ahora < PASO.acabaLaDivision
      ? [
          dato(
            'dividendo',
            llegado ? 'estaciones-de-multiplicar' : 'bufer-de-carga',
            llegado ? enHueco(MULTIPLICAR, 0, 0.6) : enHueco(CARGA, 0, 1.2),
            llegado ? 'llegado' : 'de-llegar',
          ),
        ]
      : []),
    ...(ahora >= PASO.otraCarga && ahora < PASO.acabaLaSuma
      ? [
          dato(
            'sumando',
            llegado ? 'operando' : 'bufer-de-carga',
            llegado ? enHueco(SUMAR, 0, 0.6) : enHueco(CARGA, 2, 1.2),
            llegado ? 'llegado' : 'de-llegar',
          ),
        ]
      : []),
    ...(ahora === PASO.acabaLaSuma ? [dato('suma', 'bus', [DELANTE_DE_F0, 0.5, BUS_Z])] : []),
    ...(ahora >= PASO.acabaLaDivision
      ? [
          // En el bus se ve pasar por delante de F0, y en el búfer de guardado, ya recogido.
          dato('cociente-en-el-bus', 'bus', [DELANTE_DE_F0, 0.5, BUS_Z]),
          dato('cociente', 'bufer-de-guardado', enHueco(GUARDADO, 0, -0.2)),
        ]
      : []),
  ];
}

/** En reposo se ve la máquina antes de que salga la primera operación. */
const instante = ({ paso }: Estado): number => paso ?? -1;

/** Entera en la pieza de la que se habla, y un rastro en las que ya se han recorrido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.7 : 0.1]));
}

export function montaje(estado: Estado): Montaje {
  const ahora = instante(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: Math.max(cuanta, solido.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [1.8, 0.5, 0.5], distancia: 92, grados: -14, altura: 52 },
    solidos: [
      ...MAQUINA,
      ...BAJADAS,
      ...UNIDADES,
      ...pila(ahora),
      ...f0(ahora),
      ...esperas(ahora),
      ...(ahora >= PASO.cargar ? valores(ahora) : []),
    ].map(conLuz),
  };
}
