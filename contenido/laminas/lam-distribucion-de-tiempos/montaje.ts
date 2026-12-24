/**
 * Dos gradas con sesenta fichas, una por medida. Cada ficha está en su sitio del eje, y las que caen en los mismos dos
 * ciclos se apilan, así que el montón enseña dónde están casi todas. Tres se salen del eje y van aparte, a la derecha.
 * Las medidas son las de `ejemplos/medir/contra-si-mismo`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const MEDIDAS = {
  a: [
    231.3, 207.2, 208.8, 210.1, 229.8, 217.4, 213.5, 236.3, 208.8, 209.6, 209.2, 209.8, 214.5, 209.6, 211.1,
    210.1, 210.8, 215.5, 210.9, 216.1, 232.9, 214.9, 213.9, 242.5, 216.1, 219.1, 239.7, 215.2, 218.8, 217.9,
  ],
  b: [
    208.3, 4806.9, 215.1, 207.3, 212.5, 212.3, 212.2, 209.7, 209.9, 216.2, 361.2, 208.8, 210.6, 234.6, 215.1,
    210.8, 233.6, 211.4, 212, 211.1, 212.3, 213.6, 214.7, 214.3, 216.1, 216, 220.5, 217.9, 218.1, 476.5,
  ],
} as const;
type Version = keyof typeof MEDIDAS;
/** La segunda: 207,2 contra 4806,9. */
const PAREJA = 1;

const MEDIANA = { a: 214.7, b: 214 } as const;
const INTERVALO = { a: [210.8, 217.4], b: [212, 216.1] } as const;
const MEDIA_DE_B = 381.3;

type Encendido = 'pareja' | 'media' | 'mediana' | 'intervalo';

export interface Estado {
  /** Cuántas parejas de medidas hay ya sobre la mesa: la segunda sola, o las treinta. */
  readonly solas: boolean;
  /** Lo que se ha calculado ya con ellas. */
  readonly hay: readonly ('media' | 'mediana' | 'intervalo')[];
  readonly enciende: Encendido | null;
}

export const REPOSO: Estado = { solas: false, hay: ['media', 'mediana', 'intervalo'], enciende: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-vez-o-treinta': [
    { solas: true, hay: [], enciende: 'pareja' },
    { solas: false, hay: ['media'], enciende: 'media' },
    { solas: false, hay: ['media', 'mediana'], enciende: 'mediana' },
    { solas: false, hay: ['media', 'mediana', 'intervalo'], enciende: 'intervalo' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const enX = (ciclos: number): number => (ciclos - 225) * 0.64;
const TRAMO = 2;
const PRIMERO = 206;
const tramoDe = (ciclos: number): number => Math.floor((ciclos - PRIMERO) / TRAMO);
/** Las que no caben en el eje, por orden. La media de B cae entre las dos primeras. */
const LEJOS = [361.2, MEDIA_DE_B, 476.5, 4806.9] as const;
const enElBorde = (ciclos: number): number => 16.8 + LEJOS.findIndex((uno) => uno === ciclos) * 3.9;
const sitioDe = (ciclos: number): number =>
  ciclos < 250 ? enX(PRIMERO + TRAMO * (tramoDe(ciclos) + 0.5)) : enElBorde(ciclos);

const [IZQUIERDA, CORTE, DERECHA] = [enX(204.6), enX(245.2), enElBorde(4806.9) + 2.4];
/** Los dos escalones de la grada: A, arriba y al fondo. En el frente de cada uno va lo que se ha calculado. */
const GRADA = { a: { alto: 7, z: -3.2 }, b: { alto: 3, z: 3.2 } } as const;
const FONDO = 6.2;
const FICHA = { ancho: 1.16, alto: 0.5 } as const;
const conComa = (n: number): string => n.toFixed(1).replace('.', ',');

function fichas(version: Version, { solas, enciende }: Estado): readonly Solido[] {
  const { alto, z } = GRADA[version];
  const montones = new Map<number, number>();
  return MEDIDAS[version].flatMap((ciclos, i): readonly Solido[] => {
    const x = sitioDe(ciclos);
    const debajo = montones.get(x) ?? 0;
    montones.set(x, debajo + 1);
    const dePareja = i === PAREJA;
    if (solas && !dePareja) return [];
    return [
      {
        id: `ficha-${version}-${String(i + 1)}`,
        pieza: dePareja ? 'pareja' : version,
        forma: 'cilindro',
        en: [x, alto + debajo * FICHA.alto, z - 1],
        mide: [FICHA.ancho, FICHA.alto - 0.06, FICHA.ancho],
        material: dePareja ? 'oro' : 'estaño',
        tono: debajo % 2 === 0 ? 0 : -0.25,
        luz: dePareja && enciende === 'pareja' ? 1 : 0,
        aparte: [0, dePareja ? 3 : 1.2, 0],
        turno: dePareja ? 0.6 : 0.3,
      },
    ];
  });
}

/**
 * Una placa en el frente del escalón, con una aguja que sube desde su borde y cruza el eje hasta el pie de las fichas.
 * Dice en qué sitio está sin taparle nada a ningún montón.
 */
function aguja(
  id: string,
  pieza: string,
  version: Version,
  x: number,
  renglones: readonly string[],
  luz: number,
  lado: -1 | 1 = 1,
): readonly Solido[] {
  const { alto, z } = GRADA[version];
  const frente = z + FONDO / 2;
  const comun = { aparte: [0, 1.6, 1.3], turno: 0, luz } as const;
  const dos = renglones.length > 1;
  const ancho = dos ? 6.8 : 9.4;
  return [
    caja(`${id}/sube`, pieza, [x, alto - 0.75, frente + 0.12], [0.22, 0.95, 0.22], 'cobre', comun),
    caja(`${id}/cruza`, pieza, [x, alto + 0.14, frente - 1.15], [0.22, 0.12, 2.6], 'cobre', comun),
    caja(
      `${id}/placa`,
      pieza,
      [x + lado * (ancho / 2 - 0.1), alto - 1.85, frente],
      [ancho, 0.25, dos ? 2.2 : 2.6],
      'papel',
      {
        ...comun,
        giro: [90, 0, 0],
        impresos: renglones.map((uno, i) =>
          letra(uno, dos ? 1.1 : 2.3, [0, dos ? (i - 0.5) * 1.05 : 0], {
            letra: dos && i === 0 ? 'interfaz' : 'codigo',
          }),
        ),
      },
    ),
  ];
}

/** El eje va delante de las fichas, en el borde del escalón. */
const eje = (
  id: string,
  version: Version,
  [de, a]: readonly [number, number],
  numeros: readonly (readonly [x: number, texto: string])[],
): Solido =>
  caja(id, null, [(de + a) / 2, GRADA[version].alto, GRADA[version].z + 2.2], [a - de, 0.14, 1.7], 'papel', {
    impresos: numeros.map(([x, texto]) => letra(texto, 1.1, [x - (de + a) / 2, 0])),
  });

const luzSi = (enciende: Encendido | null, cual: Encendido): number => (enciende === cual ? 1 : 0);

function escalon(version: Version, { hay, enciende }: Estado): readonly Solido[] {
  const { alto, z } = GRADA[version];
  const [desde, hasta] = INTERVALO[version];
  return [
    caja(
      `grada-${version}`,
      version,
      [(IZQUIERDA + CORTE) / 2, 0, z],
      [CORTE - IZQUIERDA, alto, FONDO],
      'carton',
    ),
    eje(
      `eje-${version}`,
      version,
      [IZQUIERDA, CORTE],
      [210, 220, 230, 240].map((n) => [enX(n), String(n)]),
    ),
    tarjeta(`nombre-${version}`, version, [IZQUIERDA - 2, 0, z], {
      renglones: [version.toUpperCase()],
      cuerpo: 3.4,
      ancho: 3.8,
      fondo: FONDO,
      grosor: alto,
    }),
    ...(hay.includes('intervalo')
      ? [
          caja(
            `intervalo-${version}`,
            `${version}/intervalo`,
            [(enX(desde) + enX(hasta)) / 2, alto, z + 0.55],
            [enX(hasta) - enX(desde), 0.4, 1],
            'cobre',
            { luz: luzSi(enciende, 'intervalo'), aparte: [0, 1.2, 0], turno: 0.6 },
          ),
        ]
      : []),
    ...(hay.includes('mediana')
      ? aguja(
          `mediana-${version}`,
          `${version}/mediana`,
          version,
          enX(MEDIANA[version]),
          ['mediana', conComa(MEDIANA[version])],
          luzSi(enciende, 'mediana'),
        )
      : []),
  ];
}

/** Donde el eje se corta: tres medidas de B que a escala quedarían fuera de la página, y su media. */
function losDeLejos({ hay, enciende }: Estado): readonly Solido[] {
  const { alto, z } = GRADA.b;
  const [de, a] = [CORTE + 1.6, DERECHA] as const;
  return [
    caja('grada-lejos', 'b', [(de + a) / 2, 0, z], [a - de, alto, FONDO], 'carton'),
    eje(
      'eje-lejos',
      'b',
      [de, a],
      LEJOS.filter((uno) => uno !== MEDIA_DE_B).map((uno) => [enElBorde(uno), conComa(uno)]),
    ),
    ...(hay.includes('media')
      ? aguja(
          'media-b',
          'b/media',
          'b',
          enElBorde(MEDIA_DE_B),
          ['media', conComa(MEDIA_DE_B)],
          luzSi(enciende, 'media'),
        )
      : []),
  ];
}

/** El hilo que ata a las dos de la pareja. Lo que tardaron va escrito solo cuando se habla de ella. */
function atadura({ enciende }: Estado): readonly Solido[] {
  const deEllas = enciende === 'pareja';
  if (enciende !== null && !deEllas) return [];
  return [
    ...(deEllas
      ? [
          ...aguja('tiempo-de-a', 'pareja', 'a', sitioDe(207.2), ['207,2'], 0),
          ...aguja('tiempo-de-b', 'pareja', 'b', sitioDe(4806.9), ['4806,9'], 0, -1),
        ]
      : []),
    {
      id: 'atadura',
      pieza: 'pareja',
      forma: 'hilo',
      en: [sitioDe(207.2), GRADA.a.alto + FICHA.alto, GRADA.a.z - 1],
      hasta: [sitioDe(4806.9), GRADA.b.alto + FICHA.alto, GRADA.b.z - 1],
      radio: deEllas ? 0.12 : 0.07,
      arco: 4,
      material: 'cobre',
      luz: deEllas ? 1 : 0,
      aparte: [0, 3, 0],
      turno: 0.6,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...escalon('a', estado),
  ...escalon('b', estado),
  ...losDeLejos(estado),
  ...fichas('a', estado),
  ...fichas('b', estado),
  ...atadura(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -10, altura: 34 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
