/**
 * Dos pisos. Arriba está la memoria y abajo el disco, y entre las páginas de uno y de otro, el registro: una cinta en la
 * que cada apunte es un bloque. El color dice de qué página es. El LSN de una página es del color de sus apuntes, y es el
 * número del último que lleva dentro. Lo que no ha llegado al disco está en el aire.
 *
 * Lo que pasa en cada caso se ha comprobado con `ejemplos/registro-y-recuperacion/motor`, el programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Pagina = 0 | 1 | 2;
/**
 * El color de cada página. El motor pone la letra negra o blanca según lo clara que vea la cara, y aquí ninguna anda cerca
 * del cambio: si no, según les diera la luz, dos bloques iguales la llevarían distinta. Tampoco brilla ninguno tanto como
 * para parecer papel.
 */
const COLOR: Readonly<Record<Pagina, { readonly material: Material; readonly tono: number }>> = {
  0: { material: 'cobre', tono: 0.3 },
  1: { material: 'resina', tono: 0 },
  2: { material: 'oxido', tono: -0.7 },
};

interface Apunte {
  /** De quién es, o de qué habla si es del punto de control. */
  readonly de: string;
  readonly pagina?: Pagina;
  readonly confirma?: boolean;
  /** El que deshace, si es de compensación. */
  readonly deshace?: number;
  readonly pieza?: string;
}
/** Los que imprime `ver.py historia`, por orden. */
const APUNTES: readonly Apunte[] = [
  { de: 'T1', pagina: 0 },
  { de: 'T2', pagina: 2 },
  { de: 'T1', pagina: 1 },
  { de: 'T1', confirma: true },
  { de: '', pieza: 'registro/punto' },
  { de: 'T2', pieza: 'registro/punto' },
  { de: 'p2', pieza: 'registro/punto' },
  { de: 'p1', pieza: 'registro/punto' },
  { de: '', pieza: 'registro/punto' },
  { de: 'T3', pagina: 1 },
  { de: 'T2', pagina: 0 },
  { de: 'T3', pagina: 2 },
  { de: 'T3', confirma: true },
  { de: 'T2', pagina: 1, pieza: 'registro/apunte' },
  { de: 'T4', pagina: 1 },
  { de: 'T4', confirma: true, pieza: 'registro/confirma' },
  { de: 'T5', pagina: 0, pieza: 'registro/pendiente' },
];
const hasta = (cuantos: number): readonly Apunte[] => APUNTES.slice(0, cuantos);
/** Los que escribe `ver.py recupera` al deshacer lo de la transacción 2. */
const DESHACE: readonly Apunte[] = [
  { de: 'T2', pagina: 1, deshace: 14 },
  { de: 'T2', pagina: 0, deshace: 11 },
  { de: 'T2', pagina: 2, deshace: 2 },
];

interface Copia {
  readonly pagina: Pagina;
  readonly lsn: number;
  readonly saldos: readonly [string, string];
}
const CUENTAS = { 0: ['ana', 'bea'], 1: ['caro', 'dani'], 2: ['eva', 'fran'] } as const;
/** Una página con lo que tiene cuando lleva dentro hasta ese apunte. */
const copia = (pagina: Pagina, lsn: number, uno: number, otro: number): Copia => ({
  pagina,
  lsn,
  saldos: [`${CUENTAS[pagina][0]} ${String(uno)}`, `${CUENTAS[pagina][1]} ${String(otro)}`],
});
const P0_CON_1 = copia(0, 1, 70, 100);
const P0_CON_11 = copia(0, 11, 70, 120);
const P0_CON_17 = copia(0, 17, 69, 120);
const P0_ARREGLADA = copia(0, 18, 70, 100);
const P1_CON_3 = copia(1, 3, 130, 100);
const P1_CON_10 = copia(1, 10, 130, 90);
const P1_CON_15 = copia(1, 15, 160, 95);
const P1_ARREGLADA = copia(1, 17, 130, 95);
const P2_CON_2 = copia(2, 2, 50, 100);
const P2_CON_12 = copia(2, 12, 50, 110);
const P2_ARREGLADA = copia(2, 19, 100, 110);

interface Tablas {
  /** Las transacciones a medias, con su último apunte. */
  readonly activas: readonly (readonly [string, number])[];
  /** Las páginas sucias, y desde qué apunte. */
  readonly sucias: readonly (readonly [Pagina, number])[];
}

export interface Estado {
  /** Los apuntes que hay, y hasta cuál están en el disco. */
  readonly registro: readonly Apunte[];
  readonly enElDisco: number;
  /** El 17 estaba llegando y se ha quedado a medias. */
  readonly partido?: boolean;
  /** Dónde empieza el último punto de control, según el comienzo del archivo. Cero si no hay ninguno. */
  readonly punto: number;
  /** Las dos páginas que caben en la memoria. */
  readonly memoria: readonly [Copia | null, Copia | null];
  readonly tablas: Tablas | null;
  readonly disco: readonly [Copia, Copia, Copia];
  /** La que ha bajado al disco en este caso y la que acaba de subir. */
  readonly baja?: Pagina;
  readonly sube?: Pagina;
  /** La página cuyo LSN se compara con el último apunte del disco. */
  readonly compara?: Pagina;
  /**
   * Lo que dice el letrero de la compuerta, que está en la memoria y también se pierde. Si es nulo, nadie mira nada
   * antes de sacar una página.
   */
  readonly compuerta: string | null;
  readonly abierta?: boolean;
  /** Qué apuntes se hacen otra vez en la página 1, y de cuál se salta a cuál para deshacer. */
  readonly rehace?: readonly number[];
  readonly saltos?: readonly (readonly [number, number])[];
  /** Otros apuntes de los que se habla. */
  readonly marca?: readonly number[];
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  registro: APUNTES,
  enElDisco: 16,
  punto: 5,
  memoria: [P0_CON_17, P1_CON_15],
  tablas: {
    activas: [
      ['T2', 14],
      ['T5', 17],
    ],
    sucias: [
      [1, 14],
      [0, 17],
    ],
  },
  disco: [P0_CON_11, P1_CON_10, P2_CON_12],
  compuerta: 'hasta 16',
  luces: [],
};
/** La 0 acaba de subir del disco y nadie la ha cambiado todavía. */
const ANTES_DEL_17: Estado = {
  ...REPOSO,
  registro: hasta(16),
  memoria: [P0_CON_11, P1_CON_15],
  tablas: { activas: [['T2', 14]], sucias: [[1, 14]] },
};
/** Como estaba todo justo después del apunte 15: la 0 aún no había vuelto a la memoria y la 2 no había salido. */
const TRAS_EL_15: Estado = {
  ...REPOSO,
  registro: hasta(15),
  enElDisco: 13,
  memoria: [P2_CON_12, P1_CON_15],
  tablas: {
    activas: [
      ['T2', 14],
      ['T4', 15],
    ],
    sucias: [
      [2, 12],
      [1, 14],
    ],
  },
  disco: [P0_CON_11, P1_CON_10, P2_CON_2],
  compuerta: 'hasta 13',
};
const TRAS_EL_16: Estado = {
  ...TRAS_EL_15,
  registro: hasta(16),
  enElDisco: 16,
  tablas: {
    activas: [['T2', 14]],
    sucias: [
      [2, 12],
      [1, 14],
    ],
  },
  compuerta: 'hasta 16',
};
/** La transacción 1 acaba de confirmar, y solo ha salido una página. */
const TRAS_EL_4: Estado = {
  registro: hasta(4),
  enElDisco: 4,
  punto: 0,
  memoria: [P2_CON_2, P1_CON_3],
  tablas: {
    activas: [['T2', 2]],
    sucias: [
      [2, 2],
      [1, 3],
    ],
  },
  disco: [P0_CON_1, copia(1, 0, 100, 100), copia(2, 0, 100, 100)],
  compuerta: 'hasta 4',
  luces: [],
};
/** Se va la luz: de la memoria no queda nada. */
const cortado = (estado: Estado): Estado => ({
  ...estado,
  registro: estado.registro.slice(0, estado.enElDisco),
  memoria: [null, null],
  tablas: null,
  compuerta: estado.compuerta === null ? null : '',
});
const CORTE = cortado(REPOSO);
/** Lo que sale de leer desde el punto de control hasta el 16. */
const DEL_ANALISIS: Tablas = {
  activas: [['T2', 14]],
  sucias: [
    [2, 2],
    [1, 3],
    [0, 11],
  ],
};
/** Ya se ha rehecho lo que faltaba. */
const REHECHO: Estado = {
  ...CORTE,
  memoria: [P2_CON_12, P1_CON_15],
  tablas: { activas: [['T2', 14]], sucias: [[1, 14]] },
  compuerta: 'hasta 16',
};
/** Se va a deshacer el 14, y el apunte que lo cuenta ocupa el sitio del 17 de antes. */
const APUNTADO_EL_17: Estado = {
  ...REHECHO,
  registro: [...hasta(16), ...DESHACE.slice(0, 1)],
  tablas: { activas: [['T2', 17]], sucias: [[1, 14]] },
};
/** Un segundo corte, con dos cambios ya deshechos y apuntados. */
const OTRO_CORTE: Estado = {
  ...CORTE,
  registro: [...hasta(16), ...DESHACE.slice(0, 2)],
  enElDisco: 18,
};
/** Deshecho todo lo de la transacción 2. La página 1 ha salido para hacerle sitio a la 2. */
const ARREGLADO: Estado = {
  ...CORTE,
  registro: [...hasta(16), ...DESHACE],
  enElDisco: 19,
  memoria: [P0_ARREGLADA, P2_ARREGLADA],
  tablas: {
    activas: [['T2', 19]],
    sucias: [
      [0, 18],
      [2, 19],
    ],
  },
  disco: [P0_CON_11, P1_ARREGLADA, P2_CON_12],
  baja: 1,
  compuerta: 'hasta 19',
};
/** La página 0 ha salido sin que nadie mirase el registro. */
const SIN_MIRAR: Estado = {
  ...REPOSO,
  memoria: [null, P1_CON_15],
  tablas: {
    activas: [
      ['T2', 14],
      ['T5', 17],
    ],
    sucias: [[1, 14]],
  },
  disco: [P0_CON_17, P1_CON_10, P2_CON_12],
  baja: 0,
  compuerta: null,
};
/** De la página 0 han llegado los ocho primeros bytes, que son el LSN. */
const A_MEDIAS: Estado = {
  ...CORTE,
  registro: APUNTES,
  enElDisco: 17,
  disco: [copia(0, 17, 70, 120), P1_CON_10, P2_CON_12],
  baja: 0,
};

export const estadoDelPaso = pasosDe<Estado>({
  'un-cambio': [
    { ...ANTES_DEL_17, luces: ['memoria/pagina-0'] },
    { ...ANTES_DEL_17, registro: APUNTES, luces: ['registro/pendiente'] },
    {
      ...ANTES_DEL_17,
      registro: APUNTES,
      memoria: [P0_CON_17, P1_CON_15],
      luces: ['memoria/pagina-0'],
    },
    { ...REPOSO, luces: ['memoria/tablas'] },
  ],
  'cobrar-de-una-promesa': [
    { ...TRAS_EL_15, luces: ['memoria/pagina-1'] },
    { ...TRAS_EL_16, luces: ['registro/confirma'] },
    { ...CORTE, baja: 2, luces: ['disco/pagina-1'] },
    { ...REHECHO, baja: 2, rehace: [14, 15], luces: ['registro/en-el-disco'] },
  ],
  'confirmar-juntas': [
    { ...TRAS_EL_15, registro: hasta(16), luces: ['registro/confirma'] },
    {
      ...REPOSO,
      registro: [...APUNTES, { de: 'T5', confirma: true }],
      enElDisco: 13,
      tablas: {
        activas: [
          ['T2', 14],
          ['T4', 15],
          ['T5', 17],
        ],
        sucias: [
          [1, 14],
          [0, 17],
        ],
      },
      baja: 2,
      compuerta: 'hasta 13',
      luces: ['registro/pendiente'],
    },
    {
      ...REPOSO,
      registro: [...APUNTES, { de: 'T5', confirma: true }],
      enElDisco: 18,
      tablas: {
        activas: [['T2', 14]],
        sucias: [
          [1, 14],
          [0, 17],
        ],
      },
      baja: 2,
      compuerta: 'hasta 18',
      luces: ['registro/confirma', 'registro/pendiente'],
    },
  ],
  'sale-sin-esperar': [
    { ...TRAS_EL_16, luces: ['memoria'] },
    { ...TRAS_EL_16, compara: 2, compuerta: '12 < 16', abierta: true, luces: ['compuerta'] },
    {
      ...ANTES_DEL_17,
      memoria: [null, P1_CON_15],
      baja: 2,
      luces: ['disco/pagina-2'],
    },
    { ...ANTES_DEL_17, baja: 2, sube: 0, luces: ['memoria/pagina-0'] },
  ],
  'echar-una-pagina': [
    { ...REPOSO, luces: ['memoria/pagina-0'] },
    { ...REPOSO, compara: 0, compuerta: '17 > 16', luces: ['compuerta'] },
    {
      ...REPOSO,
      enElDisco: 17,
      compara: 0,
      compuerta: '17 = 17',
      abierta: true,
      luces: ['registro/pendiente'],
    },
    {
      ...REPOSO,
      enElDisco: 17,
      memoria: [null, P1_CON_15],
      tablas: {
        activas: [
          ['T2', 14],
          ['T5', 17],
        ],
        sucias: [[1, 14]],
      },
      disco: [P0_CON_17, P1_CON_10, P2_CON_12],
      baja: 0,
      compuerta: 'hasta 17',
      luces: ['disco/pagina-0'],
    },
  ],
  'sin-mirar': [
    { ...REPOSO, compuerta: null, luces: ['memoria/pagina-0'] },
    { ...SIN_MIRAR, luces: ['disco/pagina-0'] },
    { ...cortado(SIN_MIRAR), compara: 0, luces: [] },
    {
      ...ARREGLADO,
      memoria: [copia(0, 18, 69, 100), P2_ARREGLADA],
      disco: [P0_CON_17, P1_ARREGLADA, P2_CON_12],
      compuerta: null,
      luces: ['memoria/pagina-0'],
    },
  ],
  'hacer-el-punto': [
    { ...TRAS_EL_4, luces: ['memoria/tablas'] },
    { ...TRAS_EL_4, registro: hasta(9), luces: ['registro/punto'] },
    { ...TRAS_EL_4, registro: hasta(9), enElDisco: 9, compuerta: 'hasta 9', luces: ['registro/punto'] },
    {
      ...TRAS_EL_4,
      registro: hasta(9),
      enElDisco: 9,
      punto: 5,
      compuerta: 'hasta 9',
      luces: ['registro/comienzo'],
    },
  ],
  'punto-a-medias': [
    { ...cortado(TRAS_EL_4), registro: hasta(7), enElDisco: 7, luces: ['registro/punto'] },
    {
      ...cortado(TRAS_EL_4),
      registro: hasta(7),
      enElDisco: 7,
      tablas: {
        activas: [['T2', 2]],
        sucias: [
          [0, 1],
          [2, 2],
          [1, 3],
        ],
      },
      compuerta: 'hasta 7',
      luces: ['registro/comienzo'],
    },
  ],
  'quitar-lo-que-sobra': [
    { ...CORTE, luces: ['disco/pagina-2'] },
    { ...CORTE, tablas: DEL_ANALISIS, compuerta: 'hasta 16', luces: ['registro/punto'] },
    {
      ...REHECHO,
      saltos: [
        [14, 11],
        [11, 2],
      ],
      luces: ['registro/apunte'],
    },
    { ...APUNTADO_EL_17, marca: [17], luces: ['registro/apunte'] },
    { ...APUNTADO_EL_17, memoria: [P2_CON_12, P1_ARREGLADA], luces: ['memoria/pagina-1'] },
    { ...ARREGLADO, luces: ['memoria', 'memoria/pagina-0'] },
  ],
  'otro-corte': [
    { ...OTRO_CORTE, marca: [17, 18], luces: [] },
    {
      ...OTRO_CORTE,
      tablas: { ...DEL_ANALISIS, activas: [['T2', 18]] },
      compuerta: 'hasta 18',
      luces: ['memoria/tablas'],
    },
    {
      ...OTRO_CORTE,
      memoria: [P0_ARREGLADA, P1_ARREGLADA],
      tablas: {
        activas: [['T2', 18]],
        sucias: [
          [1, 14],
          [0, 18],
        ],
      },
      compuerta: 'hasta 18',
      saltos: [[18, 2]],
      luces: [],
    },
    { ...ARREGLADO, luces: ['memoria'] },
  ],
  'apunte-a-medias': [
    { ...CORTE, partido: true, luces: ['registro/pendiente'] },
    { ...CORTE, compuerta: 'hasta 16', luces: ['compuerta'] },
    { ...APUNTADO_EL_17, marca: [17], luces: [] },
  ],
  'pagina-a-medias': [
    { ...A_MEDIAS, luces: ['disco/pagina-0'] },
    {
      ...A_MEDIAS,
      tablas: {
        activas: [
          ['T2', 14],
          ['T5', 17],
        ],
        sucias: DEL_ANALISIS.sucias,
      },
      compara: 0,
      compuerta: 'hasta 17',
      luces: ['registro/pendiente'],
    },
    {
      ...A_MEDIAS,
      registro: [...APUNTES, { de: 'T5', pagina: 0, deshace: 17 }],
      memoria: [copia(0, 18, 71, 120), P1_CON_15],
      tablas: {
        activas: [
          ['T2', 14],
          ['T5', 18],
        ],
        sucias: [
          [1, 14],
          [0, 18],
        ],
      },
      compuerta: 'hasta 17',
      luces: ['memoria/pagina-0'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

const CUERPO = 1.25;
/** El piso de la memoria, y el del disco. */
const PISO = { memoria: 3, disco: 0.5 } as const;
const BLOQUE = { paso: 1.8, ancho: 1.7, alto: 0.9, fondo: 3 } as const;
/** Lo que se apartan hacia la derecha los que esperan en el aire, para no tapar el último que ya ha llegado. */
const HUECO_EN_EL_AIRE = 0.6;
/** Lo que ocupan los diecisiete apuntes es lo que ocupan tres páginas. */
const DESDE = -12.3;
const COLUMNA = (BLOQUE.paso * APUNTES.length) / 3;
const enX = (columna: number): number => DESDE + (columna + 0.5) * COLUMNA;
const enLaCinta = (apunte: number): number => DESDE + (apunte - 0.5) * BLOQUE.paso;
const FILA = { memoria: -3.3, cinta: 2.2, disco: 7.2 } as const;
const HOJA = { ancho: 9.8, fondo: 5.5, bandeja: 0.3, papel: 6.9, lsn: 2.6 } as const;
const NOMBRE = { ancho: 6.6, x: DESDE - 0.3 - 3.3 } as const;
const IZQUIERDA = NOMBRE.x - NOMBRE.ancho / 2 - 0.3;
/** Un piso que llega hasta el sitio de ese apunte. */
const suelo = (apuntes: number): { readonly centro: number; readonly ancho: number } => {
  const derecha = DESDE + apuntes * BLOQUE.paso + 0.3;
  return { centro: (IZQUIERDA + derecha) / 2, ancho: derecha - IZQUIERDA };
};

const DE_LA_MEMORIA = { aparte: [0, 1.6, 0], turno: 0.2 } as const;
const DE_LA_CINTA = { aparte: [0, 1, 0], turno: 0.5 } as const;
const DEL_DISCO = { aparte: [0, 0.6, 0.6], turno: 0.7 } as const;

const luzDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1 : 0);

/** Los dos pisos, con el nombre de cada fila a la izquierda. El de abajo se alarga si el registro pasa del 17. */
function pisos(estado: Estado): readonly Solido[] {
  const { registro, enElDisco, punto } = estado;
  const nombre = (
    texto: string,
    pieza: string,
    [y, z]: readonly [number, number],
    hondo: number,
    mas: Mas,
  ): Solido =>
    caja(`nombre-${texto}`, pieza, [NOMBRE.x, y, z], [NOMBRE.ancho, 0.3, hondo], 'papel', {
      ...mas,
      impresos: [letra(texto, 1.4, [0, 0], { letra: 'interfaz' })],
    });
  const fondo = FILA.disco + HOJA.fondo / 2 + 0.5;
  const [arriba, abajo] = [suelo(APUNTES.length), suelo(Math.max(APUNTES.length, registro.length))];
  return [
    caja(
      'piso-de-la-memoria',
      'memoria',
      [arriba.centro, 0, -3.25],
      [arriba.ancho, PISO.memoria, 6.5],
      'plastico',
    ),
    caja('piso-del-disco', 'disco', [abajo.centro, 0, fondo / 2], [abajo.ancho, PISO.disco, fondo], 'oxido'),
    nombre('memoria', 'memoria', [PISO.memoria, FILA.memoria], 2.4, DE_LA_MEMORIA),
    nombre('registro', 'registro', [PISO.disco, FILA.cinta - 0.8], 1.8, DE_LA_CINTA),
    nombre('disco', 'disco', [PISO.disco, FILA.disco], 2.4, DEL_DISCO),
    caja(
      'comienzo',
      'registro/comienzo',
      [NOMBRE.x, PISO.disco, FILA.cinta + 0.95],
      [NOMBRE.ancho, 0.4, 1.5],
      'papel',
      {
        ...DE_LA_CINTA,
        tono: -0.12,
        luz: luzDe(estado, 'registro/comienzo'),
        impresos: [
          letra(punto === 0 ? 'sin punto' : `punto en el ${String(punto)}`, 1.15, [0, 0], {
            letra: 'interfaz',
          }),
        ],
      },
    ),
    ...([0, 1] as const).map((hueco) =>
      caja(
        `sitio-${String(hueco)}`,
        'memoria',
        [enX(hueco), PISO.memoria, FILA.memoria],
        [HOJA.ancho, 0.06, HOJA.fondo],
        'papel',
        { tono: -0.55 },
      ),
    ),
    caja(
      'cinta',
      'registro/en-el-disco',
      [enLaCinta((enElDisco + 1) / 2), PISO.disco, FILA.cinta],
      [enElDisco * BLOQUE.paso, 0.15, BLOQUE.fondo + 0.4],
      'carton',
    ),
  ];
}

/** Una página: la hoja con sus saldos y, a la derecha, su LSN. */
function hoja(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { pagina, lsn, saldos }: Copia,
  { luzDelLsn = 0, ...mas }: Mas & { readonly luz: number; readonly luzDelLsn?: number },
): readonly Solido[] {
  const encima = y + HOJA.bandeja;
  const luz = Math.max(mas.luz, luzDelLsn);
  return [
    caja(`${id}/bandeja`, pieza, [x, y, z], [HOJA.ancho, HOJA.bandeja, HOJA.fondo], COLOR[pagina].material, {
      ...mas,
      tono: COLOR[pagina].tono,
      luz: 0,
    }),
    caja(
      `${id}/hoja`,
      pieza,
      [x - (HOJA.ancho - HOJA.papel) / 2 + 0.15, encima, z],
      [HOJA.papel, 0.25, HOJA.fondo - 0.3],
      'papel',
      {
        ...mas,
        impresos: [
          letra(`página ${String(pagina)}`, CUERPO, [0, -1.6], { letra: 'interfaz' }),
          ...saldos.map((saldo, i) => letra(saldo, CUERPO, [0, 0.1 + i * 1.6])),
        ],
      },
    ),
    caja(
      `${id}/lsn`,
      pieza,
      [x + (HOJA.ancho - HOJA.lsn) / 2 - 0.15, encima, z],
      [HOJA.lsn, BLOQUE.alto, HOJA.fondo - 0.3],
      COLOR[pagina].material,
      {
        ...mas,
        tono: COLOR[pagina].tono,
        luz,
        impresos: [letra('LSN', 1.2, [0, -0.9]), letra(String(lsn), 1.5, [0, 0.8])],
      },
    ),
  ];
}

function paginas(estado: Estado): readonly Solido[] {
  const { memoria, disco, baja, sube, compara } = estado;
  // La que quiere salir está en la memoria. Si ya no hay memoria, se mira la del disco.
  const enLaMemoria = memoria.some((una) => una?.pagina === compara);
  return [
    ...memoria.flatMap((una, hueco) => {
      if (una === null) return [];
      const pieza = una.pagina === 2 ? 'memoria' : `memoria/pagina-${String(una.pagina)}`;
      return hoja(`viva-${String(una.pagina)}`, pieza, [enX(hueco), PISO.memoria + 0.06, FILA.memoria], una, {
        ...DE_LA_MEMORIA,
        luz: luzDe(estado, pieza),
        luzDelLsn: compara === una.pagina ? 1 : 0,
      });
    }),
    ...disco.flatMap((una) => {
      const pieza = `disco/pagina-${String(una.pagina)}`;
      // La que sale de la memoria es la misma hoja que llega al disco, si no se ha vuelto a subir una copia.
      const esLaMisma = baja === una.pagina && !memoria.some((otra) => otra?.pagina === una.pagina);
      return hoja(
        `${esLaMisma ? 'viva' : 'guardada'}-${String(una.pagina)}`,
        pieza,
        [enX(una.pagina), PISO.disco, FILA.disco],
        una,
        {
          ...DEL_DISCO,
          luz: luzDe(estado, pieza),
          luzDelLsn: compara === una.pagina && !enLaMemoria ? 1 : 0,
        },
      );
    }),
    ...(sube === undefined
      ? []
      : flecha(
          'sube',
          `disco/pagina-${String(sube)}`,
          // De margen a margen de la hoja, donde no hay letra.
          [enX(sube) + 1.4, PISO.disco + HOJA.bandeja + 0.25, FILA.disco - 2.35],
          [enX(sube) + 1.4, PISO.memoria + HOJA.bandeja + 0.45, FILA.memoria + 2.2],
          { arco: 2.2, radio: 0.14 },
          DEL_DISCO,
        )),
  ];
}

/** Los apuntes. Los que no han llegado al disco están encima de su sitio, a la altura de la memoria. */
function cinta(estado: Estado): readonly Solido[] {
  const { registro, enElDisco, partido = false, rehace = [], saltos = [], marca = [], compara } = estado;
  const losQueSeCuentan = new Set([...rehace, ...saltos.flat(), ...marca]);
  const bloque = ({ de, pagina, confirma = false, deshace, pieza }: Apunte, i: number): Solido => {
    const numero = i + 1;
    const llego = numero <= enElDisco;
    const suya = pieza ?? (llego ? 'registro/en-el-disco' : 'registro');
    const seSigue = losQueSeCuentan.has(numero) || (compara !== undefined && numero === enElDisco);
    const { material, tono } =
      pagina === undefined
        ? confirma
          ? ({ material: 'oro', tono: 0.25 } as const)
          : ({ material: 'papel', tono: -0.12 } as const)
        : COLOR[pagina];
    return caja(
      `${deshace === undefined ? 'apunte' : 'deshace'}-${String(numero)}`,
      suya,
      llego
        ? [enLaCinta(numero), PISO.disco + 0.15, FILA.cinta]
        : [enLaCinta(numero) + HUECO_EN_EL_AIRE, PISO.memoria, FILA.cinta],
      [BLOQUE.ancho, BLOQUE.alto, BLOQUE.fondo],
      material,
      {
        ...DE_LA_CINTA,
        tono,
        luz: seSigue || luzDe(estado, pieza ?? (llego ? '' : 'registro')) === 1 ? 1 : 0,
        // Uno de compensación dice a cuál deshace, en lugar de quién.
        impresos: [
          letra(String(numero), CUERPO, [0, -0.65]),
          ...(deshace === undefined
            ? de === ''
              ? []
              : [letra(de, CUERPO, [0, 0.8])]
            : [letra(`−${String(deshace)}`, 1.2, [0, 0.8])]),
        ],
      },
    );
  };
  const medio = enElDisco + 1;
  return [
    ...registro.map(bloque),
    // De un apunte que se queda a medias llega el principio.
    ...(partido
      ? [
          caja(
            `apunte-${String(medio)}`,
            'registro/pendiente',
            [enLaCinta(medio), PISO.disco + 0.15, FILA.cinta - BLOQUE.fondo / 4],
            [BLOQUE.ancho, BLOQUE.alto, BLOQUE.fondo / 2],
            COLOR[0].material,
            {
              ...DE_LA_CINTA,
              tono: COLOR[0].tono,
              luz: luzDe(estado, 'registro/pendiente'),
              impresos: [letra(String(medio), CUERPO)],
            },
          ),
        ]
      : []),
  ];
}

/** Una tabla de dos columnas: de quién o de qué página, y qué apunte. El apunte es del color de su página. */
function tablas({ tablas: suyas, luces, registro }: Estado): readonly Solido[] {
  if (suyas === null) return [];
  const luz = luces.includes('memoria/tablas') ? 1 : 0;
  const y = PISO.memoria + 0.15;
  const comun = { ...DE_LA_MEMORIA, luz };
  const una = (id: string, x: number, filas: readonly (readonly [string, number])[]): readonly Solido[] => [
    ...(filas.length === 0
      ? []
      : [
          caja(
            `${id}/fondo`,
            'memoria/tablas',
            [x, PISO.memoria, FILA.memoria + (filas.length - 3) * 0.9],
            [4.8, 0.15, filas.length * 1.8 + 0.15],
            'carton',
            comun,
          ),
        ]),
    ...filas.flatMap(([quien, apunte], i) => {
      const z = FILA.memoria + (i - 1) * 1.8;
      const pagina = registro[apunte - 1]?.pagina;
      return [
        caja(`${id}-${String(i)}/quien`, 'memoria/tablas', [x - 1.15, y, z], [2.2, 0.35, 1.65], 'papel', {
          ...comun,
          impresos: [letra(quien, CUERPO)],
        }),
        caja(
          `${id}-${String(i)}/apunte`,
          'memoria/tablas',
          [x + 1.15, y, z],
          [2.2, 0.35, 1.65],
          pagina === undefined ? 'papel' : COLOR[pagina].material,
          {
            ...comun,
            ...(pagina !== undefined && { tono: COLOR[pagina].tono }),
            impresos: [letra(String(apunte), CUERPO)],
          },
        ),
      ];
    }),
  ];
  return [
    ...una('activa', enX(2) - 2.55, suyas.activas),
    ...una(
      'sucia',
      enX(2) + 2.55,
      suyas.sucias.map(([pagina, apunte]) => [`p${String(pagina)}`, apunte] as const),
    ),
  ];
}

/** La barra que cierra el paso y el letrero que dice hasta dónde ha llegado el registro. */
function compuerta(estado: Estado): readonly Solido[] {
  const { compuerta: dice, abierta = false, registro, enElDisco } = estado;
  if (dice === null) return [];
  const luz = luzDe(estado, 'compuerta');
  const largo = 2 * COLUMNA - 0.6;
  const ancho = 8.4;
  // Los apuntes que esperan en el aire lo taparían: se aparta hasta el último que ya está en el disco.
  const libre = enLaCinta(enElDisco) + BLOQUE.ancho / 2 - ancho / 2;
  const x = registro.length > enElDisco ? Math.min(enX(0.5), libre) : enX(0.5);
  return [
    {
      id: 'barra',
      pieza: 'compuerta',
      forma: 'cilindro',
      en: [enX(0.5) - largo / 2, PISO.memoria + (abierta ? 0.05 : 0.5), -0.22],
      mide: [0.36, largo, 0.36],
      giro: [0, 0, -90],
      material: 'estaño',
      luz,
      ...DE_LA_CINTA,
    },
    caja('letrero-de-la-compuerta', 'compuerta', [x, 2.6, 0.28], [ancho, 0.15, 1.75], 'papel', {
      giro: [58, 0, 0],
      luz,
      ...DE_LA_CINTA,
      impresos: dice === '' ? [] : [letra(dice, 1.35)],
    }),
  ];
}

/** Rehacer va de los apuntes a la página. Deshacer va de un apunte de la transacción al que toca después. */
function hilos({ rehace = [], saltos = [] }: Estado): readonly Solido[] {
  const encima = PISO.disco + 0.15 + BLOQUE.alto;
  return [
    ...rehace.flatMap((numero, i) =>
      flecha(
        `rehace-${String(numero)}`,
        'registro/en-el-disco',
        [enLaCinta(numero), encima, FILA.cinta - 1.3],
        [enX(1) + 2 + i * 1.6, PISO.memoria + HOJA.bandeja + BLOQUE.alto, FILA.memoria + 2.4],
        { arco: 1.4, radio: 0.12 },
        DE_LA_CINTA,
      ),
    ),
    // Por delante de los bloques, para no pasar por encima de los números ni del letrero.
    ...saltos.flatMap(([de, a]) => {
      const [desde, hacia] = [enLaCinta(de) - 0.4, enLaCinta(a) + 0.4];
      const [alto, cara] = [PISO.disco + 0.75, FILA.cinta + BLOQUE.fondo / 2];
      return flechaConCodos(
        `salto-${String(de)}`,
        de === 14 ? 'registro/apunte' : 'registro/en-el-disco',
        [
          [desde, alto, cara],
          [desde, alto, cara + 0.4],
          [hacia, alto, cara + 0.4],
          [hacia, alto, cara + 0.05],
        ],
        { radio: 0.13 },
        DE_LA_CINTA,
      );
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...pisos(estado),
  ...paginas(estado),
  ...tablas(estado),
  ...compuerta(estado),
  ...cinta(estado),
  ...hilos(estado),
];

const MIRAR = { grados: -8, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
