/**
 * El mismo archivo leído por un proceso y proyectado por otro.
 *
 * Al fondo está el disco, delante la caché de páginas y, más cerca, los dos procesos. Todo lo que es una página es
 * una hoja de papel del mismo tamaño, esté donde esté, y así se cuentan de un vistazo cuántas veces está la misma.
 * Un marco de la memoria es de silicio y la hoja va encima, así que se puede levantar. Los hilos van cogidos al
 * marco, que no se mueve. Los procesos van sobre cartón.
 *
 * Se levanta en el orden en que viaja un byte: disco, caché, la copia de `read` y su búfer, y luego la proyección.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'con-read' | 'con-mmap' | 'escribir';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo, con todas las piezas a la vista. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'con-read', paso: null };

export const RECORRIDOS: readonly Estado['recorrido'][] = ['con-read', 'con-mmap', 'escribir'];

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

/** Lo que hay en cada sitio cuando ese paso ya ha ocurrido. */
interface Reparto {
  /** Páginas del archivo que están en la caché. */
  readonly enCache: readonly number[];
  readonly sucia: number | null;
  /** La hoja que lleva `read`: a medio camino, o ya en el búfer. */
  readonly copiaDeRead: 'de-camino' | 'en-el-bufer' | null;
  /** Adónde lleva cada entrada de la tabla de quien proyecta. */
  readonly tabla: readonly ('leer' | 'leer y escribir' | 'copia' | null)[];
  /** Páginas en las que se ha escrito un 7, en la caché y en el disco. */
  readonly escritaEnCache: number | null;
  readonly escritaEnDisco: number | null;
}

const PAGINAS = [0, 1, 2] as const;
/** `p[5000]` está en la página 1. */
const LA_QUE_SE_ESCRIBE = 1;

const EN_REPOSO: Reparto = {
  enCache: PAGINAS,
  sucia: LA_QUE_SE_ESCRIBE,
  copiaDeRead: 'en-el-bufer',
  tabla: ['leer', 'leer y escribir', 'copia'],
  escritaEnCache: LA_QUE_SE_ESCRIBE,
  escritaEnDisco: null,
};

const trasLeer = (paso: number): Reparto => ({
  enCache: paso < 2 ? [] : [0],
  sucia: null,
  copiaDeRead: paso < 3 ? null : paso === 3 ? 'de-camino' : 'en-el-bufer',
  tabla: [null, null, null],
  escritaEnCache: null,
  escritaEnDisco: null,
});

const trasProyectar = (paso: number): Reparto => ({
  enCache: [0],
  sucia: null,
  copiaDeRead: null,
  tabla: [paso < 2 ? null : 'leer', null, null],
  escritaEnCache: null,
  escritaEnDisco: null,
});

function trasEscribir(paso: number): Reparto {
  const conPermiso = paso === 1 || paso === 2 || paso === 3;
  return {
    enCache: [LA_QUE_SE_ESCRIBE],
    sucia: conPermiso ? LA_QUE_SE_ESCRIBE : null,
    copiaDeRead: null,
    tabla: [null, conPermiso ? 'leer y escribir' : 'leer', null],
    escritaEnCache: paso < 2 ? null : LA_QUE_SE_ESCRIBE,
    escritaEnDisco: paso < 4 ? null : LA_QUE_SE_ESCRIBE,
  };
}

const REPARTOS = { 'con-read': trasLeer, 'con-mmap': trasProyectar, escribir: trasEscribir } as const;

export const repartoDe = ({ recorrido, paso }: Estado): Reparto =>
  paso === null ? EN_REPOSO : REPARTOS[recorrido](paso);

const HOJA: V3 = [4.4, 0.16, 4.4];
const ENTRE_HOJAS = 5.8;
const columna = (pagina: number): number => (pagina - 1) * ENTRE_HOJAS;

const DISCO = { z: -14, alto: 1.4 };
const CACHE = { z: -4, alto: 0.6 };
const LECTOR: V3 = [-11, 0, 8];
const PROYECTOR: V3 = [11, 0, 8];
const CARTON = 0.4;
/** Un marco suelto, de los que no están en la bandeja de la caché. */
const MARCO: V3 = [5, 0.3, 5];
/** Del centro de una hoja a la orilla de su marco, donde se coge el hilo. */
const ORILLA = 2.35;

const enElDisco = (pagina: number): V3 => [columna(pagina), DISCO.alto, DISCO.z];
const enLaCache = (pagina: number): V3 => [columna(pagina), CACHE.alto, CACHE.z];
const EN_EL_BUFER: V3 = [LECTOR[0], CARTON, LECTOR[2]];
const DE_CAMINO: V3 = [-9.5, 3.6, 2.4];
const COPIA_PRIVADA: V3 = [PROYECTOR[0] + 7, 0, -1.5];

const encima = ([x, y, z]: V3, cuanto: number): V3 => [x, y + cuanto, z];
const alLado = ([x, y, z]: V3, enX: number, enZ: number): V3 => [x + enX, y, z + enZ];

const rotulo = (texto: string, cuerpo: number): readonly Impreso[] => [{ texto, en: [0, 0], cuerpo }];

const contenido = (pagina: number, escrito: string | null, sucia = false): readonly Impreso[] => [
  { texto: `página ${String(pagina)}`, en: [0, -1.4], cuerpo: 0.7 },
  ...(escrito === null
    ? []
    : [{ texto: escrito, en: [0, 0.1] as const, cuerpo: 1.5, letra: 'codigo' as const }]),
  ...(sucia ? [{ texto: 'sucia', en: [0, 1.6] as const, cuerpo: 0.8 }] : []),
];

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

const QUIETOS: readonly Solido[] = [
  {
    id: 'caja-del-disco',
    pieza: 'disco',
    forma: 'caja',
    en: [0, 0, DISCO.z],
    mide: [19, DISCO.alto, 6],
    material: 'aluminio',
    turno: 0,
    impresos: [{ texto: 'disco', en: [-7.3, 2.52], cuerpo: 0.8 }],
  },
  {
    id: 'bandeja-de-la-cache',
    pieza: 'cache',
    forma: 'caja',
    en: [0, 0, CACHE.z],
    mide: [19, CACHE.alto, 6.4],
    material: 'silicio',
    turno: 0.2,
    impresos: [{ texto: 'caché', en: [-7.3, 2.7], cuerpo: 0.8, tinta: 'claro' }],
  },
  {
    id: 'base-del-lector',
    pieza: 'lector',
    forma: 'caja',
    en: LECTOR,
    mide: [11, CARTON, 8.5],
    material: 'carton',
    turno: 0.6,
    impresos: [{ texto: 'read', en: [0, 3.3], cuerpo: 1, letra: 'codigo' }],
  },
  {
    // El búfer tiene su marco aunque todavía no haya nada en él.
    id: 'marco-del-bufer',
    pieza: 'lector/bufer',
    forma: 'caja',
    en: EN_EL_BUFER,
    mide: MARCO,
    material: 'silicio',
    turno: 0.6,
  },
  {
    id: 'tarjeta-de-copiar',
    pieza: 'copiar',
    forma: 'caja',
    en: [-14.5, 0, 0.2],
    mide: [5, 0.2, 2],
    material: 'papel',
    tono: 0.3,
    turno: 0.45,
    impresos: rotulo('copiar', 0.9),
  },
  hilo(
    'hilo-hasta-la-copia',
    'copiar',
    alLado(enLaCache(0), -ORILLA - 0.4, 0),
    [-13.5, 0.2, -0.6],
    1.5,
    0.45,
  ),
  hilo(
    'hilo-hasta-el-bufer',
    'copiar',
    [-14.5, 0.2, 1],
    alLado(encima(EN_EL_BUFER, MARCO[1]), -1.5, -ORILLA),
    1.2,
    0.45,
  ),
  {
    id: 'base-del-proyector',
    pieza: 'proyector',
    forma: 'caja',
    en: PROYECTOR,
    mide: [14, CARTON, 8.5],
    material: 'carton',
    turno: 0.7,
    impresos: [{ texto: 'mmap', en: [0, 3.5], cuerpo: 1, letra: 'codigo' }],
  },
  {
    id: 'tarjeta-del-repaso',
    pieza: 'repaso',
    forma: 'caja',
    en: [14, 0, -9],
    mide: [6, 0.2, 2],
    material: 'papel',
    tono: -0.2,
    turno: 0.95,
    impresos: rotulo('cada 5 s', 0.9),
  },
  hilo(
    'hilo-hasta-el-repaso',
    'repaso',
    alLado(enLaCache(LA_QUE_SE_ESCRIBE), 0, -ORILLA - 0.4),
    [11.3, 0.2, -8.7],
    2,
    0.95,
  ),
  hilo(
    'hilo-hasta-el-disco',
    'repaso',
    [11.3, 0.2, -9.3],
    alLado(enElDisco(LA_QUE_SE_ESCRIBE), 0, ORILLA + 0.3),
    2,
    0.95,
  ),
];

const casilla = (pagina: number, z: number): V3 => [
  PROYECTOR[0] + (pagina - 1) * 4.4,
  CARTON,
  PROYECTOR[2] + z,
];

function solidosDelReparto(reparto: Reparto): readonly Solido[] {
  const enDisco = PAGINAS.map((pagina): Solido => ({
    id: `disco-${String(pagina)}`,
    pieza: 'disco/archivo',
    forma: 'caja',
    en: enElDisco(pagina),
    mide: HOJA,
    material: 'papel',
    aparte: [0, 2.5, 0],
    turno: 0.05,
    impresos: contenido(pagina, reparto.escritaEnDisco === pagina ? '7' : null),
  }));
  const enCache = reparto.enCache.map((pagina): Solido => ({
    id: `cache-${String(pagina)}`,
    pieza: reparto.sucia === pagina ? 'cache/sucia' : 'cache/limpia',
    forma: 'caja',
    en: enLaCache(pagina),
    mide: HOJA,
    material: 'papel',
    tono: reparto.sucia === pagina ? -0.5 : 0,
    aparte: [0, 2.5, 0],
    turno: 0.25,
    impresos: contenido(pagina, reparto.escritaEnCache === pagina ? '7' : null, reparto.sucia === pagina),
  }));
  const copiaDeRead: readonly Solido[] =
    reparto.copiaDeRead === null
      ? []
      : [
          {
            id: 'copia-de-read',
            pieza: 'lector/bufer',
            forma: 'caja',
            en: reparto.copiaDeRead === 'de-camino' ? DE_CAMINO : encima(EN_EL_BUFER, MARCO[1]),
            mide: HOJA,
            material: 'papel',
            aparte: [0, 2.5, 0],
            turno: 0.65,
            impresos: contenido(0, null),
          },
        ];
  const tramo = PAGINAS.map((pagina): Solido => ({
    id: `tramo-${String(pagina)}`,
    pieza: 'proyector/tramo',
    forma: 'caja',
    en: casilla(pagina, 1),
    mide: [4.2, 0.2, 1.8],
    material: 'papel',
    tono: 0.25,
    turno: 0.75,
    impresos: [{ texto: `p + ${String(pagina * 4096)}`, en: [0, 0], cuerpo: 0.6, letra: 'codigo' }],
  }));
  const tabla = PAGINAS.flatMap((pagina): readonly Solido[] => {
    const lleva = reparto.tabla[pagina] ?? null;
    const sitio = casilla(pagina, -2.6);
    const entrada: Solido = {
      id: `entrada-${String(pagina)}`,
      pieza: 'proyector/tabla',
      forma: 'caja',
      en: sitio,
      mide: [4.2, 0.2, 1.8],
      material: 'papel',
      tono: lleva === null ? -0.6 : -0.1,
      turno: 0.8,
      impresos:
        lleva === null || lleva === 'leer'
          ? rotulo(lleva ?? 'vacía', 0.7)
          : [
              { texto: 'leer y', en: [0, -0.4], cuerpo: 0.65 },
              { texto: 'escribir', en: [0, 0.4], cuerpo: 0.65 },
            ],
    };
    const desdeElTramo = hilo(
      `hilo-del-tramo-${String(pagina)}`,
      'proyector/tramo',
      casilla(pagina, 0.2),
      casilla(pagina, -1.8),
      0.3,
      0.75,
    );
    if (lleva === null) return [entrada, desdeElTramo];
    const hasta =
      lleva === 'copia'
        ? alLado(encima(COPIA_PRIVADA, MARCO[1]), 0, ORILLA)
        : alLado(enLaCache(pagina), 1.6, ORILLA + 0.4);
    const alMarco = hilo(
      `hilo-de-la-entrada-${String(pagina)}`,
      'proyector/tabla',
      // Se coge a la esquina por la que llega, para no tapar lo que pone.
      alLado(encima(sitio, 0.2), lleva === 'copia' ? 1.85 : -1.85, -0.65),
      hasta,
      3,
      0.8,
    );
    return [entrada, desdeElTramo, alMarco];
  });
  const copiaPrivada = PAGINAS.filter((pagina) => reparto.tabla[pagina] === 'copia').flatMap(
    (pagina): readonly Solido[] => [
      {
        id: 'marco-de-la-copia',
        pieza: 'proyector/copia',
        forma: 'caja',
        en: COPIA_PRIVADA,
        mide: MARCO,
        material: 'silicio',
        turno: 0.9,
      },
      {
        id: 'copia-privada',
        pieza: 'proyector/copia',
        forma: 'caja',
        en: encima(COPIA_PRIVADA, MARCO[1]),
        mide: HOJA,
        material: 'papel',
        tono: 0.4,
        aparte: [0, 2.5, 0],
        turno: 0.9,
        // Si hay copia es porque alguien ha escrito en ella.
        impresos: contenido(pagina, '9'),
      },
    ],
  );
  return [...enDisco, ...enCache, ...copiaDeRead, ...tramo, ...tabla, ...copiaPrivada];
}

/** La luz entera en la pieza de la que se habla, y un rastro en las que ya han salido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [2.4, 1, 0.8], distancia: 74, grados: -16, altura: 46 },
    solidos: [...QUIETOS, ...solidosDelReparto(repartoDe(estado))].map(conLuz),
  };
}
