/**
 * Los ocho condensadores de la H, como ocho vasos cortados por la mitad: lo que hay en cada uno, lo que se lee, lo que vale
 * y la letra que sale. Delante, el calendario del refresco, con una marca cada 64 milésimas de segundo. Cuánto tarda en
 * vaciarse un vaso cambia de uno a otro; aquí se han elegido dos de los que menos aguantan.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Mirada = 'vasos' | 'cifras' | 'pesos' | 'letra' | 'fuga' | 'nivel' | 'refresco';

export interface Estado {
  readonly ocurre: readonly Mirada[];
  /** Lo lleno que está cada vaso, de 0 a 1, del que vale 128 al que vale 1. */
  readonly lleno: readonly number[];
  /** En esta fila, lleno es un 0. */
  readonly alReves?: boolean;
  /** Los milisegundos que marca el calendario. */
  readonly hora: number;
  /** Se escapa carga. */
  readonly gotea?: boolean;
  /** No llega ningún refresco. */
  readonly parado?: boolean;
  /** Hasta dónde se ha echado la cuenta. Sin él, está entera. */
  readonly hasta?: 'cifras' | 'pesos';
}

const VASOS = 8;
const PASO = 4.2;
const xDe = (vaso: number): number => (vaso - (VASOS - 1) / 2) * PASO;
const VALEN = Array.from({ length: VASOS }, (_, i) => 2 ** (VASOS - 1 - i));
/** Los que están llenos en la H: el 64 y el 8. */
const DE_LA_H: readonly number[] = [1, 4];
const PLACA = 0.7;
const VASO: V3 = [3, 6.8, 3];
const PARED = 0.26;
const MITAD = 0.5;
const X_DE_LA_REGLA = -21.8;
const GRUESO = 0.4;
const CUERPO = 1.84;
/** A qué altura queda dentro de un vaso un nivel de 0 a 1. */
const alturaDe = (nivel: number): number => PLACA + PARED + (VASO[1] - 1.6 * PARED) * nivel;
/** Dónde se apoya cada fila de tarjetas, para que ninguna tape a la de detrás. */
const Z = { cifras: 8, pesos: 12.4, letra: 18, calendario: 21.4 } as const;

/** Lo que lee el amplificador: por encima de la mitad es una cosa y por debajo, la otra. */
const seLee = ({ lleno, alReves = false }: Estado): readonly number[] =>
  lleno.map((cuanto) => (cuanto > MITAD === alReves ? 0 : 1));
const suma = (estado: Estado): number =>
  seLee(estado).reduce<number>((total, bit, i) => total + bit * (VALEN[i] ?? 0), 0);

/** Lo que dice ASCII de ese número. El 0 no es ninguna letra: en C acaba el texto. */
function enAscii(numero: number): string {
  if (numero === 0) return 'fin del texto';
  if (numero < 32 || numero > 126) return 'ninguna letra';
  return `«${String.fromCodePoint(numero)}»`;
}

const enciende = ({ ocurre }: Estado, cual: Mirada): number => (ocurre.includes(cual) ? 1 : 0);

function vasos(estado: Estado): readonly Solido[] {
  return [
    caja('placa', 'vasos', [0, 0, 0], [35.4, PLACA, 5], 'silicio', { luz: 0 }),
    ...estado.lleno.map((cuanto, i): Solido => ({
      id: `vaso/${String(VALEN[i])}`,
      pieza: DE_LA_H.includes(i) ? 'vaso-lleno' : 'vaso-vacio',
      forma: 'vaso',
      en: [xDe(i), PLACA, 0],
      mide: VASO,
      material: 'electrodo',
      tono: 0.3,
      pared: PARED,
      lleno: cuanto,
      corta: 'siempre',
    })),
  ];
}

const GOTAS = 3;
/** Gotas al pie de los que tienen algo que perder. Siempre hay una, porque un vaso lleno no deja de perder nunca. */
function fuga({ gotea = false, lleno }: Estado): readonly Solido[] {
  return lleno.flatMap((cuanto, i) =>
    Array.from({ length: GOTAS }, (_, gota): Solido => {
      const pierde = cuanto > 0 && gota < (gotea ? GOTAS : 1);
      const mide = pierde ? 0.7 - gota * 0.12 : 0.2;
      return {
        id: `gota/${String(VALEN[i])}/${String(gota)}`,
        pieza: 'fuga',
        forma: 'esfera',
        en: [xDe(i) + (pierde ? 2.1 : 0), pierde ? PLACA : 0.2, pierde ? 0.4 + gota * 0.75 : 0],
        mide: [mide, mide, mide],
        material: 'dato',
        luz: pierde ? (gotea ? 1 : 0.5) : 0,
      };
    }),
  );
}

/** Una regla de pie, que mide los vasos en voltios. No es de ninguna pieza: con ella, los vasos se nombrarían señalándola. */
function regla(): Solido {
  const alto = VASO[1] + 2.2;
  const marca = (texto: string, a: number): Impreso => letra(texto, 2.15, [0, alto / 2 - alturaDe(a)]);
  return caja('regla', null, [X_DE_LA_REGLA, alto / 2, 0], [8.2, GRUESO, alto], 'papel', {
    giro: [90, 0, 0],
    impresos: [marca('1,5 V', 1), marca('0 V', 0)],
  });
}

/** La raya de la mitad, que cruza los ocho por delante, y al principio, clavada en la regla, la tablilla que dice cuánto es. */
function nivel(estado: Estado): readonly Solido[] {
  const luz = enciende(estado, 'nivel');
  return [
    caja('tablilla', 'nivel', [X_DE_LA_REGLA, alturaDe(MITAD), GRUESO], [9, 0.3, 2.7], 'papel', {
      giro: [90, 0, 0],
      luz,
      impresos: [letra('0,75 V', 2.15)],
    }),
    caja('raya', 'nivel', [0, alturaDe(MITAD) - 0.07, 0.1], [35.4, 0.14, 0.14], 'cobre', { luz }),
  ];
}

function cifras(estado: Estado): readonly Solido[] {
  return [
    // El listón en el que se apoyan. Con él, al mirar esta pieza se ven las ocho.
    caja('cifras', 'cifras', [0, 0, Z.cifras + 0.2], [33.4, 0.25, 0.5], 'resina'),
    ...seLee(estado).map((bit, i) =>
      enCuesta(
        tarjeta(
          `cifra/${String(VALEN[i])}`,
          'cifras',
          [xDe(i), 0, Z.cifras],
          { renglones: [String(bit)], cuerpo: 2.7, ancho: 3.8, fondo: 3.4, grosor: 0.3 },
          { luz: enciende(estado, 'cifras') * (bit === 1 ? 1 : 0.35) },
        ),
        35,
      ),
    ),
  ];
}

function pesos(estado: Estado): readonly Solido[] {
  const callan = estado.hasta === 'cifras';
  return seLee(estado).map((bit, i) =>
    enCuesta(
      tarjeta(
        `vale/${String(VALEN[i])}`,
        'pesos',
        [xDe(i), 0, Z.pesos],
        {
          renglones: callan ? [] : [String(VALEN[i])],
          cuerpo: CUERPO,
          ancho: 3.8,
          fondo: 2.6,
          grosor: 0.3,
          material: bit === 1 && !callan ? 'papel' : 'carton',
        },
        { luz: enciende(estado, 'pesos') * bit },
      ),
      35,
    ),
  );
}

/** «64 + 8 = 72», y lo que es en ASCII. */
function laLetra(estado: Estado): Solido {
  const total = suma(estado);
  const llenos = seLee(estado).flatMap((bit, i) => (bit === 1 ? [String(VALEN[i])] : []));
  const cuenta =
    llenos.length < 2
      ? String(total)
      : llenos.length > 4
        ? `suma ${String(total)}`
        : `${llenos.join(' + ')} = ${String(total)}`;
  return enCuesta(
    tarjeta(
      'letra',
      'letra',
      [0, 0, Z.letra],
      {
        renglones: estado.hasta === undefined ? [`${cuenta}: ${enAscii(total)}`] : [],
        cuerpo: 2.2,
        ancho: 30,
        fondo: 3.4,
        grosor: 0.35,
      },
      { luz: enciende(estado, 'letra') },
    ),
    35,
  );
}

const CADA = 64;
const VUELTAS = 5;
const ENTRE = 8;
const xDeLaHora = (hora: number): number => -16 + (hora / CADA) * ENTRE;

/** De 0 a 256 milésimas de segundo, con una marca en cada refresco de esta fila. */
function calendario(estado: Estado): readonly Solido[] {
  const { hora, parado = false } = estado;
  const luz = enciende(estado, 'refresco');
  return [
    caja('calendario', 'refresco', [0, 0, Z.calendario], [38, 0.3, 5.4], 'papel', {
      impresos: Array.from({ length: VUELTAS }, (_, i) =>
        i === VUELTAS - 1
          ? letra(`${String(i * CADA)} ms`, 2.34, [xDeLaHora(i * CADA) - 1.7, 1.5])
          : letra(String(i * CADA), 2.34, [xDeLaHora(i * CADA), 1.5]),
      ),
    }),
    caja('raíl', 'refresco', [0, 0.3, Z.calendario - 1.2], [33.4, 0.1, 0.3], 'resina'),
    // Una marca por refresco. Si se ha parado, no hay ninguna.
    ...Array.from({ length: VUELTAS - 1 }, (_, i) =>
      caja(
        `refresco/${String(i + 1)}`,
        'refresco',
        [xDeLaHora((i + 1) * CADA), parado ? 0.05 : 0.3, Z.calendario - 1.2],
        parado ? [0.4, 0.1, 0.4] : [0.7, 1.5, 0.7],
        'cobre',
        { luz: hora === (i + 1) * CADA ? luz : 0 },
      ),
    ),
    {
      id: 'ahora',
      pieza: 'refresco',
      forma: 'esfera',
      en: [xDeLaHora(hora), 0.4, Z.calendario - 0.2],
      mide: [1.2, 1.2, 1.2],
      material: 'dato',
      luz: 1,
    },
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...vasos(estado),
  ...fuga(estado),
  regla(),
  ...nivel(estado),
  ...cifras(estado),
  ...pesos(estado),
  laLetra(estado),
  ...calendario(estado),
];

/** Unos y ceros, del vaso del 128 al del 1. */
const con = (bits: string): readonly number[] => Array.from(bits, Number);
/** La H con sus dos llenos a otra altura. */
const laH = (del64: number, del8: number): readonly number[] => [0, del64, 0, 0, del8, 0, 0, 0];

export const REPOSO: Estado = { ocurre: ['letra'], lleno: laH(1, 1), hora: 0 };
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -8, altura: 36 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-7,
  pose: POSE,
  // Los vasos están en fila, y el mismo plano los abre a todos por delante.
  corte: { grados: 90, pasaPor: [0, 0, 0], recorrido: VASO[2], parte: 0.5 },
  solidos: solidos(estado),
});

const PASOS = {
  sumar: [
    { ocurre: ['cifras'], lleno: laH(1, 1), hora: 0, hasta: 'cifras' },
    { ocurre: ['pesos'], lleno: laH(1, 1), hora: 0, hasta: 'pesos' },
    REPOSO,
  ],
  'escribir-otra': [
    { ocurre: ['letra', 'cifras'], lleno: con('01101000'), hora: 0 },
    { ocurre: ['letra', 'cifras'], lleno: con('01001001'), hora: 0 },
    { ocurre: ['letra', 'cifras'], lleno: con('11111111'), hora: 0 },
  ],
  'nadie-rellena': [
    { ocurre: ['fuga'], lleno: laH(1, 1), hora: 0, gotea: true, parado: true },
    { ocurre: ['nivel'], lleno: laH(0.84, 0.77), hora: 64, gotea: true, parado: true },
    { ocurre: ['letra', 'cifras'], lleno: laH(0.6, 0.42), hora: 192, gotea: true, parado: true },
    { ocurre: ['letra', 'cifras'], lleno: laH(0.45, 0.28), hora: 256, gotea: true, parado: true },
  ],
  'a-tiempo': [
    { ocurre: ['fuga'], lleno: laH(0.85, 0.78), hora: 60, gotea: true },
    { ocurre: ['refresco'], lleno: laH(1, 1), hora: 64 },
    { ocurre: ['fuga'], lleno: laH(0.85, 0.78), hora: 124, gotea: true },
  ],
  'al-reves': [
    { ocurre: ['vasos', 'cifras'], lleno: con('10110111'), hora: 0, alReves: true },
    {
      ocurre: ['letra', 'cifras'],
      lleno: [0.7, 0, 0.42, 0.66, 0, 0.72, 0.64, 0.68],
      hora: 192,
      alReves: true,
      gotea: true,
      parado: true,
    },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
