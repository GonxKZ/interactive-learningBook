/**
 * La variante 1 de Spectre sobre la mesa.
 *
 * A la izquierda, la memoria de la víctima: una tira de fichas con `array1`, y más allá el secreto. En el centro,
 * el núcleo. Delante, las 256 casillas de `array2`, una por cada valor de un byte. La que se ha traído a la caché
 * se levanta y se queda levantada cuando todo lo demás vuelve a su sitio. A la derecha está quien mide.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

const RECORRIDOS = ['cuatro-tiempos', 'que-ve-cada-uno'] as const;

export interface Estado {
  readonly recorrido: (typeof RECORRIDOS)[number];
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'cuatro-tiempos', paso: null };

export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

/** Los pasos de «cuatro-tiempos» en los que cambia algo de sitio. */
const PASO = { leer: 4, traer: 5, tirar: 6, medir: 7 } as const;

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.4;

/** El byte secreto del ejemplo, y con él la casilla que se delata. */
const SECRETO = 65;

const ATRAS = -11;
const FICHA = 1.5;
const DATOS = 8;
const PRIMERA = -20;
/** Entre el final de `array1` y el secreto hay otras cosas de la víctima. */
const HASTA_EL_SECRETO = 14;
const sitioDelSecreto = PRIMERA + HASTA_EL_SECRETO * FICHA;

const VICTIMA: readonly Solido[] = [
  {
    id: 'memoria-de-la-victima',
    pieza: 'victima',
    forma: 'caja',
    en: [-7.5, 0, ATRAS],
    mide: [29, SUELO, 7],
    material: 'carton',
    turno: 0,
  },
  {
    id: 'array1',
    pieza: 'array1',
    forma: 'caja',
    en: [PRIMERA, SUELO, ATRAS + 1.6],
    mide: [FICHA * 0.86, 0.7, 2.2],
    material: 'papel',
    copias: { cuantas: [DATOS, 1, 1], paso: [FICHA, 0, 0] },
    aparte: [0, 2, 0],
    turno: 0.1,
  },
  {
    id: 'lo-demas',
    pieza: 'victima',
    forma: 'caja',
    en: [PRIMERA + DATOS * FICHA, SUELO, ATRAS + 1.6],
    mide: [FICHA * 0.86, 0.35, 2.2],
    material: 'carton',
    tono: -0.3,
    copias: { cuantas: [HASTA_EL_SECRETO - DATOS, 1, 1], paso: [FICHA, 0, 0] },
    aparte: [0, 1, 0],
    turno: 0.1,
  },
  {
    id: 'limite',
    pieza: 'limite',
    forma: 'caja',
    en: [-16.5, SUELO, ATRAS - 1.9],
    mide: [8.4, 0.6, 1.8],
    material: 'papel',
    tono: -0.2,
    aparte: [0, 3, 0],
    turno: 0.15,
    impresos: impreso('array1_size', 1.12),
  },
  {
    id: 'comprobacion',
    pieza: 'comprobacion',
    forma: 'caja',
    en: [-3.5, SUELO, ATRAS - 1.9],
    mide: [14.5, 0.6, 1.8],
    material: 'papel',
    tono: 0.2,
    aparte: [0, 4, 0],
    turno: 0.2,
    impresos: impreso('if (x < array1_size)', 1.12),
  },
];

const CENTRO = 0;
const NUCLEO: readonly Solido[] = [
  {
    id: 'dado',
    pieza: 'nucleo',
    forma: 'caja',
    en: [-7.5, 0, CENTRO],
    mide: [29, SUELO, 6.5],
    material: 'silicio',
    tono: -0.2,
    turno: 0.3,
  },
  {
    id: 'predictor',
    pieza: 'predictor',
    forma: 'caja',
    en: [-17, SUELO, CENTRO],
    mide: [7, 1.2, 4.2],
    material: 'silicio',
    tono: 0.5,
    aparte: [0, 2.4, 0],
    turno: 0.35,
    impresos: impreso('sí, sí, sí', 1.1),
  },
  {
    id: 'mesa-de-trabajo',
    pieza: 'transitorias',
    forma: 'caja',
    en: [-7.5, SUELO, CENTRO],
    mide: [9.6, 0.3, 4.8],
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 3.2, 0],
    turno: 0.4,
  },
  {
    id: 'retiro',
    pieza: 'retiro',
    forma: 'vaso',
    en: [2.6, SUELO, CENTRO],
    mide: [6, 2, 4.2],
    pared: 0.25,
    material: 'cobre',
    aparte: [0, 4, 0],
    turno: 0.45,
  },
];

const LADO = 16;
const PASO_DE_CASILLA = 1.32;
const TABLERO = { x: -7.5, z: 14.5 };
const sitioDeCasilla = (numero: number): readonly [x: number, z: number] => [
  TABLERO.x + ((numero % LADO) - (LADO - 1) / 2) * PASO_DE_CASILLA,
  TABLERO.z + (Math.floor(numero / LADO) - (LADO - 1) / 2) * PASO_DE_CASILLA * 0.7,
];
const [PRIMERA_X, PRIMERA_Z] = sitioDeCasilla(0);

const ARRAY2: readonly Solido[] = [
  {
    id: 'bandeja-de-array2',
    pieza: 'array2',
    forma: 'caja',
    en: [TABLERO.x, 0, TABLERO.z],
    mide: [LADO * PASO_DE_CASILLA + 1, SUELO, LADO * PASO_DE_CASILLA * 0.7 + 1],
    material: 'carton',
    turno: 0.55,
  },
  {
    id: 'casillas',
    pieza: 'array2',
    forma: 'caja',
    en: [PRIMERA_X, SUELO, PRIMERA_Z],
    mide: [PASO_DE_CASILLA * 0.8, 0.3, PASO_DE_CASILLA * 0.52],
    material: 'papel',
    copias: {
      cuantas: [LADO, 1, LADO],
      paso: [PASO_DE_CASILLA, 0, PASO_DE_CASILLA * 0.7],
      menos: [SECRETO % LADO, 0, Math.floor(SECRETO / LADO)],
    },
    aparte: [0, 1.6, 0],
    turno: 0.6,
  },
];

const FUERA = 15;
const CACHE_Z = 10;
const QUIEN_MIDE: readonly Solido[] = [
  {
    id: 'cache',
    pieza: 'cache',
    forma: 'caja',
    en: [FUERA, 0, CACHE_Z],
    mide: [11, 0.9, 7],
    material: 'silicio',
    tono: 0.1,
    aparte: [0, 1, 0],
    turno: 0.7,
  },
  {
    id: 'huecos',
    pieza: 'cache',
    forma: 'caja',
    en: [FUERA - 3.5 * 1.25, 0.9, CACHE_Z - 1.5 * 1.5],
    mide: [1, 0.12, 1.2],
    material: 'cobre',
    copias: { cuantas: [8, 1, 4], paso: [1.25, 0, 1.5] },
    aparte: [0, 1.6, 0],
    turno: 0.75,
  },
  {
    id: 'atacante',
    pieza: 'atacante',
    forma: 'caja',
    en: [FUERA, 0, -5],
    mide: [11, SUELO, 9],
    material: 'papel',
    tono: -0.4,
    turno: 0.85,
  },
  {
    id: 'esfera-del-reloj',
    pieza: 'reloj',
    forma: 'cilindro',
    en: [FUERA, SUELO, -5],
    mide: [7, 0.7, 7],
    material: 'laca',
    aparte: [0, 3, 0],
    turno: 0.9,
  },
];

/** Dónde está el recorrido. En reposo, y en el otro recorrido, se ve la escena ya terminada. */
const instante = ({ recorrido, paso }: Estado): number =>
  recorrido === 'cuatro-tiempos' && paso !== null ? paso : PASO.medir;

/** El byte: se queda en su sitio, y una copia suya pasa por el núcleo y se tira. */
function secreto(ahora: number): readonly Solido[] {
  const original: Solido = {
    id: 'secreto',
    pieza: 'secreto',
    forma: 'caja',
    en: [sitioDelSecreto, SUELO, ATRAS + 1.6],
    mide: [FICHA * 1.1, 1, 2.2],
    material: 'dato',
    luz: 0.6,
    aparte: [0, 3, 0],
    turno: 0.25,
    impresos: impreso(String(SECRETO), 1),
  };
  if (ahora < PASO.leer) return [original];
  const tirada = ahora >= PASO.tirar;
  return [
    original,
    {
      id: 'copia-del-secreto',
      pieza: 'transitorias',
      forma: 'caja',
      en: tirada ? [2.6, SUELO + 0.3, CENTRO] : [-7.5, SUELO + 0.3, CENTRO],
      mide: [2.4, 0.5, 1.8],
      material: tirada ? 'carton' : 'dato',
      ...(tirada ? {} : { luz: 1 }),
      aparte: [0, 4.4, 0],
      turno: 0.42,
      impresos: impreso(String(SECRETO), 1),
    },
  ];
}

/** La casilla que se delata. Viaja a la caché cuando se lee y ya no vuelve. */
function casilla(ahora: number): Solido {
  const [x, z] = sitioDeCasilla(SECRETO);
  const traida = ahora >= PASO.traer;
  return {
    id: 'casilla-delatora',
    pieza: 'array2',
    forma: 'caja',
    en: traida ? [FUERA - 3.5 * 1.25 + 3 * 1.25, 1.02, CACHE_Z - 0.75] : [x, SUELO, z],
    mide: traida ? [2, 0.9, 1.5] : [PASO_DE_CASILLA * 0.8, 0.3, PASO_DE_CASILLA * 0.52],
    material: 'papel',
    ...(traida ? { luz: 1, impresos: impreso(String(SECRETO), 0.9) } : {}),
    aparte: [0, traida ? 3 : 1.6, 0],
    turno: 0.8,
  };
}

/** Hacia dónde apunta la aguja, en grados. La lectura rápida la mueve menos de un cuarto de vuelta. */
const AGUJA = { quieta: 0, rapida: -70 } as const;

const aguja = (ahora: number): Solido => ({
  id: 'aguja',
  pieza: 'reloj',
  forma: 'caja',
  en: [FUERA, SUELO + 0.7, -5],
  mide: [0.35, 0.25, 5.4],
  giro: [0, ahora >= PASO.medir ? AGUJA.rapida : AGUJA.quieta, 0],
  material: 'cobre',
  aparte: [0, 4, 0],
  turno: 0.95,
});

/** Los hilos solo están mientras dura lo que cuentan. */
function hilos(ahora: number): readonly Solido[] {
  const adelantado: Solido = {
    id: 'hilo-del-byte',
    pieza: 'transitorias',
    forma: 'hilo',
    en: [sitioDelSecreto, SUELO + 1, ATRAS + 2.6],
    hasta: [-7.5, SUELO + 0.8, CENTRO],
    radio: 0.09,
    arco: 2.5,
    material: 'papel',
    luz: 0.5,
  };
  const [x, z] = sitioDeCasilla(SECRETO);
  const traido: Solido = {
    id: 'hilo-de-la-linea',
    pieza: 'cache',
    forma: 'hilo',
    en: [x, SUELO + 0.3, z],
    hasta: [FUERA - 0.6, 1.9, CACHE_Z - 0.75],
    radio: 0.09,
    arco: 3.5,
    material: 'papel',
    luz: 0.5,
  };
  return [
    ...(ahora >= PASO.leer && ahora < PASO.tirar ? [adelantado] : []),
    ...(ahora >= PASO.traer ? [traido] : []),
  ];
}

const QUIETOS: readonly Solido[] = [...VICTIMA, ...NUCLEO, ...ARRAY2, ...QUIEN_MIDE];

/** Entera en la pieza de la que se habla, y un rastro en las que ya se han recorrido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = pasosDe(lamina, recorrido);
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
    pose: { mira: [-1, 0, 3.5], distancia: 98, grados: -14, altura: 52 },
    solidos: [...QUIETOS, ...secreto(ahora), casilla(ahora), aguja(ahora), ...hilos(ahora)].map(conLuz),
  };
}
