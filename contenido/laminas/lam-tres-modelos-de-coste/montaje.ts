/**
 * La misma suma en tres mesas de papel, una por modelo de coste.
 *
 * En las tres, los números están al fondo, el sitio donde se suma, en medio, y delante crece una pila con una
 * ficha por cada cosa que ese modelo cuenta. Al comparar las tres pilas se ve la lámina entera: 16, 64 y, según
 * el orden, 4 o 16.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Copias, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const NUMEROS = 16;
/** Treinta cifras, de nueve en nueve. */
export const CELDAS_POR_NUMERO = 4;
/** `B`, contado en números. */
export const POR_BLOQUE = 4;
/** `M`, contado en bloques. */
export const CABEN = 2;
const BLOQUES = NUMEROS / POR_BLOQUE;

export interface Estado {
  /** Cuántos números se han sumado ya, de 0 a 16. */
  readonly sumados: number;
  readonly orden: 'seguidos' | 'a-saltos';
}

/** El de la página impresa: a medio camino, con las tres pilas ya distintas. */
export const REPOSO: Estado = { sumados: 10, orden: 'seguidos' };

/** Qué número toca en cada lugar. A saltos es bajar por las columnas de una tabla de cuatro por cuatro. */
export const numeroEn = (lugar: number, orden: Estado['orden']): number =>
  orden === 'seguidos' ? lugar : (lugar % BLOQUES) * POR_BLOQUE + Math.floor(lugar / BLOQUES);

export interface Cuentas {
  readonly sumas: number;
  readonly sumasDeCeldas: number;
  readonly viajes: number;
  /** El bloque que ocupa cada hueco de la memoria de cerca. */
  readonly huecos: readonly (number | null)[];
  /** El último número sumado y si ha habido que ir a buscarlo. */
  readonly ultimo: { readonly numero: number; readonly viaje: boolean } | null;
}

/** Se repite la suma desde el principio, llevando las tres cuentas a la vez. */
export function contar({ sumados, orden }: Estado): Cuentas {
  const huecos: (number | null)[] = Array.from({ length: CABEN }, () => null);
  const usos = new Map<number, number>();
  let viajes = 0;
  let ultimo: Cuentas['ultimo'] = null;
  for (let lugar = 0; lugar < sumados; lugar += 1) {
    const numero = numeroEn(lugar, orden);
    const bloque = Math.floor(numero / POR_BLOQUE);
    const viaje = !huecos.includes(bloque);
    if (viaje) {
      viajes += 1;
      // Un hueco vacío no se ha usado nunca, así que va antes que cualquier otro.
      const usoDe = (hueco: number | null): number => (hueco === null ? -1 : (usos.get(hueco) ?? -1));
      const elige = huecos.reduce<number>(
        (mejor, hueco, i) => (usoDe(hueco) < usoDe(huecos[mejor] ?? null) ? i : mejor),
        0,
      );
      huecos[elige] = bloque;
    }
    usos.set(bloque, lugar);
    ultimo = { numero, viaje };
  }
  return { sumas: sumados, sumasDeCeldas: sumados * CELDAS_POR_NUMERO, viajes, huecos, ultimo };
}

const ANCHO_DE_NUMERO = 1.1;
const FONDO_DE_CELDA = 1.1;
const FONDO_DE_NUMERO = CELDAS_POR_NUMERO * FONDO_DE_CELDA;
const ANCHO_DE_MESA = NUMEROS * ANCHO_DE_NUMERO + 2;
const ENTRE_MESAS = 2.5;
const ALTO_DE_MESA = 0.4;
const GROSOR = 0.3;
const AIRE = 0.14;

const FONDO = { memoria: -6.5, medio: 0.5, cuenta: 7 } as const;
const ALTO_DE_FICHA = 0.12;

/** El centro de cada mesa: la RAM a la izquierda, la palabra-RAM en medio y la memoria externa a la derecha. */
const MESAS = { ram: -(ANCHO_DE_MESA + ENTRE_MESAS), palabra: 0, externa: ANCHO_DE_MESA + ENTRE_MESAS };
type Mesa = keyof typeof MESAS;

/** El centro del número `n` al fondo de su mesa. */
const xDe = (mesa: Mesa, n: number): number => MESAS[mesa] + (n - (NUMEROS - 1) / 2) * ANCHO_DE_NUMERO;

/** Una luz por celda, con x por dentro y z por fuera, como la pide el motor. */
function luces(encendido: (numero: number) => boolean): Uint8Array {
  return Uint8Array.from({ length: NUMEROS * CELDAS_POR_NUMERO }, (_, i) =>
    encendido(i % NUMEROS) ? 255 : 0,
  );
}

/** El motor solo vuelve a leer las luces si cambia este número, así que sale de lo que está encendido. */
const edicionDe = (encendido: number | null | undefined): number => (encendido ?? -1) + 1;

const turnoDe = (mesa: Mesa, paso: number): number =>
  ({ ram: 0, palabra: 0.3, externa: 0.62 })[mesa] + 0.1 * paso;

function tablero(mesa: Mesa, rotulo: string): Solido {
  return {
    id: `mesa-${mesa}`,
    pieza: mesa,
    forma: 'caja',
    en: [MESAS[mesa], -ALTO_DE_MESA, 0],
    mide: [ANCHO_DE_MESA, ALTO_DE_MESA, 20],
    material: 'carton',
    // A la izquierda de la pila, que al apartarse sale hacia delante y taparía un rótulo centrado.
    impresos: [{ texto: rotulo, en: [-5.8, 9.1], cuerpo: 1, letra: 'interfaz' }],
  };
}

const SALE: V3 = [0, 0, 5];

/** La pila va a la derecha: en el centro, con 40 fichas, taparía el total. */
const A_LA_DERECHA = 5.4;

/** Las fichas de una mesa y, encima, la que lleva el número escrito. */
function pila(mesa: Mesa, fichas: number): readonly Solido[] {
  const comun = {
    pieza: `${mesa}/cuenta`,
    forma: 'caja',
    material: 'papel',
    aparte: SALE,
    turno: turnoDe(mesa, 3),
  } as const;
  const arriba: Solido = {
    ...comun,
    id: `pila-${mesa}-arriba`,
    en: [MESAS[mesa] + A_LA_DERECHA, fichas * ALTO_DE_FICHA, FONDO.cuenta],
    mide: [4.4, ALTO_DE_FICHA, 2.8],
    tono: 0.4,
    impresos: [{ texto: String(fichas), en: [0, 0], cuerpo: 1.8, letra: 'codigo' }],
  };
  if (fichas === 0) return [arriba];
  return [
    {
      ...comun,
      id: `pila-${mesa}`,
      en: [MESAS[mesa] + A_LA_DERECHA, 0, FONDO.cuenta],
      mide: [4.4, ALTO_DE_FICHA * 0.75, 2.8],
      tono: -0.2,
      copias: { cuantas: [1, fichas, 1], paso: [0, ALTO_DE_FICHA, 0] },
    },
    arriba,
  ];
}

/** Del número que se acaba de sumar al total. Es por donde pasa el dato, y por eso lleva luz. */
function hilo(id: string, pieza: string, de: V3, hasta: V3, turno: number): Solido {
  return { id, pieza, forma: 'hilo', en: de, hasta, radio: 0.08, arco: 1.6, material: 'dato', luz: 1, turno };
}

function mesaRam({ sumas, ultimo }: Cuentas): readonly Solido[] {
  const memoria: Solido = {
    id: 'ram-memoria',
    pieza: 'ram/memoria',
    forma: 'caja',
    en: [xDe('ram', 0), 0, FONDO.memoria],
    mide: [ANCHO_DE_NUMERO - AIRE, GROSOR, FONDO_DE_NUMERO - AIRE],
    material: 'papel',
    copias: {
      cuantas: [NUMEROS, 1, 1],
      paso: [ANCHO_DE_NUMERO, 0, 0],
      luces: Uint8Array.from({ length: NUMEROS }, (_, n) => (n === ultimo?.numero ? 255 : 0)),
      edicion: edicionDe(ultimo?.numero),
    },
    aparte: [0, 4, -2],
    turno: turnoDe('ram', 0),
  };
  const total: Solido = {
    id: 'ram-total',
    pieza: 'ram/total',
    forma: 'caja',
    en: [MESAS.ram, 0, FONDO.medio],
    mide: [ANCHO_DE_NUMERO * 1.4, GROSOR, FONDO_DE_NUMERO - AIRE],
    material: 'papel',
    tono: -0.3,
    luz: sumas === 0 ? 0 : 0.5,
    aparte: [0, 2.5, 0],
    turno: turnoDe('ram', 1),
  };
  const cable =
    ultimo === null
      ? []
      : [
          hilo(
            'ram-hilo',
            'ram/total',
            [xDe('ram', ultimo.numero), GROSOR, FONDO.memoria + FONDO_DE_NUMERO / 2],
            [MESAS.ram, GROSOR, FONDO.medio - FONDO_DE_NUMERO / 2],
            turnoDe('ram', 1),
          ),
        ];
  return [tablero('ram', 'RAM'), memoria, total, ...cable, ...pila('ram', sumas)];
}

function celdas(copias: Omit<Copias, 'cuantas' | 'paso'>, columnas: number): Copias {
  return {
    ...copias,
    cuantas: [columnas, 1, CELDAS_POR_NUMERO],
    paso: [ANCHO_DE_NUMERO, 0, FONDO_DE_CELDA],
  };
}

function mesaPalabra({ sumasDeCeldas, ultimo }: Cuentas): readonly Solido[] {
  const primeraCelda = -((CELDAS_POR_NUMERO - 1) / 2) * FONDO_DE_CELDA;
  const mide: V3 = [ANCHO_DE_NUMERO - AIRE, GROSOR, FONDO_DE_CELDA - AIRE];
  const memoria: Solido = {
    id: 'palabra-memoria',
    pieza: 'palabra/memoria',
    forma: 'caja',
    en: [xDe('palabra', 0), 0, FONDO.memoria + primeraCelda],
    mide,
    material: 'papel',
    copias: celdas(
      {
        luces: luces((n) => n === ultimo?.numero),
        edicion: edicionDe(ultimo?.numero),
      },
      NUMEROS,
    ),
    aparte: [0, 4, -2],
    turno: turnoDe('palabra', 0),
  };
  const total: Solido = {
    id: 'palabra-total',
    pieza: 'palabra/total',
    forma: 'caja',
    en: [MESAS.palabra, 0, FONDO.medio + primeraCelda],
    mide: [ANCHO_DE_NUMERO * 1.4, GROSOR, FONDO_DE_CELDA - AIRE],
    material: 'papel',
    tono: -0.3,
    copias: celdas({}, 1),
    aparte: [0, 2.5, 0],
    turno: turnoDe('palabra', 1),
  };
  // Tres puentes: de cada celda del total a la siguiente. La cuarta no le pasa nada a nadie.
  const llevadas = Array.from({ length: CELDAS_POR_NUMERO - 1 }, (_, i): Solido => {
    const z = FONDO.medio + primeraCelda + i * FONDO_DE_CELDA;
    return {
      id: `palabra-llevada-${String(i)}`,
      pieza: 'palabra/llevada',
      forma: 'hilo',
      en: [MESAS.palabra + 1.1, GROSOR, z + FONDO_DE_CELDA],
      hasta: [MESAS.palabra + 1.1, GROSOR, z],
      radio: 0.07,
      arco: 0.8,
      material: 'papel',
      tono: -0.6,
      aparte: [2, 2.5, 0],
      turno: turnoDe('palabra', 2),
    };
  });
  const cable =
    ultimo === null
      ? []
      : [
          hilo(
            'palabra-hilo',
            'palabra/total',
            [xDe('palabra', ultimo.numero), GROSOR, FONDO.memoria + FONDO_DE_NUMERO / 2],
            [MESAS.palabra, GROSOR, FONDO.medio - FONDO_DE_NUMERO / 2],
            turnoDe('palabra', 1),
          ),
        ];
  return [
    tablero('palabra', 'Palabra-RAM'),
    memoria,
    total,
    ...llevadas,
    ...cable,
    ...pila('palabra', sumasDeCeldas),
  ];
}

const ANCHO_DE_BLOQUE = POR_BLOQUE * ANCHO_DE_NUMERO;

const xDelBloque = (bloque: number): number =>
  xDe('externa', bloque * POR_BLOQUE) + ((POR_BLOQUE - 1) / 2) * ANCHO_DE_NUMERO;

const xDelHueco = (hueco: number): number =>
  MESAS.externa + (hueco - (CABEN - 1) / 2) * (ANCHO_DE_BLOQUE + 1);

interface Bandeja {
  readonly id: string;
  readonly pieza: string;
  readonly turno: number;
  readonly aparte: V3;
}

/** Una bandeja con sus cuatro números. Cada una lleva dieciséis celdas, como las de la mesa de al lado. */
function bandeja(
  { id, pieza, turno, aparte }: Bandeja,
  centro: V3,
  tono: number,
  encendido: number | null,
): readonly Solido[] {
  const [x, y, z] = centro;
  const comun = { pieza, turno, aparte };
  return [
    {
      ...comun,
      id,
      forma: 'caja',
      en: centro,
      mide: [ANCHO_DE_BLOQUE - 0.06, 0.16, FONDO_DE_NUMERO + 0.3],
      material: 'carton',
      tono,
    },
    {
      ...comun,
      id: `${id}-celdas`,
      forma: 'caja',
      en: [
        x - ((POR_BLOQUE - 1) / 2) * ANCHO_DE_NUMERO,
        y + 0.16,
        z - ((CELDAS_POR_NUMERO - 1) / 2) * FONDO_DE_CELDA,
      ],
      mide: [ANCHO_DE_NUMERO - AIRE, GROSOR, FONDO_DE_CELDA - AIRE],
      material: 'papel',
      copias: {
        cuantas: [POR_BLOQUE, 1, CELDAS_POR_NUMERO],
        paso: [ANCHO_DE_NUMERO, 0, FONDO_DE_CELDA],
        luces: Uint8Array.from({ length: POR_BLOQUE * CELDAS_POR_NUMERO }, (_, i) =>
          i % POR_BLOQUE === encendido ? 255 : 0,
        ),
        edicion: edicionDe(encendido),
      },
    },
  ];
}

function mesaExterna({ viajes, huecos, ultimo }: Cuentas): readonly Solido[] {
  const estante: Solido = {
    id: 'externa-estante',
    pieza: 'externa/lejos',
    forma: 'caja',
    en: [MESAS.externa, 0, FONDO.memoria],
    mide: [ANCHO_DE_MESA - 1, 0.2, FONDO_DE_NUMERO + 0.8],
    material: 'carton',
    tono: -0.4,
    aparte: [0, 0, -3],
    turno: turnoDe('externa', 0),
  };
  const originales = Array.from({ length: BLOQUES }, (_, bloque) =>
    bandeja(
      {
        id: `bloque-${String(bloque)}`,
        pieza: 'externa/bloque',
        aparte: [0, 2 + bloque * 0.8, -3],
        turno: turnoDe('externa', 1),
      },
      [xDelBloque(bloque), 0.2, FONDO.memoria],
      bloque % 2 === 0 ? 0.2 : -0.1,
      null,
    ),
  ).flat();
  // La copia de un bloque existe siempre. Mientras no hace falta está encima de su original, y desde ahí viaja.
  const copias = Array.from({ length: BLOQUES }, (_, bloque) => {
    const hueco = huecos.indexOf(bloque);
    const esEste = ultimo !== null && Math.floor(ultimo.numero / POR_BLOQUE) === bloque;
    return bandeja(
      {
        id: `copia-${String(bloque)}`,
        pieza: hueco === -1 ? 'externa/bloque' : 'externa/cerca',
        aparte: hueco === -1 ? [0, 2.6 + bloque * 0.8, -3] : [0, 3, 0],
        turno: turnoDe('externa', hueco === -1 ? 1 : 2),
      },
      hueco === -1 ? [xDelBloque(bloque), 0.7, FONDO.memoria] : [xDelHueco(hueco), 0.2, FONDO.medio],
      0.5,
      esEste ? ultimo.numero % POR_BLOQUE : null,
    );
  }).flat();
  const huecosDeCerca = Array.from({ length: CABEN }, (_, hueco): Solido => ({
    id: `hueco-${String(hueco)}`,
    pieza: 'externa/cerca',
    forma: 'caja',
    en: [xDelHueco(hueco), 0, FONDO.medio],
    mide: [ANCHO_DE_BLOQUE + 0.5, 0.18, FONDO_DE_NUMERO + 0.8],
    material: 'papel',
    tono: -0.5,
    aparte: [0, 0.8, 0],
    turno: turnoDe('externa', 2),
  }));
  const destino = ultimo === null ? 0 : Math.floor(ultimo.numero / POR_BLOQUE);
  // Sin viaje no hay camino encendido: el hilo se queda, apagado, por donde fue el último.
  const camino: Solido = {
    id: 'externa-viaje',
    pieza: 'externa/viaje',
    forma: 'hilo',
    en: [xDelBloque(destino), 0.7, FONDO.memoria + FONDO_DE_NUMERO / 2],
    hasta: [xDelHueco(Math.max(0, huecos.indexOf(destino))), 0.7, FONDO.medio - FONDO_DE_NUMERO / 2],
    radio: 0.1,
    arco: 2.4,
    material: ultimo?.viaje === true ? 'dato' : 'papel',
    luz: ultimo?.viaje === true ? 1 : 0,
    aparte: [0, 3.5, 0],
    turno: turnoDe('externa', 1),
  };
  return [
    tablero('externa', 'Memoria externa'),
    estante,
    ...originales,
    ...huecosDeCerca,
    ...copias,
    camino,
    ...pila('externa', viajes),
  ];
}

/** Al separarse sube más que las memorias, que si no la taparían. */
const SUBE_EL_ENCARGO: V3 = [0, 6, -4];

/** La tira de arriba, con los números en el orden en que se piden. El que lleva luz es el último que se ha sumado. */
function encargo({ sumados, orden }: Estado): readonly Solido[] {
  const z = -13;
  const ancho = 1.9;
  const fichas = Array.from({ length: NUMEROS }, (_, lugar): Solido => {
    const numero = numeroEn(lugar, orden);
    return {
      id: `pedido-${String(numero)}`,
      pieza: 'encargo/orden',
      forma: 'caja',
      en: [(lugar - (NUMEROS - 1) / 2) * ancho, lugar < sumados ? 0.2 : 0.5, z],
      mide: [ancho - 0.2, 0.2, 1.8],
      material: 'papel',
      tono: lugar < sumados ? -0.35 : 0.4,
      luz: lugar === sumados - 1 ? 1 : 0,
      impresos: [{ texto: String(numero), en: [0, 0], cuerpo: 1.26, letra: 'codigo' }],
      aparte: SUBE_EL_ENCARGO,
    };
  });
  return [
    {
      id: 'encargo',
      pieza: 'encargo',
      forma: 'caja',
      en: [0, 0, z],
      mide: [NUMEROS * ancho + 1, 0.2, 2.8],
      material: 'carton',
      aparte: SUBE_EL_ENCARGO,
    },
    ...fichas,
  ];
}

export function montaje(estado: Estado): Montaje {
  const cuentas = contar(estado);
  return {
    metros: 0.01,
    pose: { mira: [0.7, 1, 0], distancia: 115, grados: -10, altura: 46 },
    solidos: [...encargo(estado), ...mesaRam(cuentas), ...mesaPalabra(cuentas), ...mesaExterna(cuentas)],
  };
}

const PASOS: Readonly<
  Record<string, { readonly orden: Estado['orden']; readonly sumados: readonly number[] }>
> = {
  'un-numero': { orden: 'seguidos', sumados: [0, 1, 1, 1, 1, 1, 0, 1, 1] },
  'uno-detras-de-otro': { orden: 'seguidos', sumados: [4, 16, 16, 5, 16] },
  'a-saltos': { orden: 'a-saltos', sumados: [5, 16, 16, 4, 4, 16] },
};

/** En qué estado está el dibujo en cada paso de los recorridos de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const pasos = PASOS[recorrido];
  const sumados = pasos?.sumados[paso];
  if (pasos === undefined || sumados === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { orden: pasos.orden, sumados };
}
