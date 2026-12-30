/**
 * El proceso `hola`, en dos alturas.
 *
 * Arriba y al fondo, lo que el programa toca por su cuenta: su memoria, con las direcciones bajas a la izquierda, y el
 * trozo de silicio con sus registros. Abajo y delante, lo que apunta el núcleo, tapado por un cristal. Se ve, y no se
 * puede meter la mano. El archivo queda fuera del cristal, porque está en el disco.
 *
 * La palabra es lo único que brilla. En el primer recorrido va del programa al archivo, y en el segundo se copia con
 * todo lo demás. Las copias que hace `fork` aparecen encima de su original.
 *
 * Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: string;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'el-viaje-de-la-palabra', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  ),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

const impreso = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'codigo' },
];

const ALTO = 7;
const FONDO = -9;
const SUELO = ALTO + 0.4;
const DELANTE = 8;
const EN_LA_FICHA = 0.4;

/** En qué paso de cada recorrido se está, o `null` si es otro el recorrido. */
const pasoDe = ({ recorrido, paso }: Estado, cual: string): number | null =>
  recorrido === cual ? paso : null;
const haLlegadoA = (paso: number | null, cual: number): boolean => paso !== null && paso >= cual;

const BUFER: V3 = [-9, SUELO + 0.2, FONDO];
const REGISTROS: V3 = [18, ALTO, FONDO];

function arriba(programa: string): readonly Solido[] {
  return [
    {
      id: 'escalon',
      pieza: 'memoria',
      forma: 'caja',
      en: [-4.5, 0, FONDO],
      mide: [35, ALTO, 12],
      material: 'carton',
      tono: -0.2,
      turno: 0,
    },
    {
      id: 'memoria',
      pieza: 'memoria',
      forma: 'caja',
      en: [-4.5, ALTO, FONDO],
      mide: [34, 0.4, 11],
      material: 'papel',
      aparte: [0, 1, 0],
      turno: 0.02,
    },
    {
      id: 'instrucciones',
      pieza: 'memoria/instrucciones',
      forma: 'caja',
      en: [-18, SUELO, FONDO],
      mide: [5.4, 0.5, 9],
      material: 'papel',
      tono: 0.3,
      aparte: [0, 3, 0],
      turno: 0.05,
      impresos: impreso(programa, 1, [0, -2.8]),
    },
    {
      id: 'monton',
      pieza: 'memoria/monton',
      forma: 'vaso',
      en: [-9, SUELO, FONDO],
      mide: [9, 1.4, 9],
      pared: 0.2,
      material: 'carton',
      tono: 0.2,
      aparte: [0, 3, 0],
      turno: 0.1,
    },
    {
      id: 'bufer',
      pieza: 'memoria/monton/bufer',
      forma: 'vaso',
      en: BUFER,
      mide: [7, 1, 4],
      pared: 0.15,
      material: 'resina',
      aparte: [0, 6, 0],
      turno: 0.13,
    },
    {
      id: 'biblioteca',
      pieza: 'memoria/biblioteca',
      forma: 'caja',
      en: [0.6, SUELO, FONDO],
      mide: [7, 2.4, 9],
      material: 'resina',
      tono: -0.3,
      aparte: [0, 3, 0],
      turno: 0.16,
      impresos: impreso('libc', 1.4),
    },
    {
      id: 'pila',
      pieza: 'memoria/pila',
      forma: 'caja',
      en: [7.2, SUELO, FONDO],
      mide: [0.3, 2.6, 8],
      material: 'papel',
      tono: -0.2,
      copias: { cuantas: [5, 1, 1], paso: [1, 0, 0] },
      aparte: [0, 3, 0],
      turno: 0.2,
    },
    {
      id: 'procesador',
      pieza: 'registros',
      forma: 'caja',
      en: [REGISTROS[0], 0, REGISTROS[2]],
      mide: [8, ALTO, 10],
      material: 'silicio',
      aparte: [3, 0, 0],
      turno: 0.25,
    },
    {
      id: 'siguiente',
      pieza: 'registros/siguiente',
      forma: 'caja',
      en: [REGISTROS[0], ALTO, FONDO - 2.4],
      mide: [6, 0.8, 3],
      material: 'silicio',
      tono: 0.5,
      aparte: [3, 2.4, 0],
      turno: 0.28,
      impresos: impreso('rip', 1.1),
    },
    {
      id: 'cima',
      pieza: 'registros/cima',
      forma: 'caja',
      en: [REGISTROS[0], ALTO, FONDO + 2.4],
      mide: [6, 0.8, 3],
      material: 'silicio',
      tono: 0.5,
      aparte: [3, 3.6, 0],
      turno: 0.3,
      impresos: impreso('rsp', 1.1),
    },
    {
      id: 'hilo-de-la-siguiente',
      pieza: 'registros/siguiente',
      forma: 'hilo',
      en: [REGISTROS[0] - 3, ALTO + 0.6, FONDO - 2.4],
      hasta: [-17, SUELO + 0.5, FONDO - 3],
      radio: 0.08,
      arco: 5,
      material: 'papel',
      turno: 0.28,
    },
    {
      id: 'hilo-de-la-cima',
      pieza: 'registros/cima',
      forma: 'hilo',
      en: [REGISTROS[0] - 3, ALTO + 0.6, FONDO + 2.4],
      hasta: [7.2, SUELO + 2.6, FONDO + 2],
      radio: 0.08,
      arco: 1.6,
      material: 'papel',
      turno: 0.3,
    },
  ];
}

const CARTAS = [
  { pieza: 'numero', texto: 'PID' },
  { pieza: 'padre', texto: 'padre' },
  { pieza: 'estado', texto: 'R' },
  { pieza: 'registros-guardados', texto: 'regs' },
  { pieza: 'tablas', texto: 'tablas' },
  { pieza: 'dueno', texto: 'uid' },
  { pieza: 'limites', texto: 'max' },
  { pieza: 'senales', texto: 'SIG' },
  { pieza: 'carpeta', texto: '/' },
] as const;
const POR_FILA = 5;
const sitioDeLaCarta = (lugar: number): V3 => [
  -18.6 + (lugar % POR_FILA) * 4.4,
  EN_LA_FICHA,
  DELANTE - 2.6 + Math.floor(lugar / POR_FILA) * 5.4,
];
/** La décima casilla queda libre a la derecha de la carpeta. */
const DESCRIPTORES: V3 = [5.4, EN_LA_FICHA, DELANTE];
const filaDelDescriptor = (numero: number): V3 => [
  DESCRIPTORES[0],
  EN_LA_FICHA + 0.4,
  DELANTE - 3 + numero * 3,
];

const TERMINAL: V3 = [14.4, 0, DELANTE - 3.4];
const ABIERTO: V3 = [14.4, 0, DELANTE + 2.6];
const POSICION: V3 = [ABIERTO[0], 0.8, ABIERTO[2]];
const ARCHIVO: V3 = [24.5, 0, DELANTE + 2.6];

const hiloDelDescriptor = (id: string, numero: number, subida: number, hasta: V3, arco: number): Solido => ({
  id,
  pieza: `ficha/descriptores/${numero}`,
  forma: 'hilo',
  en: [DESCRIPTORES[0] + 2.8, filaDelDescriptor(numero)[1] + 0.3 + subida, filaDelDescriptor(numero)[2]],
  hasta: [hasta[0] - 3, 0.8, hasta[2]],
  radio: 0.1,
  arco,
  material: 'cobre',
  turno: 0.62,
});

function abajo(estado: Estado): readonly Solido[] {
  const { posicion, lineas } = loEscrito(estado);
  const sinManejadores = haLlegadoA(pasoDe(estado, 'lo-que-tira-exec'), 2);
  return [
    {
      id: 'cristal',
      pieza: 'frontera',
      forma: 'caja',
      en: [-1.6, 3.6, DELANTE],
      mide: [42, 0.35, 13],
      material: 'vidrio',
      aparte: [0, 3, 6],
      turno: 0.35,
    },
    {
      id: 'ficha',
      pieza: 'ficha',
      forma: 'caja',
      en: [-6, 0, DELANTE],
      mide: [31, EN_LA_FICHA, 12],
      material: 'carton',
      turno: 0.4,
    },
    ...CARTAS.map(({ pieza, texto }, lugar): Solido => ({
      id: `ficha-${pieza}`,
      pieza: `ficha/${pieza}`,
      forma: 'caja',
      en: sitioDeLaCarta(lugar),
      mide: [3.9, 0.45, 4.6],
      material: 'papel',
      tono: lugar % 2 === 0 ? 0.25 : -0.05,
      aparte: [0, 1.2 + (lugar % POR_FILA) * 0.6, lugar < POR_FILA ? 0 : 3],
      turno: 0.45 + lugar * 0.015,
      impresos: impreso(pieza === 'senales' && sinManejadores ? 'nada' : texto, 0.9),
    })),
    {
      id: 'tabla',
      pieza: 'ficha/descriptores',
      forma: 'caja',
      en: DESCRIPTORES,
      mide: [6, 0.4, 10],
      material: 'carton',
      tono: 0.3,
      aparte: [0, 1.4, 1],
      turno: 0.58,
    },
    ...[0, 1, 2].map((numero): Solido => ({
      id: `descriptor-${numero}`,
      pieza: `ficha/descriptores/${numero}`,
      forma: 'caja',
      en: filaDelDescriptor(numero),
      mide: [5, 0.5, 2.4],
      material: 'papel',
      aparte: [0, 2.6, 1],
      turno: 0.6 + numero * 0.01,
      impresos: impreso(String(numero), 1.3, [-1.4, 0]),
    })),
    hiloDelDescriptor('hilo-del-0', 0, 0, TERMINAL, 0.6),
    hiloDelDescriptor('hilo-del-1', 1, 0, ABIERTO, 0.6),
    hiloDelDescriptor('hilo-del-2', 2, 0, TERMINAL, 1.6),
    {
      id: 'terminal',
      pieza: 'terminal-abierta',
      forma: 'caja',
      en: TERMINAL,
      mide: [6, 0.8, 4.4],
      material: 'papel',
      tono: -0.3,
      aparte: [2, 1, 0],
      turno: 0.7,
      impresos: impreso('tty', 1.2),
    },
    {
      id: 'abierto',
      pieza: 'archivo-abierto',
      forma: 'caja',
      en: ABIERTO,
      mide: [6, 0.8, 5],
      material: 'papel',
      tono: 0.1,
      aparte: [2, 1, 2],
      turno: 0.75,
    },
    {
      id: 'posicion',
      pieza: 'archivo-abierto/posicion',
      forma: 'cilindro',
      en: POSICION,
      mide: [3.4, 0.6, 3.4],
      material: 'cobre',
      aparte: [2, 2.6, 2],
      turno: 0.78,
      impresos: impreso(String(posicion), 1.6),
    },
    {
      id: 'archivo',
      pieza: 'archivo',
      forma: 'caja',
      en: ARCHIVO,
      mide: [6.4, 0.4 + 0.3 * lineas.length, 8],
      material: 'papel',
      tono: 0.4,
      aparte: [4, 0, 2],
      turno: 0.85,
      impresos: lineas.flatMap((linea, lugar) => impreso(linea, 1.2, [0, -2.4 + lugar * 1.8])),
    },
  ];
}

/** Lo que hay en el archivo, y por qué byte va el núcleo. */
function loEscrito(estado: Estado): { readonly posicion: number; readonly lineas: readonly string[] } {
  const viaje = pasoDe(estado, 'el-viaje-de-la-palabra');
  if (haLlegadoA(viaje, 5)) return { posicion: 5, lineas: ['hola'] };
  if (haLlegadoA(viaje, 4)) return { posicion: 5, lineas: [] };
  if (haLlegadoA(pasoDe(estado, 'lo-que-copia-fork'), 5)) return { posicion: 10, lineas: ['hola', 'hola'] };
  return { posicion: 0, lineas: [] };
}

const encima = (en: V3, cuanto: number): V3 => [en[0], en[1] + cuanto, en[2]];

/** Por dónde va la palabra en cada paso de su viaje. En reposo está parada en el búfer. */
const EN_EL_BUFER: V3 = encima(BUFER, 0.15);
const VIAJE: readonly V3[] = [
  [-18, SUELO + 0.5, FONDO + 1.4],
  [0.6, SUELO + 2.4, FONDO + 2.6],
  EN_EL_BUFER,
  encima(filaDelDescriptor(1), 0.5),
  [POSICION[0], POSICION[1] + 0.6, POSICION[2] + 1.6],
  [ARCHIVO[0], 0.7, ARCHIVO[2] + 2.6],
];

const palabra = (id: string, pieza: string, en: V3): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en: [en[0] - 1.6, en[1], en[2]],
  mide: [0.6, 0.6, 0.6],
  material: 'dato',
  copias: { cuantas: [5, 1, 1], paso: [0.8, 0, 0] },
  luz: 1,
});

function laPalabra(estado: Estado): readonly Solido[] {
  const viaje = pasoDe(estado, 'el-viaje-de-la-palabra');
  if (viaje !== null) {
    const pieza = lamina.recorridos.find(({ id }) => id === estado.recorrido)?.pasos[viaje]?.pieza;
    return [palabra('palabra', pieza ?? 'memoria/monton/bufer', VIAJE[viaje] ?? EN_EL_BUFER)];
  }
  // Con `exec` se pierde, y al acabar los dos procesos ya está en el archivo.
  if (haLlegadoA(pasoDe(estado, 'lo-que-tira-exec'), 1)) return [];
  if (haLlegadoA(pasoDe(estado, 'lo-que-copia-fork'), 5)) return [];
  return [palabra('palabra', 'memoria/monton/bufer', EN_EL_BUFER)];
}

const SUBE = 5;

/** Lo que `fork` ha copiado hasta ahora, flotando encima de lo que copia. */
function lasCopias(estado: Estado): readonly Solido[] {
  const paso = pasoDe(estado, 'lo-que-copia-fork');
  const bufer = encima(BUFER, SUBE);
  const pendiente = paso !== null && paso < 5;
  return [
    ...(haLlegadoA(paso, 0)
      ? [
          {
            id: 'copia-del-numero',
            pieza: 'ficha/numero',
            forma: 'caja',
            en: encima(sitioDeLaCarta(0), SUBE),
            mide: [3.9, 0.45, 4.6],
            material: 'papel',
            tono: 0.5,
            impresos: impreso('PID + 1', 0.8),
          } satisfies Solido,
        ]
      : []),
    ...(haLlegadoA(paso, 1)
      ? [
          {
            id: 'copia-de-los-registros',
            pieza: 'registros/siguiente',
            forma: 'caja',
            en: [REGISTROS[0], ALTO + SUBE, FONDO - 2.4],
            mide: [6, 0.8, 3],
            material: 'silicio',
            tono: 0.7,
            impresos: impreso('rip', 1.1),
          } satisfies Solido,
        ]
      : []),
    ...(haLlegadoA(paso, 2)
      ? [
          {
            id: 'copia-del-bufer',
            pieza: 'memoria/monton/bufer',
            forma: 'vaso',
            en: bufer,
            mide: [7, 1, 4],
            pared: 0.15,
            material: 'resina',
            tono: 0.4,
          } satisfies Solido,
          ...(pendiente ? [palabra('copia-de-la-palabra', 'memoria/monton/bufer', encima(bufer, 0.15))] : []),
        ]
      : []),
    ...(haLlegadoA(paso, 3)
      ? [
          {
            id: 'copia-del-descriptor',
            pieza: 'ficha/descriptores/1',
            forma: 'caja',
            en: encima(filaDelDescriptor(1), SUBE),
            mide: [5, 0.5, 2.4],
            material: 'papel',
            tono: 0.5,
            impresos: impreso('1', 1.3, [-1.4, 0]),
          } satisfies Solido,
          // Las dos copias llevan al mismo sitio, y por eso la posición es una sola.
          hiloDelDescriptor('hilo-de-la-copia', 1, SUBE, ABIERTO, 1),
        ]
      : []),
  ];
}

/** Entera en la pieza de la que se habla, y un rastro en las que ya han salido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    // La palabra brilla siempre: es lo que hay que seguir.
    return cuanta === undefined || solido.material === 'dato' ? solido : { ...solido, luz: cuanta };
  };
  const programa = haLlegadoA(pasoDe(estado, 'lo-que-tira-exec'), 0) ? 'otro' : 'hola';
  return {
    metros: 0.01,
    pose: { mira: [1, 3, 0], distancia: 78, grados: -14, altura: 44 },
    solidos: [...arriba(programa), ...abajo(estado), ...lasCopias(estado), ...laPalabra(estado)].map(conLuz),
  };
}
