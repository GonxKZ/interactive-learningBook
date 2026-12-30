/**
 * Dos pisos. Arriba está la memoria y abajo el disco, y entre las páginas de uno y de otro, el registro: una cinta en la
 * que cada apunte es un bloque. El color dice de qué página es. El LSN de una página es del color de sus apuntes, y es el
 * número del último que lleva dentro. Lo que no ha llegado al disco está en el aire.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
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

/** Los saldos de una página cuando lleva dentro hasta ese apunte. */
const SALDOS = {
  0: { 11: ['ana 70', 'bea 120'], 17: ['ana 69', 'bea 120'] },
  1: { 10: ['caro 130', 'dani 90'], 15: ['caro 160', 'dani 95'] },
  2: { 2: ['eva 50', 'fran 100'], 12: ['eva 50', 'fran 110'] },
} as const satisfies Readonly<Record<Pagina, Readonly<Record<number, readonly [string, string]>>>>;
interface Copia {
  readonly pagina: Pagina;
  readonly lsn: number;
  readonly saldos: readonly [string, string];
}
const P0_VIEJA: Copia = { pagina: 0, lsn: 11, saldos: SALDOS[0][11] };
const P0: Copia = { pagina: 0, lsn: 17, saldos: SALDOS[0][17] };
const P1_VIEJA: Copia = { pagina: 1, lsn: 10, saldos: SALDOS[1][10] };
const P1: Copia = { pagina: 1, lsn: 15, saldos: SALDOS[1][15] };
const P2_VIEJA: Copia = { pagina: 2, lsn: 2, saldos: SALDOS[2][2] };
const P2: Copia = { pagina: 2, lsn: 12, saldos: SALDOS[2][12] };

interface Tablas {
  /** Las transacciones a medias, con su último apunte. */
  readonly activas: readonly (readonly [string, number])[];
  /** Las páginas sucias, y desde qué apunte. */
  readonly sucias: readonly (readonly [Pagina, number])[];
}

export interface Estado {
  /** Cuántos apuntes hay, y hasta cuál están en el disco. */
  readonly apuntes: number;
  readonly enElDisco: number;
  /** Las dos páginas que caben en la memoria. */
  readonly memoria: readonly [Copia | null, Copia | null];
  readonly tablas: Tablas | null;
  readonly disco: readonly [Copia, Copia, Copia];
  /** Se compara el LSN de la página 0, que quiere salir, con el último apunte del disco. */
  readonly saleLaCero?: boolean;
  /** Lo que dice el letrero de la compuerta, que está en la memoria y también se pierde. */
  readonly compuerta: string;
  readonly abierta?: boolean;
  /** Qué apuntes se están haciendo otra vez en la página 1, y por cuáles se sigue la cadena. */
  readonly rehace?: readonly number[];
  readonly cadena?: readonly number[];
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  apuntes: 17,
  enElDisco: 16,
  memoria: [P0, P1],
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
  disco: [P0_VIEJA, P1_VIEJA, P2],
  compuerta: 'hasta 16',
  luces: [],
};
/** Como estaba todo justo después del apunte 15: la 0 aún no había vuelto a la memoria y la 2 no había salido. */
const TRAS_EL_15: Estado = {
  ...REPOSO,
  apuntes: 15,
  enElDisco: 13,
  memoria: [P2, P1],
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
  disco: [P0_VIEJA, P1_VIEJA, P2_VIEJA],
  compuerta: 'hasta 13',
};
const TRAS_EL_16: Estado = {
  ...TRAS_EL_15,
  apuntes: 16,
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
/** Se va la luz: de la memoria no queda nada. */
const cortado = (estado: Estado): Estado => ({
  ...estado,
  apuntes: estado.enElDisco,
  memoria: [null, null],
  tablas: null,
  compuerta: '',
});

export const estadoDelPaso = pasosDe<Estado>({
  'echar-una-pagina': [
    { ...REPOSO, luces: ['memoria/pagina-0'] },
    { ...REPOSO, saleLaCero: true, compuerta: '17 > 16', luces: ['compuerta'] },
    {
      ...REPOSO,
      enElDisco: 17,
      saleLaCero: true,
      compuerta: '17 = 17',
      abierta: true,
      luces: ['registro/pendiente'],
    },
    {
      ...REPOSO,
      enElDisco: 17,
      memoria: [null, P1],
      tablas: {
        activas: [
          ['T2', 14],
          ['T5', 17],
        ],
        sucias: [[1, 14]],
      },
      disco: [P0, P1_VIEJA, P2],
      compuerta: 'hasta 17',
      luces: ['disco/pagina-0'],
    },
  ],
  'cobrar-de-una-promesa': [
    { ...TRAS_EL_15, luces: ['memoria/pagina-1'] },
    { ...TRAS_EL_16, luces: ['registro/confirma'] },
    { ...cortado(TRAS_EL_16), luces: ['disco/pagina-1'] },
    {
      ...cortado(TRAS_EL_16),
      memoria: [null, P1],
      compuerta: 'hasta 16',
      rehace: [14, 15],
      luces: ['registro/en-el-disco'],
    },
  ],
  'quitar-lo-que-sobra': [
    { ...cortado(REPOSO), luces: ['disco/pagina-2'] },
    {
      ...cortado(REPOSO),
      tablas: {
        activas: [['T2', 14]],
        sucias: [
          [2, 2],
          [1, 3],
          [0, 11],
        ],
      },
      luces: ['registro/punto'],
    },
    { ...cortado(REPOSO), cadena: [14, 11, 2], luces: ['registro/apunte'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const CUERPO = 1.25;
/** El piso de la memoria, y el del disco. */
const PISO = { memoria: 3, disco: 0.5 } as const;
const BLOQUE = { paso: 1.8, ancho: 1.7, alto: 0.9, fondo: 3 } as const;
/** Lo que ocupan los diecisiete apuntes es lo que ocupan tres páginas. */
const DESDE = -12.3;
const COLUMNA = (BLOQUE.paso * APUNTES.length) / 3;
const enX = (columna: number): number => DESDE + (columna + 0.5) * COLUMNA;
const enLaCinta = (apunte: number): number => DESDE + (apunte - 0.5) * BLOQUE.paso;
const FILA = { memoria: -3.3, cinta: 2.2, disco: 7.2 } as const;
const HOJA = { ancho: 9.8, fondo: 5.5, bandeja: 0.3, papel: 6.9, lsn: 2.6 } as const;
const NOMBRE = { ancho: 6.6, x: DESDE - 0.3 - 3.3 } as const;
const [IZQUIERDA, DERECHA] = [NOMBRE.x - NOMBRE.ancho / 2 - 0.3, DESDE + 3 * COLUMNA + 0.3];
const [ANCHO, CENTRO] = [DERECHA - IZQUIERDA, (IZQUIERDA + DERECHA) / 2];

const DE_LA_MEMORIA = { aparte: [0, 1.6, 0], turno: 0.2 } as const;
const DE_LA_CINTA = { aparte: [0, 1, 0], turno: 0.5 } as const;
const DEL_DISCO = { aparte: [0, 0.6, 0.6], turno: 0.7 } as const;

/** Los dos pisos, con el nombre de cada fila a la izquierda. */
function pisos({ enElDisco }: Estado): readonly Solido[] {
  const nombre = (texto: string, pieza: string, [y, z]: readonly [number, number], mas: Mas): Solido =>
    caja(`nombre-${texto}`, pieza, [NOMBRE.x, y, z], [NOMBRE.ancho, 0.3, 2.4], 'papel', {
      ...mas,
      impresos: [letra(texto, 1.4, [0, 0], { letra: 'interfaz' })],
    });
  const fondo = FILA.disco + HOJA.fondo / 2 + 0.5;
  return [
    caja('piso-de-la-memoria', 'memoria', [CENTRO, 0, -3.25], [ANCHO, PISO.memoria, 6.5], 'plastico'),
    caja('piso-del-disco', 'disco', [CENTRO, 0, fondo / 2], [ANCHO, PISO.disco, fondo], 'oxido'),
    nombre('memoria', 'memoria', [PISO.memoria, FILA.memoria], DE_LA_MEMORIA),
    nombre('registro', 'registro', [PISO.disco, FILA.cinta], DE_LA_CINTA),
    nombre('disco', 'disco', [PISO.disco, FILA.disco], DEL_DISCO),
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

const luzDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1 : 0);

function paginas(estado: Estado): readonly Solido[] {
  const { memoria, disco, saleLaCero = false } = estado;
  // La que sale de la memoria es la misma hoja que llega al disco.
  const haSalido = (copia: Copia): boolean => copia === P0;
  return [
    ...memoria.flatMap((copia, hueco) => {
      if (copia === null) return [];
      const pieza = copia.pagina === 2 ? 'memoria' : `memoria/pagina-${String(copia.pagina)}`;
      return hoja(
        `viva-${String(copia.pagina)}`,
        pieza,
        [enX(hueco), PISO.memoria + 0.06, FILA.memoria],
        copia,
        { ...DE_LA_MEMORIA, luz: luzDe(estado, pieza), luzDelLsn: saleLaCero && copia.pagina === 0 ? 1 : 0 },
      );
    }),
    ...disco.flatMap((copia) => {
      const pieza = `disco/pagina-${String(copia.pagina)}`;
      return hoja(
        `${haSalido(copia) ? 'viva' : 'guardada'}-${String(copia.pagina)}`,
        pieza,
        [enX(copia.pagina), PISO.disco, FILA.disco],
        copia,
        { ...DEL_DISCO, luz: luzDe(estado, pieza) },
      );
    }),
  ];
}

/** Los apuntes. Los que no han llegado al disco están encima de su sitio, a la altura de la memoria. */
function cinta(estado: Estado): readonly Solido[] {
  const { apuntes, enElDisco, rehace = [], cadena = [], saleLaCero = false } = estado;
  return APUNTES.slice(0, apuntes).flatMap(({ de, pagina, confirma = false, pieza }, i) => {
    const numero = i + 1;
    const llego = numero <= enElDisco;
    const suya = pieza ?? (llego ? 'registro/en-el-disco' : 'registro');
    const seSigue =
      rehace.includes(numero) || cadena.includes(numero) || (saleLaCero && numero === enElDisco);
    const { material, tono } =
      pagina === undefined
        ? confirma
          ? ({ material: 'oro', tono: 0.25 } as const)
          : ({ material: 'papel', tono: -0.12 } as const)
        : COLOR[pagina];
    const luz = seSigue || (pieza !== undefined && luzDe(estado, pieza) === 1) ? 1 : 0;
    return [
      caja(
        `apunte-${String(numero)}`,
        suya,
        [enLaCinta(numero), llego ? PISO.disco + 0.15 : PISO.memoria, FILA.cinta],
        [BLOQUE.ancho, BLOQUE.alto, BLOQUE.fondo],
        material,
        {
          ...DE_LA_CINTA,
          tono,
          luz,
          impresos: [
            letra(String(numero), CUERPO, [0, -0.65]),
            ...(de === '' ? [] : [letra(de, CUERPO, [0, 0.8])]),
          ],
        },
      ),
    ];
  });
}

/** Una tabla de dos columnas: de quién o de qué página, y qué apunte. El apunte es del color de su página. */
function tablas({ tablas: suyas, luces }: Estado): readonly Solido[] {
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
      const pagina = APUNTES[apunte - 1]?.pagina;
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
  const { compuerta: dice, abierta = false } = estado;
  const luz = luzDe(estado, 'compuerta');
  const largo = 2 * COLUMNA - 0.6;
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
    caja('letrero-de-la-compuerta', 'compuerta', [enX(0.5), 2.6, 0.28], [8.4, 0.15, 1.75], 'papel', {
      giro: [58, 0, 0],
      luz,
      ...DE_LA_CINTA,
      impresos: dice === '' ? [] : [letra(dice, 1.35)],
    }),
  ];
}

/** Rehacer va de los apuntes a la página. Deshacer va de un apunte de la transacción al anterior. */
function hilos({ rehace = [], cadena = [] }: Estado): readonly Solido[] {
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
    ...cadena
      .slice(1)
      .flatMap((numero, i) =>
        flecha(
          `cadena-${String(numero)}`,
          'registro/apunte',
          [enLaCinta(cadena[i] ?? numero) - 0.4, encima, FILA.cinta - 1.25],
          [enLaCinta(numero) + 0.4, encima, FILA.cinta - 1.25],
          { arco: i === 0 ? 1.2 : 2, radio: 0.13 },
          DE_LA_CINTA,
        ),
      ),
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
