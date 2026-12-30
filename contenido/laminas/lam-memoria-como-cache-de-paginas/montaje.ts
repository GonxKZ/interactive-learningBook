/**
 * Dieciséis marcos, las listas en que Linux los tiene y los sitios a los que va lo que se echa.
 *
 * Un marco es un cartón y lo que guarda, una hoja encima. Así se ve lo que cuesta liberar uno: el cartón se queda
 * en la memoria y es la hoja la que se va, al disco si hay que guardarla o a ninguna parte si ya estaba allí. El
 * mismo cartón cambia después de lista. La máquina del dibujo tiene los mismos dieciséis en todos los pasos.
 *
 * Se levanta de delante atrás: la memoria con sus listas, `kswapd`, el disco de los archivos, `zswap`, el espacio
 * de intercambio y, al final, el asesino.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'falta-un-marco' | 'no-queda-nada';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'falta-un-marco', paso: null };

export const RECORRIDOS: readonly Estado['recorrido'][] = ['falta-un-marco', 'no-queda-nada'];

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

type Lista = 'activas' | 'inactivas' | 'libres';
type Pagina = 'archivo' | 'anonima';

export interface Marco {
  readonly numero: number;
  readonly lista: Lista;
  /** Lugar en su lista. En la inactiva, el 0 es el extremo por el que se echa. */
  readonly lugar: number;
  readonly guarda: Pagina | null;
}

export const MARCOS = 16;
/** El que se lleva un programa en el primer paso, y los dos que se vacían después. */
const EL_PEDIDO = 12;
const EL_DE_ARCHIVO = 6;
const EL_ANONIMO = 7;
/** Los del proceso que muere en el segundo recorrido. */
export const DEL_QUE_MUERE: readonly number[] = [0, 1, 2, 9, 10];

const NUMEROS: readonly number[] = Array.from({ length: MARCOS }, (_, numero) => numero);

/** Reparto de partida: seis activas, seis inactivas y cuatro marcos vacíos. */
const alPrincipio = (numero: number): Marco => {
  if (numero < 6)
    return { numero, lista: 'activas', lugar: numero, guarda: numero % 3 === 0 ? 'archivo' : 'anonima' };
  if (numero < 12)
    return {
      numero,
      lista: 'inactivas',
      lugar: numero - 6,
      guarda: numero % 2 === 0 ? 'archivo' : 'anonima',
    };
  return { numero, lista: 'libres', lugar: numero - 12, guarda: null };
};

function faltaUnMarco(numero: number, paso: number): Marco {
  const inicio = alPrincipio(numero);
  if (numero === EL_PEDIDO) return { numero, lista: 'inactivas', lugar: 6, guarda: 'anonima' };
  const vaciado = (numero === EL_DE_ARCHIVO && paso >= 3) || (numero === EL_ANONIMO && paso >= 4);
  if (!vaciado) return inicio;
  return paso < 5
    ? { ...inicio, guarda: null }
    : { numero, lista: 'libres', lugar: numero === EL_DE_ARCHIVO ? 4 : 5, guarda: null };
}

/** Sin archivos que tirar ni sitio en el intercambio: todo lo que hay es de alguien y se está usando. */
function noQuedaNada(numero: number, paso: number): Marco {
  if (paso >= 3 && DEL_QUE_MUERE.includes(numero))
    return { numero, lista: 'libres', lugar: DEL_QUE_MUERE.indexOf(numero), guarda: null };
  return numero < 8
    ? { numero, lista: 'activas', lugar: numero, guarda: 'anonima' }
    : { numero, lista: 'inactivas', lugar: numero - 8, guarda: 'anonima' };
}

export function marcosDe({ recorrido, paso }: Estado): readonly Marco[] {
  if (paso === null) return NUMEROS.map(alPrincipio);
  const reparto = recorrido === 'falta-un-marco' ? faltaUnMarco : noQuedaNada;
  return NUMEROS.map((numero) => reparto(numero, paso));
}

/** Las dos páginas del extremo por el que se echa. Son las primeras que mira `kswapd`. */
export const lasMasViejas = (marcos: readonly Marco[]): readonly number[] =>
  marcos
    .filter(({ lista, guarda }) => lista === 'inactivas' && guarda !== null)
    .toSorted((a, b) => a.lugar - b.lugar)
    .slice(0, 2)
    .map(({ numero }) => numero);

const SUELO = 0.6;
const CARRIL = 0.12;
const PASO_ENTRE_MARCOS = 3.05;
const LADO = 2.6;
const GRUESO_DEL_MARCO = 0.18;
const Z_DE: Readonly<Record<Lista, number>> = { activas: -3.6, inactivas: 0, libres: 3.6 };
const LISTAS: readonly Lista[] = ['activas', 'inactivas', 'libres'];
const ROTULOS: Readonly<Record<Lista, string>> = {
  activas: 'activas',
  inactivas: 'inactivas',
  libres: 'vacíos',
};

const ROTULO_DE: Readonly<Record<Pagina, string>> = { archivo: 'archivo', anonima: 'anónima' };
const TONO_DE: Readonly<Record<Pagina, number>> = { archivo: 0.3, anonima: -0.8 };

/** El lugar 0 queda a la derecha, junto a `kswapd` y a los sitios a los que va lo que se echa. */
const sitioDe = ({ lista, lugar }: Pick<Marco, 'lista' | 'lugar'>): V3 => [
  11.6 - lugar * PASO_ENTRE_MARCOS,
  SUELO + CARRIL,
  Z_DE[lista],
];

const ARCHIVOS: V3 = [-9, 0, -13];
const ZSWAP: V3 = [7.6, 0, -11];
const INTERCAMBIO: V3 = [17, 0, -14];
const ALTO_DEL_DISCO = 1.4;
const KSWAPD: V3 = [20.5, 0, 0];
const ASESINO: V3 = [20.5, 0, 6.5];

const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco: number, turno: number): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.08,
  arco,
  material: 'papel',
  turno,
});

const tarjeta = (id: string, pieza: string, en: V3, texto: string, turno: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [6, 0.2, 2.2],
  material: 'papel',
  tono: 0.3,
  turno,
  impresos: [{ texto, en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
});

/**
 * Los hilos se cogen a los extremos de la lista y no a un marco: lo que sale es lo que esté el último, sea lo que sea,
 * y las hojas se pueden levantar sin dejar un hilo suelto.
 */
const alExtremo = (lista: Lista, donde: 'viejo' | 'nuevo', enZ = 0): V3 => [
  donde === 'viejo' ? 14.2 : -11.4,
  SUELO + CARRIL,
  Z_DE[lista] + enZ,
];

const QUIETOS: readonly Solido[] = [
  {
    id: 'placa',
    pieza: 'ram',
    forma: 'caja',
    en: [-1.5, 0, 0.5],
    mide: [34, SUELO, 13],
    material: 'silicio',
    turno: 0,
    impresos: [
      { texto: 'memoria física', en: [-10.7, 5.7], cuerpo: 1.4, tinta: 'claro' },
      { texto: ROTULO_DE.archivo, en: [2.6, 5.7], cuerpo: 1.4, tinta: 'claro' },
      { texto: ROTULO_DE.anonima, en: [11.4, 5.7], cuerpo: 1.4, tinta: 'claro' },
    ],
  },
  // De qué es cada hoja se dice una vez, con una de muestra. En todas no cabría de un tamaño que se leyera.
  // No son de ninguna pieza: al elegir la placa cogerían su verde, y solo se distinguen por el color.
  ...(['archivo', 'anonima'] as const).map((guarda, i): Solido => ({
    id: `muestra-de-${guarda}`,
    forma: 'caja',
    en: [-2.6 + i * 8.7, SUELO, 6.2],
    mide: [1.3, 0.14, 1.3],
    material: 'papel',
    tono: TONO_DE[guarda],
    turno: 0,
  })),
  ...LISTAS.map((lista, orden): Solido => ({
    id: `carril-${lista}`,
    pieza: `ram/${lista}`,
    forma: 'caja',
    en: [-1.5, SUELO, Z_DE[lista]],
    mide: [33, CARRIL, 3.2],
    material: 'carton',
    tono: -0.3,
    turno: 0.1 + orden * 0.1,
    impresos: [{ texto: ROTULOS[lista], en: [-12.8, 0.9], cuerpo: 1.28 }],
  })),
  tarjeta('tarjeta-de-kswapd', 'kswapd', KSWAPD, 'kswapd', 0.45),
  hilo(
    'hilo-de-kswapd-a-la-lista',
    'kswapd',
    [17.7, 0.2, -0.2],
    alExtremo('inactivas', 'viejo', 0.4),
    1.2,
    0.45,
  ),
  hilo(
    'hilo-de-kswapd-a-los-vacios',
    'kswapd',
    [17.7, 0.2, 0.7],
    alExtremo('libres', 'viejo', -0.8),
    1.2,
    0.45,
  ),
  {
    id: 'disco-de-archivos',
    pieza: 'archivos',
    forma: 'caja',
    en: ARCHIVOS,
    mide: [13, ALTO_DEL_DISCO, 5],
    material: 'aluminio',
    turno: 0.6,
    impresos: [{ texto: 'archivos', en: [0, 0], cuerpo: 1.1 }],
  },
  hilo(
    'hilo-de-los-archivos',
    'archivos',
    [-10.6, ALTO_DEL_DISCO, -10.7],
    alExtremo('inactivas', 'nuevo', -0.6),
    3,
    0.6,
  ),
  {
    // Está en la propia memoria, y por eso es de silicio.
    id: 'zona-de-zswap',
    pieza: 'zswap',
    forma: 'caja',
    en: ZSWAP,
    mide: [6, SUELO, 4],
    material: 'silicio',
    tono: 0.3,
    turno: 0.7,
    impresos: [{ texto: 'zswap', en: [0, 0], cuerpo: 1, tinta: 'claro', letra: 'codigo' }],
  },
  hilo('hilo-hasta-zswap', 'zswap', alExtremo('inactivas', 'viejo', -0.4), [10.2, SUELO, -9.4], 3, 0.7),
  hilo('hilo-de-zswap-al-disco', 'zswap', [10.2, SUELO, -11.5], [12.2, ALTO_DEL_DISCO, -13], 1, 0.7),
  {
    id: 'disco-de-intercambio',
    pieza: 'intercambio',
    forma: 'caja',
    en: INTERCAMBIO,
    mide: [11, ALTO_DEL_DISCO, 5],
    material: 'aluminio',
    tono: -0.3,
    turno: 0.8,
    impresos: [{ texto: 'intercambio', en: [0, 1.7], cuerpo: 0.9 }],
  },
  hilo(
    'hilo-hasta-el-intercambio',
    'intercambio',
    alExtremo('inactivas', 'viejo', -1.1),
    [21.3, ALTO_DEL_DISCO, -11.8],
    3,
    0.8,
  ),
  tarjeta('tarjeta-del-asesino', 'asesino', ASESINO, 'OOM killer', 0.95),
  hilo('hilo-del-asesino', 'asesino', [17.7, 0.2, 6.5], alExtremo('libres', 'viejo', 0.9), 1.2, 0.95),
];

/**
 * La de archivo es blanca y la anónima, gris. Las del proceso que va a morir se ponen negras. Solo llevan escrito qué son
 * las pocas de las que se habla de cerca: las más viejas y la que acaba en el disco.
 */
const hoja = (numero: number, guarda: Pagina, pieza: string, en: V3, condenada: boolean): Solido => ({
  id: `hoja-${String(numero)}`,
  pieza,
  forma: 'caja',
  en,
  mide: [2.3, 0.14, 2.3],
  material: condenada ? 'resina' : 'papel',
  tono: condenada ? 0 : TONO_DE[guarda],
  aparte: [0, 1.6, 0],
  turno: 0.35,
  impresos:
    pieza.startsWith('ram/') && pieza !== 'ram/inactivas/mas-viejas'
      ? []
      : [{ texto: ROTULO_DE[guarda], en: [0, 0], cuerpo: 0.52 }],
});

function solidosDe(estado: Estado): readonly Solido[] {
  const { recorrido, paso } = estado;
  const muere = (numero: number): boolean =>
    recorrido === 'no-queda-nada' && paso === 2 && DEL_QUE_MUERE.includes(numero);
  const marcos = marcosDe(estado);
  const viejas = lasMasViejas(marcos);
  const enLaMemoria = marcos.flatMap((marco): readonly Solido[] => {
    const en = sitioDe(marco);
    const pieza = viejas.includes(marco.numero) ? 'ram/inactivas/mas-viejas' : `ram/${marco.lista}`;
    const carton: Solido = {
      id: `marco-${String(marco.numero)}`,
      pieza,
      forma: 'caja',
      en,
      mide: [LADO, GRUESO_DEL_MARCO, LADO],
      material: 'carton',
      turno: 0.3,
    };
    if (marco.guarda === null) return [carton];
    const encima: V3 = [en[0], en[1] + GRUESO_DEL_MARCO, en[2]];
    return [carton, hoja(marco.numero, marco.guarda, pieza, encima, muere(marco.numero))];
  });
  const yaEstaEnElDisco = recorrido === 'falta-un-marco' && paso !== null && paso >= 4;
  return yaEstaEnElDisco
    ? [
        ...enLaMemoria,
        hoja(
          EL_ANONIMO,
          'anonima',
          'intercambio',
          [INTERCAMBIO[0], ALTO_DEL_DISCO, INTERCAMBIO[2] - 0.6],
          false,
        ),
      ]
    : enLaMemoria;
}

/**
 * La luz entera en la pieza de la que se habla, y un rastro en las que ya han salido. La llevan los sitios y no las
 * hojas que hay en ellos: una hoja encendida sobre un disco encendido no se ve.
 */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const esHoja = solido.id.startsWith('hoja-');
    const cuanta = solido.pieza === undefined || esHoja ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [3.7, 1, -4], distancia: 82, grados: -14, altura: 46 },
    solidos: [...QUIETOS, ...solidosDe(estado)].map(conLuz),
  };
}
