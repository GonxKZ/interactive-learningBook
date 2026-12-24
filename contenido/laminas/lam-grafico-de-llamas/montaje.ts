/**
 * Dos torres de cajas. En la de la izquierda cada caja se apoya en la función que la llamó, y su ancho es la parte de
 * las muestras en las que estaba en la pila. La de la derecha es la del mismo programa con el piso de en medio perdido,
 * y las tres cajas de arriba se han juntado en una. Los anchos salen de `ejemplos/perfilar/perfilador`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

/** Muestras en las que se encontró cada pila, en el orden en que se dibujan, que es el del alfabeto. */
const PILAS = [
  { id: 'avisos', renglones: [], muestras: 295 },
  { id: 'cartas', renglones: ['leer_cartas', '60 %'], muestras: 1719 },
  { id: 'noticias', renglones: ['leer_', 'noticias', '30 %'], muestras: 859 },
] as const;
const TODAS = PILAS.reduce((suma, { muestras }) => suma + muestras, 0);

export interface Estado {
  /** Cuántos pisos tiene ya la primera torre. */
  readonly pisos: 1 | 2 | 3;
  /** Si ya está encima de `main` la única caja que le queda a la segunda. */
  readonly rota: boolean;
  readonly enciende: 'main' | 'cartas' | 'contar' | 'la-que-queda' | null;
}

export const REPOSO: Estado = { pisos: 3, rota: true, enciende: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'dos-dibujos': [
    { pisos: 1, rota: false, enciende: 'main' },
    { pisos: 2, rota: false, enciende: 'cartas' },
    { pisos: 3, rota: false, enciende: 'contar' },
    { pisos: 3, rota: true, enciende: 'la-que-queda' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const ANCHO = 15.5;
const PISO = 4.2;
const HONDO = 3.4;
const SUELO = 0.4;
const RENDIJA = 0.14;
const TORRES = { enteras: -18, rotas: 2.2 } as const;

interface Bloque {
  readonly id: string;
  readonly pieza: string;
  /** Desde dónde y hasta dónde, de 0 a 1, a lo ancho de su torre. */
  readonly tramo: readonly [desde: number, hasta: number];
  readonly piso: 0 | 1 | 2;
  readonly renglones: readonly string[];
  readonly cuerpo?: number;
  readonly material: Material;
  readonly luz: number;
}

/** Una caja de pie, con lo que lleva escrito mirando a quien lee. */
function bloque(torre: keyof typeof TORRES, { id, pieza, tramo, piso, renglones, ...uno }: Bloque): Solido {
  const [desde, hasta] = tramo;
  const cuerpo = uno.cuerpo ?? 1.1;
  return caja(
    `${torre}-${id}`,
    `${torre}/${pieza}`,
    [TORRES[torre] + ((desde + hasta) / 2) * ANCHO, SUELO + (piso + 0.5) * PISO, -HONDO / 2],
    [(hasta - desde) * ANCHO - RENDIJA, HONDO, PISO - RENDIJA],
    uno.material,
    {
      giro: [90, 0, 0],
      // De pie les da menos luz que tumbadas.
      tono: 0.55,
      luz: uno.luz,
      aparte: [0, piso * 1.5, 0],
      turno: piso === 2 ? 0 : 0.4,
      // Un renglón vacío deja su hueco: sirve para subir el nombre por encima del atril.
      impresos: renglones.flatMap((texto, i) =>
        texto === '' ? [] : [letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * cuerpo * 1.25])],
      ),
    },
  );
}

const luzSi = (enciende: Estado['enciende'], cual: Estado['enciende']): number => (enciende === cual ? 1 : 0);

function enteras({ pisos, enciende }: Estado): readonly Solido[] {
  let desde = 0;
  const encima = PILAS.flatMap(({ id, renglones, muestras }): readonly Solido[] => {
    const tramo = [desde, desde + muestras / TODAS] as const;
    desde = tramo[1];
    return [
      ...(pisos >= 2
        ? [
            bloque('enteras', {
              id,
              pieza: id,
              tramo,
              piso: 1,
              renglones,
              cuerpo: id === 'cartas' ? 1.1 : 0.85,
              material: 'cobre',
              luz: id === 'cartas' ? luzSi(enciende, 'cartas') : 0,
            }),
          ]
        : []),
      ...(pisos >= 3
        ? [
            bloque('enteras', {
              id: `contar-${id}`,
              pieza: 'contar',
              tramo,
              piso: 2,
              renglones:
                id === 'avisos' ? [] : id === 'cartas' ? ['contar_palabras'] : ['contar_', 'palabras'],
              cuerpo: id === 'cartas' ? 0.95 : 0.85,
              material: 'oro',
              luz: luzSi(enciende, 'contar'),
            }),
          ]
        : []),
    ];
  });
  return [
    bloque('enteras', {
      id: 'main',
      pieza: 'main',
      tramo: [0, 1],
      piso: 0,
      renglones: ['main   100 %', ''],
      cuerpo: 1.2,
      material: 'ceramica',
      luz: luzSi(enciende, 'main'),
    }),
    ...encima,
    // En su caja no cabe el nombre, así que va por fuera.
    ...(pisos >= 2
      ? [
          caja(
            'nombre-de-avisos',
            'enteras/avisos',
            [TORRES.enteras - 3.4, SUELO + 1.5 * PISO, HONDO / 2 - 0.5],
            [6.6, 0.25, 2.6],
            'papel',
            {
              giro: [90, 0, 0],
              aparte: [-1, 1.5, 0],
              turno: 0.4,
              impresos: [letra('leer_avisos', 0.85, [0, -0.55]), letra('10 %', 0.85, [0, 0.55])],
            },
          ),
        ]
      : []),
  ];
}

const rotas = ({ rota, enciende }: Estado): readonly Solido[] => [
  bloque('rotas', {
    id: 'main',
    pieza: 'main',
    tramo: [0, 1],
    piso: 0,
    renglones: ['main   100 %', ''],
    cuerpo: 1.2,
    material: 'ceramica',
    luz: 0,
  }),
  ...(rota
    ? [
        bloque('rotas', {
          id: 'contar',
          pieza: 'contar',
          tramo: [0, 1],
          piso: 1,
          renglones: ['contar_palabras', '100 %'],
          material: 'oro',
          luz: luzSi(enciende, 'la-que-queda'),
        }),
      ]
    : []),
];

/** Con qué se compiló, en un atril delante de cada torre. */
const opciones = (torre: keyof typeof TORRES, renglones: readonly string[]): Solido =>
  caja(
    `opciones-${torre}`,
    torre,
    [TORRES[torre] + ANCHO / 2, SUELO + 1.05, HONDO / 2 + 2.9],
    [ANCHO + 0.8, 0.3, 2.6],
    'papel',
    {
      giro: [52, 0, 0],
      impresos: renglones.map((texto, i) => letra(texto, 0.92, [0, (i - (renglones.length - 1) / 2) * 1.12])),
      aparte: [0, 0, 1.4],
      turno: 0.8,
    },
  );

function solidosDe(estado: Estado): readonly Solido[] {
  const [suyas, otras] = [
    [...enteras(estado), opciones('enteras', ['-O2', '-fno-optimize-sibling-calls'])],
    [...rotas(estado), opciones('rotas', ['-O2'])],
  ];
  const suelo = (torre: keyof typeof TORRES): Solido =>
    caja(
      `suelo-${torre}`,
      torre,
      [TORRES[torre] + ANCHO / 2, 0, 1.6],
      [ANCHO + 0.8, SUELO, HONDO + 4.8],
      'carton',
    );
  return [suelo('enteras'), suelo('rotas'), ...suyas, ...otras];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 20 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
