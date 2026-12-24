/**
 * La memoria como un tren de mercancías. Un vagón es una línea de caché, y mide 64 bytes: lo que va en él viaja entero,
 * lo use alguien o no. El objeto de 112 bytes ocupa dos, y de lo que llevan solo sirve lo que es de cobre. Delante, la
 * chispa de 20 bytes, que llena el suyo. Al fondo, en el andén, lo que no hace falta para moverla.
 *
 * Todo va a la misma escala: medio paso por byte.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { trasto } from './trastos.ts';
import type { ConTrasto } from './trastos.ts';

type Cual =
  'tabla' | 'nombre' | 'activa' | 'posicion' | 'textura' | 'color' | 'velocidad' | 'choque' | 'edad' | 'dura';

export interface Estado {
  /** Lo que mira el bucle. */
  readonly bucle: Cual | 'justa';
  /** Lo está leyendo en este paso. */
  readonly lee: boolean;
  /** Los que ha traído la línea y nadie mira: se levantan al nombrarlos. */
  readonly sobran: readonly Cual[];
  /** Ha llegado la segunda línea del objeto. */
  readonly segunda: boolean;
  /** Los cinco números ya van en su propio vagón, y lo demás está en el andén. */
  readonly justa: boolean;
  readonly aparte: boolean;
}

export const REPOSO: Estado = {
  bucle: 'justa',
  lee: false,
  sobran: [],
  segunda: true,
  justa: true,
  aparte: true,
};
const lee = (bucle: Cual, mas: Partial<Estado> = {}): Estado => ({
  bucle,
  lee: true,
  sobran: [],
  segunda: false,
  justa: false,
  aparte: false,
  ...mas,
});
export const estadoDelPaso = pasosDe<Estado>({
  'de-112-a-20': [
    lee('tabla'),
    lee('tabla', { lee: false, sobran: ['nombre'] }),
    lee('activa'),
    lee('posicion'),
    lee('posicion', { lee: false, sobran: ['textura', 'color'] }),
    lee('velocidad', { segunda: true }),
    lee('edad', { segunda: true }),
    { ...REPOSO, lee: true, aparte: false },
    REPOSO,
  ],
}) satisfies EstadoDelPaso<Estado>;

interface Campo {
  readonly id: Cual;
  readonly desde: number;
  readonly bytes: number;
  /** Lo que lee el bucle: cada dado, con sus bytes. */
  readonly lee?: readonly (readonly [texto: string, bytes: number])[];
  readonly trasto?: ConTrasto;
  /** Cuánto se corre su nombre, para no tocar el de al lado. */
  readonly corre?: number;
}

/** Como los pone GCC 15 en `Chispa`. Lo que falta hasta sus bytes es relleno. */
const OBJETO: readonly Campo[] = [
  { id: 'tabla', desde: 0, bytes: 8, lee: [['', 8]] },
  { id: 'nombre', desde: 8, bytes: 32, trasto: 'nombre' },
  { id: 'activa', desde: 40, bytes: 4, lee: [['', 1]], corre: -0.3 },
  {
    id: 'posicion',
    desde: 44,
    bytes: 12,
    corre: 0.3,
    lee: [
      ['x', 4],
      ['y', 4],
    ],
  },
  { id: 'textura', desde: 56, bytes: 8, trasto: 'textura', corre: 0.2 },
  { id: 'color', desde: 64, bytes: 16, trasto: 'color' },
  {
    id: 'velocidad',
    desde: 80,
    bytes: 8,
    lee: [
      ['vx', 4],
      ['vy', 4],
    ],
  },
  { id: 'choque', desde: 88, bytes: 16, trasto: 'choque' },
  { id: 'edad', desde: 104, bytes: 4, lee: [['', 4]], corre: -0.45 },
  { id: 'dura', desde: 108, bytes: 4, trasto: 'dura', corre: 0.65 },
];
const JUSTA = [
  { id: 'posicion', letras: ['x', 'y'], desde: 0 },
  { id: 'velocidad', letras: ['vx', 'vy'], desde: 8 },
  { id: 'edad', letras: ['edad'], desde: 16 },
] as const;

const LINEA = 64;
/** Lo que mide un byte a lo largo. */
const BYTE = 0.5;
const HUECO = 0.08;
const FONDO = 2.3;
/** El borde de delante del vagón, en el que van los nombres. */
const BORDE = 1.15;
const PISO = 1.25;
const ALTO = 0.85;
const encima = { aparte: [0, 1.7, 0] } as const;

/** El centro de los cajones de cada vía. */
const Z = { anden: -8.6, primera: -3.9, segunda: 1.1, justa: 5.9 } as const;
const enByte = (byte: number): number => (byte - LINEA / 2) * BYTE;

/** Un nombre en el borde del vagón, en una chapa a su medida. */
const chapa = (
  id: string,
  pieza: string,
  [x, z]: readonly [x: number, z: number],
  texto: string,
  { cuerpo = 1, ...mas }: Mas & { readonly cuerpo?: number } = {},
): Solido =>
  caja(
    id,
    pieza,
    [x, PISO, z + FONDO / 2 + BORDE / 2],
    [anchoDeLetra(texto, cuerpo) + 0.3, 0.03, 1.08 * cuerpo],
    'papel',
    { ...mas, impresos: [letra(texto, cuerpo)] },
  );

/** Un vagón de 64 bytes, con sus ruedas y su trozo de vía. */
function vagon(cual: string, z: number, x = 0): readonly Solido[] {
  const largo = LINEA * BYTE;
  const id = `vagon-${cual}`;
  const de = (parte: string): string => `${id}/${parte}`;
  const comun = { ejemplar: cual } as const;
  const plataforma = caja(
    id,
    'linea',
    [x, PISO - 0.3, z + BORDE / 2],
    [largo + 0.3, 0.3, FONDO + BORDE + 0.2],
    'carton',
    { ...comun, tono: 0.15 },
  );
  const ruedas = [-0.42, -0.31, 0.31, 0.42].flatMap((donde, i): readonly Solido[] =>
    [-1, 1].map((lado) => ({
      ...comun,
      id: de(`rueda-${String(i)}-${lado < 0 ? 'detras' : 'delante'}`),
      pieza: 'linea',
      forma: 'cilindro',
      en: [x + donde * largo, 0.55, z + BORDE / 2 + lado * (FONDO / 2 + BORDE / 2) - 0.14],
      mide: [0.95, 0.28, 0.95],
      material: 'tungsteno',
      tono: -0.35,
      giro: [90, 0, 0],
    })),
  );
  const letrero = chapa(de('letrero'), 'linea', [x + largo / 2 - 2.4, z], '64 bytes', {
    ...comun,
    ...encima,
  });
  return [plataforma, ...ruedas, ...(cual === 'del-objeto-0' ? [] : [letrero])];
}

const via = (cual: string, z: number): readonly Solido[] =>
  [-1, 1].map((lado) =>
    caja(
      `via-${cual}-${lado < 0 ? 'detras' : 'delante'}`,
      null,
      [0, 0, z + BORDE / 2 + lado * (FONDO / 2 + BORDE / 2)],
      [LINEA * BYTE + 5, 0.09, 0.16],
      'aluminio',
      { tono: -0.2 },
    ),
  );

/** Un dado que lee el bucle. Es de cobre porque sirve, y se enciende al leerlo. */
const dado = (id: string, pieza: string, donde: V3, ancho: number, escrito: string, mas: Mas = {}): Solido =>
  caja(id, pieza, donde, [ancho, ALTO, FONDO], 'cobre', {
    ...encima,
    impresos: escrito === '' ? [] : [letra(escrito, escrito.length > 2 ? 0.78 : 1.1)],
    ...mas,
  });

const cajon = (id: string, pieza: string, donde: V3, ancho: number, mas: Mas = {}): Solido =>
  caja(id, pieza, donde, [ancho, 0.4, FONDO], 'ceramica', { ...encima, tono: 0.1, ...mas });

const NOMBRES: Readonly<Partial<Record<Cual, string>>> = { posicion: 'posición', choque: 'al chocar' };

/** Cuánto le falta por llegar a la segunda línea, mientras nadie la ha pedido. */
const LEJOS = 16;

function objeto({ bucle, lee: leyendo, sobran, segunda, justa, aparte }: Estado): readonly Solido[] {
  return OBJETO.flatMap(({ id, desde, bytes, lee, trasto: suyo, corre = 0 }) => {
    const pieza = `objeto/${id}`;
    const enLaPrimera = desde < LINEA;
    const [z, fuera] = enLaPrimera ? [Z.primera, 0] : [Z.segunda, segunda ? 0 : LEJOS];
    const x = (byte: number): number => enByte(byte % LINEA) + fuera;
    const centro = x(desde) + (bytes * BYTE) / 2;
    const encendido = leyendo && bucle === id;
    const nombre = chapa(`objeto/${id}/nombre`, pieza, [centro + corre, z], NOMBRES[id] ?? id, encima);
    if (suyo !== undefined) {
      return [
        cajon(`objeto/${id}`, pieza, [centro, PISO, z], bytes * BYTE - HUECO),
        ...trasto(
          `objeto/${id}/trasto`,
          pieza,
          suyo,
          [centro, PISO + (sobran.includes(id) ? 0.85 : 0.4), z],
          encima,
        ),
        nombre,
      ];
    }
    const leidos = lee ?? [];
    const relleno = bytes - leidos.reduce((suma, [, suyos]) => suma + suyos, 0);
    return [
      ...leidos.map(([escrito, suyos], i) => {
        const antes = leidos.slice(0, i).reduce((suma, [, otros]) => suma + otros, 0);
        return dado(
          `objeto/${id}/${String(i)}`,
          pieza,
          [x(desde + antes) + (suyos * BYTE) / 2, PISO, z],
          suyos * BYTE - HUECO,
          escrito,
          { luz: encendido ? 0.7 : 0 },
        );
      }),
      // El relleno no guarda nada: se ve el fondo del vagón.
      ...(relleno === 0
        ? []
        : [
            caja(
              `objeto/${id}/relleno`,
              pieza,
              [x(desde + bytes) - (relleno * BYTE) / 2, PISO, z],
              [relleno * BYTE - HUECO, 0.06, FONDO],
              'plastico',
              encima,
            ),
          ]),
      nombre,
    ];
  }).concat(
    // Los de la chispa justa salen de dentro de los suyos.
    laJusta(justa, segunda ? 0 : LEJOS, bucle === 'justa' && leyendo),
    losDelAnden(aparte, segunda ? 0 : LEJOS),
  );
}

/** Una chispa detrás de otra, de 20 en 20 bytes. De la cuarta solo cabe el primer número. */
function laJusta(llena: boolean, fuera: number, encendida: boolean): readonly Solido[] {
  const cuatro = 4 * BYTE;
  return [0, 1, 2, 3].flatMap((chispa) =>
    JUSTA.flatMap(({ id, letras, desde }) =>
      letras.flatMap((escrito, i): readonly Solido[] => {
        const byte = chispa * 20 + desde + i * 4;
        if (byte >= LINEA) return [];
        const suya = chispa === 0;
        const sitio: V3 = [enByte(byte) + cuatro / 2, PISO, Z.justa];
        // La primera es la del objeto de atrás. Hasta que se copia está dentro de sus dados, donde no se la ve.
        const campo = OBJETO.find((uno) => uno.id === id);
        const deDonde = (campo?.desde ?? 0) + i * 4;
        const enLaPrimera = deDonde < LINEA;
        const escondida: V3 = [
          enByte(deDonde % LINEA) + cuatro / 2 + (enLaPrimera ? 0 : fuera),
          PISO + 0.05,
          enLaPrimera ? Z.primera : Z.segunda,
        ];
        const puesta = !suya || llena;
        return [
          caja(
            `justa/${String(chispa)}/${escrito}`,
            `justa/${id}`,
            puesta ? sitio : escondida,
            puesta ? [cuatro - HUECO, ALTO, FONDO] : [cuatro - 0.4, ALTO - 0.2, FONDO - 0.4],
            'cobre',
            {
              ...encima,
              ejemplar: String(chispa),
              tono: chispa % 2 === 0 ? 0 : -0.12,
              luz: suya && encendida ? 0.6 : 0,
              impresos: puesta ? [letra(escrito, escrito.length > 2 ? 0.78 : 1.1)] : [],
            },
          ),
        ];
      }),
    ),
  );
}

/** Lo que no toca el bucle, en otro array. Va en el orden del objeto. */
function losDelAnden(puesto: boolean, fuera: number): readonly Solido[] {
  const frios = OBJETO.filter((campo) => campo.trasto !== undefined);
  const total = frios.reduce((suma, { bytes }) => suma + bytes, 0);
  let byte = 0;
  return frios.flatMap(({ id, desde, bytes, trasto: suyo }) => {
    const x = (byte - total / 2 + bytes / 2) * BYTE;
    byte += bytes;
    if (suyo === undefined) return [];
    const enLaPrimera = desde < LINEA;
    const deDonde = enByte(desde % LINEA) + (bytes * BYTE) / 2 + (enLaPrimera ? 0 : fuera);
    const donde: V3 = puesto
      ? [x, ANDEN, Z.anden]
      : [deDonde, PISO + 0.02, enLaPrimera ? Z.primera : Z.segunda];
    const ancho = bytes * BYTE - HUECO;
    return [
      caja(
        `resto/${id}`,
        'resto',
        donde,
        puesto ? [ancho, 0.4, FONDO] : [ancho - 0.2, 0.3, FONDO - 0.2],
        'ceramica',
        { ...encima, tono: 0.1 },
      ),
      ...(puesto ? trasto(`resto/${id}/trasto`, 'resto', suyo, [x, ANDEN + 0.4, Z.anden], encima) : []),
    ];
  });
}

/** De hormigón y con su línea amarilla en el borde, como el de una estación. */
const ANDEN = 0.7;
const anden = (): readonly Solido[] => {
  const largo = 76 * BYTE + 1.2;
  return [
    caja('anden', 'resto', [0, 0, Z.anden], [largo, ANDEN, FONDO + 1], 'oxido', { tono: -0.12 }),
    caja('anden/linea', 'resto', [0, ANDEN, Z.anden + FONDO / 2 + 0.32], [largo, 0.02, 0.14], 'oro'),
  ];
};

/** El marco con el que el bucle mira un campo. De los que no usa no se entera. */
function marco({ bucle, segunda }: Estado): readonly Solido[] {
  const campo = OBJETO.find(({ id }) => id === bucle);
  const [desde, bytes, z, fuera] =
    campo === undefined
      ? [0, 20, Z.justa, 0]
      : campo.desde < LINEA
        ? [campo.desde, campo.bytes, Z.primera, 0]
        : [campo.desde - LINEA, campo.bytes, Z.segunda, segunda ? 0 : LEJOS];
  const x = enByte(desde) + (bytes * BYTE) / 2 + fuera;
  const y = PISO + ALTO - 0.05;
  const [ancho, fondo] = [bytes * BYTE + 0.16, FONDO + 0.2];
  const barra = (id: string, donde: V3, mide: V3): Solido =>
    caja(`bucle/${id}`, null, donde, mide, 'dato', { luz: 0.35 });
  return [
    barra('detras', [x, y, z - fondo / 2], [ancho + 0.16, 0.16, 0.16]),
    barra('delante', [x, y, z + fondo / 2], [ancho + 0.16, 0.16, 0.16]),
    barra('izquierda', [x - ancho / 2, y, z], [0.16, 0.16, fondo]),
    barra('derecha', [x + ancho / 2, y, z], [0.16, 0.16, fondo]),
  ];
}

const numeros = (): readonly Solido[] =>
  [0, 1, 2].map((chispa) =>
    chapa(
      `justa/${String(chispa)}/numero`,
      'justa',
      [enByte(chispa * 20 + 10) - (chispa === 2 ? 0.9 : 0), Z.justa],
      `chispa ${String(chispa)}`,
      { ...encima, cuerpo: 1.08 },
    ),
  );

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...anden(),
  ...via('0', Z.primera),
  ...via('1', Z.segunda),
  ...via('2', Z.justa),
  ...vagon('del-objeto-0', Z.primera),
  ...vagon('del-objeto-1', Z.segunda, estado.segunda ? 0 : LEJOS),
  ...vagon('de-la-justa', Z.justa),
  ...objeto(estado),
  ...numeros(),
  ...marco(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 47 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
