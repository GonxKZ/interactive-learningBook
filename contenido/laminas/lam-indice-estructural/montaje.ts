/**
 * El texto son sesenta y cuatro baldosas en cuatro filas. A su derecha están las cuatro máscaras, cada una un tablero con
 * una clavija por cada 1, y delante, el índice, que son las posiciones de los unos. Las baldosas se levantan según la
 * máscara de la que se hable, y las que van entre comillas se oscurecen: son las que no cuentan.
 *
 * Detrás se sigue a la primera llave. Su byte se parte en dos mitades, cada mitad elige una entrada en su tabla, y lo que
 * las dos entradas tienen en común pone la primera clavija.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { claseDe, DE_ABAJO, DE_ARRIBA, INDICE, MASCARAS, TEXTO } from './mascaras.ts';
import type { Mascara } from './mascaras.ts';

/** Lo que ha pasado con la primera llave, en orden. */
const LLAVE = ['byte', 'bajo', 'entrada-de-abajo', 'alto', 'entrada-de-arriba', 'clase', 'bit'] as const;
type Hito = (typeof LLAVE)[number];
const TODAS = ['puntuacion', 'comillas', 'dentro', 'de-verdad'] as const satisfies readonly Mascara[];

export interface Estado {
  /** Hasta dónde se ha llegado con la primera llave. */
  readonly llega: number;
  /** Las máscaras que ya se han hecho. */
  readonly hechas: readonly Mascara[];
  /** De cuál son las baldosas que están levantadas. */
  readonly levanta: Mascara | 'indice' | null;
  readonly indice: boolean;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  llega: LLAVE.length,
  hechas: TODAS,
  levanta: 'indice',
  indice: true,
  luces: [],
};

/** Con la llave a medias todavía no hay ninguna máscara. */
const conLaLlave = (llega: number, ...luces: readonly string[]): Estado => ({
  ...{ llega, luces, hechas: [], levanta: null, indice: false },
});
const conMascaras = (cuantas: number, levanta: Estado['levanta'], ...luces: readonly string[]): Estado => ({
  ...{ llega: LLAVE.length, luces, levanta, hechas: TODAS.slice(0, cuantas), indice: false },
});

const unos = (cual: Mascara): readonly number[] => MASCARAS[cual].flatMap((suya, i) => (suya ? [i] : []));
const baldosa = (i: number): string => `baldosa-${String(i)}`;
const clavija = (cual: Mascara, i: number): string => `${cual}/${String(i)}`;
const casilla = (cual: number): string => `indice/${String(cual)}`;

/** Las dos comas iguales, y la cadena en la que está la que no cuenta. */
const [CUENTA, NO_CUENTA] = [7, 16];
const EL_PIE = unos('dentro').filter((i) => i >= 14 && i < 28);

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-llave': [
    conLaLlave(1, baldosa(0), 'byte'),
    conLaLlave(2, 'bajo', 'a-bajo'),
    conLaLlave(3, 'de-abajo/11', 'a-entrada-de-abajo'),
    conLaLlave(4, 'alto', 'a-alto'),
    conLaLlave(5, 'de-arriba/7', 'a-entrada-de-arriba'),
    conLaLlave(6, 'clase', 'a-clase-de-abajo', 'a-clase-de-arriba'),
    { ...conMascaras(1, 'puntuacion', baldosa(0), clavija('puntuacion', 0), 'a-bit') },
  ],
  'dos-comas': [
    conMascaras(
      ...([1, 'puntuacion'] as const),
      ...[CUENTA, NO_CUENTA].flatMap((i) => [baldosa(i), clavija('puntuacion', i)]),
    ),
    conMascaras(2, 'comillas', ...unos('comillas').flatMap((i) => [baldosa(i), clavija('comillas', i)])),
    conMascaras(3, 'comillas', ...EL_PIE.flatMap((i) => [baldosa(i), clavija('dentro', i)])),
    conMascaras(3, 'puntuacion', baldosa(NO_CUENTA), clavija('dentro', NO_CUENTA)),
    conMascaras(4, 'de-verdad', baldosa(CUENTA), clavija('de-verdad', CUENTA)),
    { ...conMascaras(4, 'indice', baldosa(CUENTA), casilla(INDICE.indexOf(CUENTA))), indice: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const COLUMNAS = 16;
const FILAS = 4;
const BALDOSA = { ancho: 2.05, fondo: 2.26, alto: 0.5, alzada: 1.45, x: 2.2, z: 2.45 } as const;
const TEXTO_EN: V3 = [-6.2, 0, 0.4];
const PEG = { lado: 0.44, alto: 0.6, paso: 0.62 } as const;
const TABLERO = { ancho: COLUMNAS * PEG.paso + 0.5, fondo: FILAS * PEG.paso + 0.4, alto: 0.3 } as const;
const MASCARAS_X = 19.6;
const ENTRADA = { paso: 1.52, ancho: 1.44, fondo: 1.5 } as const;
const TABLAS_X = -3.2;
const Z_DE = { abajo: -7.4, arriba: -10.7 } as const;
const MITAD = { x: -19.5, ancho: 5, fondo: 3 } as const;
const BYTE: V3 = [-24.9, 0, -9.05];
const CLASE: V3 = [11.7, 0, -9.05];

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
const ha = ({ llega }: Estado, cual: Hito): boolean => llega > LLAVE.indexOf(cual);

/* ---- El texto ---- */

const sitioDeLaBaldosa = (i: number): V3 => [
  TEXTO_EN[0] + ((i % COLUMNAS) - (COLUMNAS - 1) / 2) * BALDOSA.x,
  0,
  TEXTO_EN[2] + (Math.floor(i / COLUMNAS) - (FILAS - 1) / 2) * BALDOSA.z,
];

const PIEZA_DE: Readonly<Partial<Record<number, string>>> = {
  0: 'texto/llave',
  [CUENTA]: 'texto/coma-que-cuenta',
  [NO_CUENTA]: 'texto/coma-de-dentro',
  19: 'texto/comilla-escapada',
  22: 'texto/comilla-escapada',
};

const seLevanta = ({ levanta }: Estado, i: number): boolean =>
  levanta !== null && (levanta === 'indice' ? INDICE.includes(i) : MASCARAS[levanta][i] === true);

function elTexto(estado: Estado): readonly Solido[] {
  const tapa = estado.hechas.includes('dentro');
  return [
    ...Array.from(TEXTO, (dice, i): Solido => {
      const alta = seLevanta(estado, i);
      // La comilla que abre es un 1 en la máscara, y aun así cuenta: es ella la que dice que ahí empieza algo.
      const dentro = tapa && MASCARAS.dentro[i] === true && MASCARAS.comillas[i] !== true;
      return caja(
        baldosa(i),
        PIEZA_DE[i] ?? 'texto',
        sitioDeLaBaldosa(i),
        [BALDOSA.ancho, alta ? BALDOSA.alzada : BALDOSA.alto, BALDOSA.fondo],
        dentro ? 'estaño' : 'papel',
        {
          tono: dentro ? -0.1 : alta ? 0.1 : -0.06,
          luz: luzDe(estado, baldosa(i)),
          impresos: dice === ' ' ? [] : [letra(dice, 1.5)],
          aparte: [0, 0.5, 0],
          turno: (i % COLUMNAS) / COLUMNAS,
        },
      );
    }),
    // El número del primer byte de cada fila.
    ...Array.from({ length: FILAS }, (_, fila) => {
      const [x, , z] = sitioDeLaBaldosa(fila * COLUMNAS);
      // En cuesta, para que se lean los cuatro desde lejos.
      return enCuesta(
        tarjeta(`fila-${String(fila)}`, 'texto', [x - 2.35, 0, z + 0.9], {
          renglones: [String(fila * COLUMNAS)],
          cuerpo: 1.1,
          ancho: 2,
          grosor: 0.12,
        }),
      );
    }),
  ];
}

/* ---- Las máscaras ---- */

const SE_LLAMA: Readonly<Record<Mascara, string>> = {
  puntuacion: 'puntuación',
  comillas: 'comillas',
  dentro: 'entre comillas',
  'de-verdad': 'lo que cuenta',
};

/** Con sitio entre una y otra para que ningún letrero tape las clavijas de la de detrás. */
const zDeLaMascara = (cual: Mascara): number => -9.6 + TODAS.indexOf(cual) * 5.9;
const sitioDeLaClavija = (cual: Mascara, i: number): V3 => [
  MASCARAS_X + ((i % COLUMNAS) - (COLUMNAS - 1) / 2) * PEG.paso,
  TABLERO.alto,
  zDeLaMascara(cual) + (Math.floor(i / COLUMNAS) - (FILAS - 1) / 2) * PEG.paso,
];

function laMascara(estado: Estado, cual: Mascara): readonly Solido[] {
  const hecha = estado.hechas.includes(cual);
  const z = zDeLaMascara(cual);
  const mas: Mas = { aparte: [0, 0.5, 0], turno: 0.4 };
  return [
    caja(
      `${cual}/tablero`,
      cual,
      [MASCARAS_X, 0, z],
      [TABLERO.ancho, TABLERO.alto, TABLERO.fondo],
      'carton',
      {
        tono: -0.3,
      },
    ),
    // En cuesta, para que se lean los cuatro nombres desde lejos. Sube con las clavijas: si no, al separarse lo taparían.
    enCuesta(
      tarjeta(
        `${cual}/letrero`,
        cual,
        [MASCARAS_X, 0, z - TABLERO.fondo / 2 - 0.05],
        { renglones: [SE_LLAMA[cual]], cuerpo: 1.2, ancho: TABLERO.ancho, letra: 'interfaz', grosor: 0.2 },
        mas,
      ),
    ),
    ...unos(cual).map((i): Solido => {
      const id = clavija(cual, i);
      return caja(
        id,
        cual,
        sitioDeLaClavija(cual, i),
        [PEG.lado, hecha ? PEG.alto : 0.02, PEG.lado],
        'cobre',
        { luz: hecha ? luzDe(estado, id) : 0, tono: 0.15, ...mas },
      );
    }),
  ];
}

/* ---- El índice ---- */

/** En dos renglones: en uno solo, en un teléfono no se leerían los números. */
const POR_RENGLON = 12;
const NUMERO = { paso: 2.2, ancho: 2.1, fondo: 1.9 } as const;

function elIndice(estado: Estado): readonly Solido[] {
  const [x0, z0] = [
    TEXTO_EN[0] - (COLUMNAS / 2) * BALDOSA.x + NUMERO.ancho / 2,
    TEXTO_EN[2] + (FILAS / 2) * BALDOSA.z + 1.6,
  ];
  return [
    ...INDICE.map((posicion, cual): Solido => {
      const id = casilla(cual);
      const [columna, renglon] = [cual % POR_RENGLON, Math.floor(cual / POR_RENGLON)];
      return caja(
        id,
        'indice',
        [x0 + columna * NUMERO.paso, 0, z0 + renglon * (NUMERO.fondo + 0.1)],
        [NUMERO.ancho, 0.45, NUMERO.fondo],
        'papel',
        {
          tono: (columna + renglon) % 2 === 0 ? 0 : -0.12,
          luz: luzDe(estado, id),
          impresos: estado.indice ? [letra(String(posicion), 1.5)] : [],
          aparte: [0, 0, 0.7],
          turno: cual / INDICE.length,
        },
      );
    }),
    tarjeta('indice/letrero', 'indice', [x0 + POR_RENGLON * NUMERO.paso + 3.1, 0, z0 + NUMERO.fondo / 2], {
      renglones: ['índice'],
      cuerpo: 1.5,
      ancho: 7.6,
      fondo: 3.9,
      letra: 'interfaz',
      grosor: 0.2,
    }),
  ];
}

/* ---- La primera llave ---- */

type Lado = 'abajo' | 'arriba';
const VALEN: Readonly<Record<Lado, readonly number[]>> = { abajo: DE_ABAJO, arriba: DE_ARRIBA };
const LA_LLAVE = TEXTO.charCodeAt(0);
const ELIGE: Readonly<Record<Lado, number>> = { abajo: LA_LLAVE & 15, arriba: LA_LLAVE >> 4 };

const sitioDeLaEntrada = (lado: Lado, cual: number): V3 => [
  TABLAS_X + (cual - 7.5) * ENTRADA.paso,
  0,
  Z_DE[lado],
];

function laTabla(estado: Estado, lado: Lado): readonly Solido[] {
  const pieza = `tabla-de-${lado}`;
  const [x, , z] = [TABLAS_X, 0, Z_DE[lado]];
  const elegida = ha(estado, `entrada-de-${lado}`);
  return [
    ...VALEN[lado].map((vale, cual): Solido => {
      const id = `de-${lado}/${String(cual)}`;
      const suya = cual === ELIGE[lado];
      return caja(
        id,
        suya ? `${pieza}/entrada` : pieza,
        sitioDeLaEntrada(lado, cual),
        [ENTRADA.ancho, suya && elegida ? 1.1 : 0.4, ENTRADA.fondo],
        'papel',
        {
          tono: vale === 0 ? -0.22 : 0.05,
          luz: luzDe(estado, id),
          impresos: vale === 0 ? [] : [letra(String(vale), 1.4)],
          aparte: [0, 0.6, 0],
          turno: 0.3,
        },
      );
    }),
    // Los dieciséis medios bytes, cada uno al pie de su entrada.
    caja(
      `de-${lado}/pie`,
      pieza,
      [x, 0, z + ENTRADA.fondo / 2 + 0.7],
      [16 * ENTRADA.paso, 0.08, 1.2],
      'papel',
      {
        impresos: VALEN[lado].map((_, cual) =>
          letra(cual.toString(16), 1.27, [(cual - 7.5) * ENTRADA.paso, 0], { tinta: 'acento' }),
        ),
      },
    ),
  ];
}

/** Una de las dos mitades del byte: su nombre y, debajo, su valor. */
const laMitad = (estado: Estado, lado: Lado): Solido => {
  const id = lado === 'abajo' ? 'bajo' : 'alto';
  return caja(id, `medio-${id}`, [MITAD.x, 0, Z_DE[lado]], [MITAD.ancho, 0.5, MITAD.fondo], 'oro', {
    luz: luzDe(estado, id),
    impresos: [
      letra(lado, 1.46, [0, -0.74], { letra: 'interfaz' }),
      ...(ha(estado, id) ? [letra(ELIGE[lado].toString(16), 1.6, [0, 0.66])] : []),
    ],
    aparte: [0, 0.6, 0],
    turno: 0.2,
  });
};

function elCamino(estado: Estado): readonly Solido[] {
  const cordel = (id: string, pieza: string, hito: Hito, de: V3, a: V3, arco: number): readonly Solido[] =>
    flecha(
      id,
      pieza,
      de,
      a,
      { tendida: ha(estado, hito), arco, radio: 0.11 },
      { luz: Math.max(ha(estado, hito) ? 0.12 : 0, luzDe(estado, id)) },
    );
  const encima = ([x, y, z]: V3, alto: number, dx = 0): V3 => [x + dx, y + alto, z];
  const [x0, , z0] = sitioDeLaBaldosa(0);
  const alzada = seLevanta(estado, 0) ? BALDOSA.alzada : BALDOSA.alto;
  return [
    // Llega al borde de la tarjeta, para no tapar el número.
    ...cordel(
      'a-byte',
      'texto/llave',
      'byte',
      [x0 - 0.6, alzada, z0 - 0.7],
      [BYTE[0] + 0.4, 0.5, BYTE[2] + 0.85],
      1.2,
    ),
    ...cordel(
      ...(['a-bajo', 'medio-bajo', 'bajo'] as const),
      ...([encima(BYTE, 0.5, 1.4), [MITAD.x - MITAD.ancho / 2 + 0.3, 0.5, Z_DE.abajo], 0.7] as const),
    ),
    ...cordel(
      ...(['a-alto', 'medio-alto', 'alto'] as const),
      ...([encima(BYTE, 0.5, 1.4), [MITAD.x - MITAD.ancho / 2 + 0.3, 0.5, Z_DE.arriba], 0.7] as const),
    ),
    // Los de abajo van casi a ras: más arriba, taparían los números que hay al pie de la otra tabla.
    ...(['abajo', 'arriba'] as const).flatMap((lado) => {
      const [x, , z] = sitioDeLaEntrada(lado, ELIGE[lado]);
      const raso = lado === 'abajo';
      return [
        ...cordel(
          `a-entrada-de-${lado}`,
          `tabla-de-${lado}/entrada`,
          `entrada-de-${lado}`,
          [MITAD.x + MITAD.ancho / 2 - 0.3, 0.5, z],
          [x - 0.45, 1.1, z - 0.35],
          raso ? 0.45 : 2.4,
        ),
        ...cordel(
          `a-clase-de-${lado}`,
          'clase',
          'clase',
          [x + 0.45, 1.1, z - 0.35],
          [CLASE[0] - 2.3, 0.5, CLASE[2] + (raso ? 1.2 : -0.9)],
          raso ? 0.35 : 1.8,
        ),
      ];
    }),
    ...cordel(
      'a-bit',
      'puntuacion',
      'bit',
      [CLASE[0] + 2.15, 0.5, CLASE[2] + 0.5],
      encima(sitioDeLaClavija('puntuacion', 0), PEG.alto),
      0.9,
    ),
  ];
}

const laPrimeraLlave = (estado: Estado): readonly Solido[] => [
  caja('byte', 'texto/llave', BYTE, [3.4, 0.5, 2.2], 'oro', {
    luz: luzDe(estado, 'byte'),
    impresos: ha(estado, 'byte') ? [letra(LA_LLAVE.toString(16), 1.6)] : [],
  }),
  laMitad(estado, 'abajo'),
  laMitad(estado, 'arriba'),
  ...laTabla(estado, 'abajo'),
  ...laTabla(estado, 'arriba'),
  caja('clase', 'clase', CLASE, [4.8, 0.5, 3.2], 'oro', {
    luz: luzDe(estado, 'clase'),
    impresos: [
      letra('clase', 1.48, [0.3, -0.78], { letra: 'interfaz' }),
      ...(ha(estado, 'clase') ? [letra(String(claseDe(LA_LLAVE)), 1.6, [0.3, 0.66])] : []),
    ],
    aparte: [0, 0.6, 0],
    turno: 0.5,
  }),
  ...elCamino(estado),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elTexto(estado),
  ...TODAS.flatMap((cual) => laMascara(estado, cual)),
  ...elIndice(estado),
  ...laPrimeraLlave(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -5, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
