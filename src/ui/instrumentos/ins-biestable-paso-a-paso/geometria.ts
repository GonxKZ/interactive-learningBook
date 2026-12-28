/**
 * Dónde va cada puerta, cada mando y cada cable. Los cuatro circuitos miden lo mismo de ancho, así que la letra y los
 * tubos salen iguales en todos, y cada uno tiene el alto que necesita.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Estado, IdCircuito } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';

export type Punto = readonly [x: number, y: number];

export interface PuertaPuesta {
  readonly id: IdPieza;
  readonly forma: 'nand' | 'inversor';
  readonly en: Punto;
  /** Los grados que se gira hacia la derecha. Con cero, da hacia la derecha. */
  readonly gira: number;
  /** La mitad de lo que mide el cuerpo, igual de ancho que de alto. */
  readonly medio: number;
}

export interface Cable {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly puntos: readonly Punto[];
}

export interface Rotulo {
  readonly texto: string;
  readonly en: Punto;
}

/** Una entrada, con lo que la sube y la baja. */
export interface MandoPuesto {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly en: Punto;
}

/** Un latch metido en su caja, con la compuerta por la que le entra el dato. */
export interface CajaDeLatch {
  /** `null` si el circuito es solo ese latch, y entonces la caja no se toca. */
  readonly id: IdPieza | null;
  readonly prefijo: string;
  /** Quien le da permiso. */
  readonly permiso: IdPieza;
  readonly en: Punto;
  readonly mide: Punto;
  /** El sitio del tubo del dato que tapa la compuerta. */
  readonly compuerta: Punto;
}

export interface Plano {
  readonly alto: number;
  readonly puertas: readonly PuertaPuesta[];
  readonly cables: readonly Cable[];
  readonly mandos: readonly MandoPuesto[];
  readonly cajas: readonly CajaDeLatch[];
  readonly rotulos: readonly Rotulo[];
  /** Lo que sale del circuito, con su nombre al final. */
  readonly salidas: readonly { readonly de: IdPieza; readonly puntos: readonly Punto[] }[];
}

export const ANCHO = 248;
export const TUBO = 4;
export const MANDO = { ancho: 30, alto: 38 } as const;
const BURBUJA = 2.4;
/** Del centro de una puerta a cada una de sus dos entradas, en partes de su mitad. */
const ENTRE_ENTRADAS = 0.45;

/** El extremo de la burbuja, por donde sale lo que contesta una puerta. */
export function saleDe({ en: [x, y], gira, medio }: Pick<PuertaPuesta, 'en' | 'gira' | 'medio'>): Punto {
  const angulo = (gira * Math.PI) / 180;
  const lejos = medio + 2 * BURBUJA;
  return [x + lejos * Math.cos(angulo), y + lejos * Math.sin(angulo)];
}

const haciaLaDerecha = (id: IdPieza, en: Punto, medio: number): PuertaPuesta => ({
  id,
  forma: 'nand',
  en,
  gira: 0,
  medio,
});

/** La altura de las dos entradas de una puerta que da hacia la derecha: la de arriba y la de abajo. */
const entradasDe = ({ en: [x, y], medio }: PuertaPuesta): { readonly una: Punto; readonly otra: Punto } => ({
  una: [x - medio, y - ENTRE_ENTRADAS * medio],
  otra: [x - medio, y + ENTRE_ENTRADAS * medio],
});

/* — Dos puertas cruzadas ——————————————————————————————————————————————————————— */

interface Cruzadas {
  readonly q: PuertaPuesta;
  readonly barra: PuertaPuesta;
  /** Por dónde baja o sube cada salida para volver: a la derecha de las puertas y a la izquierda. */
  readonly derecha: number;
  readonly izquierda: number;
}

/** La salida de cada una vuelve a la entrada de la otra, y los dos cables se cruzan entre medias. */
function cruzar({ q, barra, derecha, izquierda }: Cruzadas): readonly Cable[] {
  const arriba = q.en[1] + q.medio + TUBO;
  const abajo = barra.en[1] - barra.medio - TUBO;
  const [deQ, deBarra] = [saleDe(q), saleDe(barra)];
  const [enQ, enBarra] = [entradasDe(q).otra, entradasDe(barra).una];
  return [
    {
      desde: q.id,
      hacia: barra.id,
      puntos: [
        deQ,
        [derecha, deQ[1]],
        [derecha, arriba],
        [izquierda, abajo],
        [izquierda, enBarra[1]],
        enBarra,
      ],
    },
    {
      desde: barra.id,
      hacia: q.id,
      puntos: [
        deBarra,
        [derecha, deBarra[1]],
        [derecha, abajo],
        [izquierda, arriba],
        [izquierda, enQ[1]],
        enQ,
      ],
    },
  ];
}

/* — Un latch ———————————————————————————————————————————————————————————————————— */

interface Talla {
  readonly medio: number;
  /** Lo que hay de un cable al de al lado. */
  readonly entre: number;
}

interface PropsDeLatch {
  readonly prefijo: string;
  readonly dato: IdPieza;
  readonly permiso: IdPieza;
  /** La esquina de su caja. */
  readonly en: Punto;
  readonly alto: number;
  /** Las alturas de las dos filas de puertas. */
  readonly filas: readonly [arriba: number, abajo: number];
  readonly talla: Talla;
  /** Por dónde llegan el dato y el permiso hasta la caja. */
  readonly traeElDato: readonly Punto[];
  readonly traeElPermiso: readonly Punto[];
}

/** Lo ancho que es un latch: dos puertas, y sitio para los cables que van entre ellas. */
const anchoDeLatch = ({ medio, entre }: Talla): number => 4 * medio + 4 * BURBUJA + 6.8 * entre - 1;

function ponerLatch(props: PropsDeLatch) {
  const { prefijo, dato, permiso, filas, talla } = props;
  const { medio, entre } = talla;
  const [x0, y0] = props.en;
  const [arriba, abajo] = filas;
  // De izquierda a derecha: el permiso, el cable que va de una puerta de mando a la otra, y las puertas de mando.
  const permisoX = x0 + entre;
  const mandoX = x0 + 2 * entre;
  const primera = x0 + 3 * entre - 1 + medio;
  const pone = haciaLaDerecha(`${prefijo}pone`, [primera, arriba], medio);
  const quita = haciaLaDerecha(`${prefijo}quita`, [primera, abajo], medio);
  // Y después, lo que baja de la de poner, lo que vuelve de las cruzadas, y las cruzadas.
  const salto = saleDe(pone)[0] + 0.62 * entre;
  const vuelve = salto + entre;
  const segunda = vuelve + 0.85 * entre + medio;
  const q = haciaLaDerecha(`${prefijo}q`, [segunda, arriba], medio);
  const barra = haciaLaDerecha(`${prefijo}q-barra`, [segunda, abajo], medio);
  const derecha = saleDe(q)[0] + 0.62 * entre;
  const enMedio = (arriba + abajo) / 2;

  const dePone = saleDe(pone);
  const deQuita = saleDe(quita);
  const altoDelDato = entradasDe(pone).una[1];
  const cables: readonly Cable[] = [
    { desde: dato, hacia: pone.id, puntos: [...props.traeElDato, entradasDe(pone).una] },
    {
      desde: permiso,
      hacia: pone.id,
      puntos: [...props.traeElPermiso, [permisoX, entradasDe(pone).otra[1]], entradasDe(pone).otra],
    },
    {
      desde: permiso,
      hacia: quita.id,
      puntos: [...props.traeElPermiso, [permisoX, entradasDe(quita).otra[1]], entradasDe(quita).otra],
    },
    {
      desde: pone.id,
      hacia: quita.id,
      puntos: [
        dePone,
        [salto, dePone[1]],
        [salto, enMedio],
        [mandoX, enMedio],
        [mandoX, entradasDe(quita).una[1]],
        entradasDe(quita).una,
      ],
    },
    {
      desde: pone.id,
      hacia: q.id,
      puntos: [dePone, [salto, dePone[1]], [salto, entradasDe(q).una[1]], entradasDe(q).una],
    },
    {
      desde: quita.id,
      hacia: barra.id,
      puntos: [deQuita, [salto, deQuita[1]], [salto, entradasDe(barra).otra[1]], entradasDe(barra).otra],
    },
    ...cruzar({ q, barra, derecha, izquierda: vuelve }),
  ];
  const caja: Omit<CajaDeLatch, 'id'> = {
    prefijo,
    permiso,
    en: [x0, y0],
    mide: [anchoDeLatch(talla), props.alto],
    compuerta: [x0, altoDelDato],
  };
  return { puertas: [pone, quita, q, barra], cables, caja, permisoX, derecha };
}

/* — Los circuitos ——————————————————————————————————————————————————————————————— */

const DEL_MANDO = MANDO.ancho / 2;

function planoDelAnillo(inversores: number): Plano {
  const alto = 150;
  const centro: Punto = [ANCHO / 2, alto / 2];
  const medio = Math.min(17, 52 / Math.sqrt(inversores) - 4);
  const radio = alto / 2 - medio - 4;
  const en = (angulo: number, lejos: number): Punto => [
    centro[0] + lejos * Math.cos(angulo),
    centro[1] + lejos * Math.sin(angulo),
  ];
  const anguloDe = (lugar: number): number => (2 * Math.PI * lugar) / inversores - Math.PI / 2;
  const puertas = Array.from({ length: inversores }, (_, lugar): PuertaPuesta => ({
    id: `c${lugar + 1}`,
    forma: 'inversor',
    en: en(anguloDe(lugar), radio),
    gira: (360 * lugar) / inversores,
    medio,
  }));
  const cables = puertas.flatMap((puerta, lugar): readonly Cable[] => {
    const siguiente = puertas[(lugar + 1) % inversores];
    if (siguiente === undefined) return [];
    const [sale, entra] = [medio + 2 * BURBUJA, medio].map((lejos) => Math.atan(lejos / radio));
    const desde = anguloDe(lugar) + (sale ?? 0);
    const hasta = anguloDe(lugar + 1) - (entra ?? 0);
    const TROZOS = 16;
    const gira = (siguiente.gira * Math.PI) / 180;
    const lomo: Punto = [siguiente.en[0] - medio * Math.cos(gira), siguiente.en[1] - medio * Math.sin(gira)];
    const curva = Array.from({ length: TROZOS - 1 }, (_, i) =>
      en(desde + ((hasta - desde) * (i + 1)) / TROZOS, radio),
    );
    return [{ desde: puerta.id, hacia: siguiente.id, puntos: [saleDe(puerta), ...curva, lomo] }];
  });
  return {
    alto,
    puertas,
    cables,
    mandos: [],
    cajas: [],
    rotulos: puertas.map((_, lugar) => ({
      texto: `${lugar + 1}.º`,
      en: en(anguloDe(lugar), radio - medio - 11),
    })),
    salidas: [],
  };
}

function planoDelSr(): Plano {
  const medio = 20;
  const [arriba, abajo] = [44, 122];
  const q = haciaLaDerecha('q', [130, arriba], medio);
  const barra = haciaLaDerecha('q-barra', [130, abajo], medio);
  const [derecha, izquierda] = [172, 92];
  const [enS, enR] = [entradasDe(q).una, entradasDe(barra).otra];
  return {
    alto: 152,
    puertas: [q, barra],
    cables: [
      { desde: 's', hacia: 'q', puntos: [[2 * DEL_MANDO, enS[1]], enS] },
      { desde: 'r', hacia: 'q-barra', puntos: [[2 * DEL_MANDO, enR[1]], enR] },
      ...cruzar({ q, barra, derecha, izquierda }),
    ],
    mandos: [
      { id: 's', nombre: 'S̄', en: [DEL_MANDO, 46] },
      { id: 'r', nombre: 'R̄', en: [DEL_MANDO, 126] },
    ],
    cajas: [],
    rotulos: [
      { texto: 'Q', en: [232, arriba] },
      { texto: 'Q̄', en: [232, abajo] },
    ],
    salidas: [
      {
        de: 'q',
        puntos: [
          [derecha, arriba],
          [218, arriba],
        ],
      },
      {
        de: 'q-barra',
        puntos: [
          [derecha, abajo],
          [218, abajo],
        ],
      },
    ],
  };
}

function planoDelLatch(): Plano {
  const talla: Talla = { medio: 18, entre: 9 };
  const filas = [60, 122] as const;
  const x = 62;
  const altoDelDato = filas[0] - ENTRE_ENTRADAS * talla.medio;
  const altoDelPermiso = filas[1] + ENTRE_ENTRADAS * talla.medio;
  const latch = ponerLatch({
    prefijo: '',
    dato: 'd',
    permiso: 'permiso',
    en: [x, 20],
    alto: 140,
    filas,
    talla,
    traeElDato: [[2 * DEL_MANDO, altoDelDato]],
    traeElPermiso: [
      [2 * DEL_MANDO, altoDelPermiso],
      [x + talla.entre, altoDelPermiso],
    ],
  });
  const [pone, quita] = latch.puertas;
  const fin = 224;
  return {
    alto: 162,
    puertas: latch.puertas,
    cables: latch.cables,
    mandos: [
      { id: 'd', nombre: 'D', en: [DEL_MANDO, 58] },
      { id: 'permiso', nombre: 'permiso', en: [DEL_MANDO, 134] },
    ],
    cajas: [{ ...latch.caja, id: null }],
    rotulos: [
      { texto: 'poner', en: [pone?.en[0] ?? 0, 32] },
      { texto: 'quitar', en: [quita?.en[0] ?? 0, 151] },
      { texto: 'Q', en: [236, filas[0]] },
      { texto: 'Q̄', en: [236, filas[1]] },
    ],
    salidas: [
      {
        de: 'q',
        puntos: [
          [latch.derecha, filas[0]],
          [fin, filas[0]],
        ],
      },
      {
        de: 'q-barra',
        puntos: [
          [latch.derecha, filas[1]],
          [fin, filas[1]],
        ],
      },
    ],
  };
}

function planoDelFlanco(): Plano {
  const talla: Talla = { medio: 14, entre: 6 };
  const filas = [42, 90] as const;
  const [y, alto] = [18, 90];
  const ancho = anchoDeLatch(talla);
  const segundoX = ANCHO - ancho - 0.5;
  const primeroX = segundoX - ancho - 3;
  const altoDelDato = filas[0] - ENTRE_ENTRADAS * talla.medio;
  // El reloj corre por debajo de las dos cajas. A la primera sube por el inversor, y a la segunda, tal cual.
  const altoDelReloj = 147;
  const inversor: PuertaPuesta = {
    id: 'sin-reloj',
    forma: 'inversor',
    en: [primeroX + 34, 130],
    gira: -90,
    medio: 14,
  };
  const alSubir = saleDe(inversor);
  const primeroSubeEn = primeroX + talla.entre;
  const segundoSubeEn = segundoX + talla.entre;
  const primero = ponerLatch({
    prefijo: 'primero/',
    dato: 'd',
    permiso: 'sin-reloj',
    en: [primeroX, y],
    alto,
    filas,
    talla,
    traeElDato: [[2 * DEL_MANDO, altoDelDato]],
    traeElPermiso: [alSubir, [primeroSubeEn, alSubir[1]]],
  });
  const salida = [...primero.puertas].find(({ id }) => id === 'primero/q') ?? inversor;
  const pasaEn = segundoX - 3;
  const segundo = ponerLatch({
    prefijo: 'segundo/',
    dato: 'primero/q',
    permiso: 'reloj',
    en: [segundoX, y],
    alto,
    filas,
    talla,
    traeElDato: [saleDe(salida), [pasaEn, filas[0]], [pasaEn, altoDelDato]],
    traeElPermiso: [
      [2 * DEL_MANDO, altoDelReloj],
      [segundoSubeEn, altoDelReloj],
    ],
  });
  const debajoDelInversor: Punto = [inversor.en[0], inversor.en[1] + inversor.medio];
  return {
    alto: 153,
    puertas: [inversor, ...primero.puertas, ...segundo.puertas],
    cables: [
      {
        desde: 'reloj',
        hacia: 'sin-reloj',
        puntos: [[2 * DEL_MANDO, altoDelReloj], [inversor.en[0], altoDelReloj], debajoDelInversor],
      },
      ...primero.cables,
      ...segundo.cables,
    ],
    mandos: [
      { id: 'd', nombre: 'D', en: [DEL_MANDO, 46] },
      { id: 'reloj', nombre: 'reloj', en: [DEL_MANDO, 130] },
    ],
    cajas: [
      { ...primero.caja, id: 'primero' },
      { ...segundo.caja, id: 'segundo' },
    ],
    rotulos: [],
    salidas: [],
  };
}

const PLANOS: Readonly<Record<Exclude<IdCircuito, 'anillo'>, Plano>> = {
  sr: planoDelSr(),
  latch: planoDelLatch(),
  flanco: planoDelFlanco(),
};

export const planoDe = ({ circuito, inversores }: Pick<Estado, 'circuito' | 'inversores'>): Plano =>
  circuito === 'anillo' ? planoDelAnillo(inversores) : PLANOS[circuito];

/** El camino de un cable, para `<path>`. */
export const trazo = (puntos: readonly Punto[]): string =>
  puntos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${Number(x.toFixed(2))} ${Number(y.toFixed(2))}`).join('');
