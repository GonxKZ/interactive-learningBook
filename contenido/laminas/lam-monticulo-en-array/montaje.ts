/**
 * Dos montículos con los mismos doce números. Cada uno son dos cosas: delante, el array, y detrás, un armazón de alambre con
 * forma de árbol. Los números son fichas posadas en el armazón. Al despiezarlo caen todas en su casilla, y el armazón se
 * queda vacío: el árbol no está guardado en ninguna parte, sale de la cuenta que hay escrita delante.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const HIJOS = { dos: 2, cuatro: 4 } as const;
type Cual = keyof typeof HIJOS;
const LOS_DOS = ['dos', 'cuatro'] as const satisfies readonly Cual[];

/* ---- Los números ---- */

/** En el orden en que llegan en `colas-de-prioridad/monticulo`. */
const LLEGAN = [31, 18, 40, 7, 25, 12, 60, 3, 45, 22, 9, 50] as const;

const padreDe = (casilla: number, cual: Cual): number => Math.floor((casilla - 1) / HIJOS[cual]);

/** Cada uno entra por el final y cambia de sitio con su padre mientras sea menor. */
function meterlos(cual: Cual): readonly number[] {
  const casillas: number[] = [];
  for (const numero of LLEGAN) {
    let aqui = casillas.push(numero) - 1;
    for (let padre = padreDe(aqui, cual); aqui > 0; padre = padreDe(aqui, cual)) {
      const deArriba = casillas[padre] ?? numero;
      if (deArriba <= numero) break;
      casillas[aqui] = deArriba;
      casillas[padre] = numero;
      aqui = padre;
    }
  }
  return casillas;
}

export const AL_EMPEZAR: Readonly<Record<Cual, readonly number[]>> = {
  dos: meterlos('dos'),
  cuatro: meterlos('cuatro'),
};

/** Dónde está un número: en una casilla, apartado porque ya ha salido, o en el aire encima de la suya. */
type Sitio = number | 'fuera' | 'en-el-aire';

export interface Estado {
  /** Los que no están donde al empezar. */
  readonly movidos: Readonly<Record<Cual, Readonly<Record<number, Sitio>>>>;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const fichas = (cual: Cual, ...numeros: readonly number[]): readonly string[] =>
  numeros.map((numero) => `ficha-${cual}-${String(numero)}`);

const SALE = { 3: 'fuera', 50: 'en-el-aire' } as const;
export const REPOSO: Estado = { movidos: { dos: {}, cuatro: {} }, luces: [] };
const ACABADO = { 3: 'fuera', 7: 0, 9: 1, 22: 4, 50: 10 } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  sacar: [
    { movidos: { dos: SALE, cuatro: {} }, luces: fichas('dos', 3, 50) },
    { movidos: { dos: { ...SALE, 7: 0 }, cuatro: {} }, luces: fichas('dos', 7, 12) },
    { movidos: { dos: { ...SALE, 7: 0, 9: 1 }, cuatro: {} }, luces: fichas('dos', 18, 9) },
    { movidos: { dos: ACABADO, cuatro: {} }, luces: fichas('dos', 25, 22, 50) },
    { movidos: { dos: ACABADO, cuatro: SALE }, luces: fichas('cuatro', 7, 9, 18, 25) },
    { movidos: { dos: ACABADO, cuatro: { ...SALE, 7: 0 } }, luces: fichas('cuatro', 31, 60, 12, 45) },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const CASILLAS = LLEGAN.length;
const PASO = 1.72;
const LARGO = CASILLAS * PASO;
const LADO: Readonly<Record<Cual, number>> = { dos: -1, cuatro: 1 };
const xDe = (cual: Cual): number => LADO[cual] * (LARGO / 2 + 1.5);

/** Todo está en cuesta. Tumbada, la letra se vería a la mitad de alto. */
const TABLA = { alto: 0.35, fondo: 5 } as const;
const { giro, punto } = atril([0, 0, 6]);
/** Lo que sube cada renglón del array desde el borde de delante. */
const RENGLON = { cuenta: 0.85, numeros: 2.25, casillas: 3.75 } as const;
const CASILLA = { alto: 0.3, fondo: 1.9 } as const;
const FICHA = { ancho: 1.7, alto: 0.45 } as const;

/** Las puntas del armazón: la de atrás es la raíz, que es también la más alta. */
const ATRAS = -6.6;
const DELANTE = -0.2;
const ALTURA = 3.6;
/** El armazón cuelga de un mástil, y así el atril no tapa el último piso. */
const SUELO = 3;

/** El piso de cada casilla, contando desde la raíz. */
function pisoDe(casilla: number, cual: Cual): number {
  let piso = 0;
  for (let aqui = casilla; aqui > 0; aqui = padreDe(aqui, cual)) piso += 1;
  return piso;
}

/** El primer hueco de cada piso del de dos, y los huecos que hay en él. Van repartidos por igual. */
const enElDeDos = (casilla: number): number => {
  const deEsePiso = 2 ** pisoDe(casilla, 'dos');
  return ((casilla - deEsePiso + 1.5) / deEsePiso - 0.5) * LARGO;
};

/** En el de cuatro solo tienen hijos los dos primeros, así que a los otros les basta con su sitio. */
const enElDeCuatro = (casilla: number): number => {
  const columna = casilla > 4 ? casilla - 5 : ({ 0: 5.2, 1: 1.5, 2: 5.4, 3: 8.4, 4: 9.9 }[casilla] ?? 0);
  return ((columna + 0.5) / 10.9 - 0.5) * LARGO;
};

/** Donde se posa la ficha de una casilla en el armazón. */
function enElArmazon(casilla: number, cual: Cual): V3 {
  const pisos = cual === 'dos' ? 3 : 2;
  const baja = pisoDe(casilla, cual) / pisos;
  const x = cual === 'dos' ? enElDeDos(casilla) : enElDeCuatro(casilla);
  return [xDe(cual) + x, SUELO + ALTURA * (1 - baja), ATRAS + (DELANTE - ATRAS) * baja];
}

const enElArray = (casilla: number, cual: Cual, encima = 0): V3 =>
  punto(xDe(cual) + (casilla - (CASILLAS - 1) / 2) * PASO, RENGLON.casillas, TABLA.alto + encima);

/* ---- Lo que se ve ---- */

const PISOS = {
  dos: ['raiz', 'segundo', 'tercero', 'ultimo'],
  cuatro: ['raiz', 'hermanos', 'nietos'],
} as const;
const piezaDe = (casilla: number, cual: Cual): string =>
  `${cual}/${PISOS[cual][pisoDe(casilla, cual)] ?? 'raiz'}`;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
const TODAS = Array.from({ length: CASILLAS }, (_, casilla) => casilla);

function mastil(cual: Cual): Solido {
  const [x, y, z] = enElArmazon(0, cual);
  return {
    ...{ id: `mastil-${cual}`, pieza: cual, forma: 'cilindro', material: 'aluminio' },
    ...{ en: [x, 0, z - 0.7], mide: [0.35, y - 0.1, 0.35] },
  };
}

/** Un aro por casilla, y un alambre a su padre. Todo cuelga de la raíz, que está en lo alto de un mástil. */
const armazon = (cual: Cual): readonly Solido[] => [
  mastil(cual),
  ...TODAS.flatMap((casilla): readonly Solido[] => {
    const [x, y, z] = enElArmazon(casilla, cual);
    const pieza = piezaDe(casilla, cual);
    const [px, py, pz] = enElArmazon(padreDe(casilla, cual), cual);
    return [
      {
        ...{ id: `aro-${cual}-${String(casilla)}`, pieza, forma: 'cilindro', material: 'aluminio' },
        ...{ en: [x, y - 0.12, z - 0.08], giro },
        mide: [FICHA.ancho + 0.3, 0.14, FICHA.ancho + 0.3],
      },
      ...(casilla === 0
        ? []
        : [
            {
              ...{ id: `alambre-${cual}-${String(casilla)}`, pieza, forma: 'hilo', material: 'aluminio' },
              ...{ en: [px, py - 0.2, pz - 0.15], hasta: [x, y - 0.2, z - 0.15], radio: 0.1 },
            } satisfies Solido,
          ]),
    ];
  }),
];

/** Las fichas. Una que se mueve es la misma en todos los pasos, y va de un sitio a otro. */
const lasFichas = (estado: Estado, cual: Cual): readonly Solido[] =>
  AL_EMPEZAR[cual].map((numero, casilla): Solido => {
    const sitio = estado.movidos[cual][numero] ?? casilla;
    const [rx, ry, rz] = enElArmazon(0, cual);
    const [x, y, z] = enElArmazon(typeof sitio === 'number' ? sitio : casilla, cual);
    const en: V3 =
      sitio === 'fuera' ? [rx - 3.4, ry + 0.7, rz + 0.6] : [x, sitio === 'en-el-aire' ? y + 1.1 : y, z];
    const [ax, ay, az] = enElArray(typeof sitio === 'number' ? sitio : casilla, cual, CASILLA.alto);
    const id = `ficha-${cual}-${String(numero)}`;
    return {
      ...{ id, pieza: piezaDe(casilla, cual), forma: 'cilindro', en, material: 'papel' },
      ...{ mide: [FICHA.ancho, FICHA.alto, FICHA.ancho], giro },
      impresos: [letra(String(numero), 1.35)],
      luz: luzDe(estado, id),
      // Al despiezarlo, cada una cae en su casilla.
      aparte: [ax - en[0], ay - en[1], az - en[2]],
      turno: casilla / CASILLAS,
    };
  });

const CUENTA: Readonly<Record<Cual, string>> = {
  dos: 'hijos de i: 2i + 1 y 2i + 2',
  cuatro: 'hijos de i: de 4i + 1 a 4i + 4',
};

/** El array, con lo que hay en cada casilla y, debajo, cuál es cada una y dónde están sus hijas. */
function elArray(estado: Estado, cual: Cual): readonly Solido[] {
  const enSuSitio = new Map(
    AL_EMPEZAR[cual].map((numero, casilla) => [estado.movidos[cual][numero] ?? casilla, numero] as const),
  );
  return [
    caja(
      `tabla-${cual}`,
      cual,
      punto(xDe(cual), TABLA.fondo / 2),
      [LARGO + 0.6, TABLA.alto, TABLA.fondo],
      'carton',
      {
        giro,
        impresos: [
          ...TODAS.map((casilla) =>
            letra(String(casilla), 1.05, [
              (casilla - (CASILLAS - 1) / 2) * PASO,
              TABLA.fondo / 2 - RENGLON.numeros,
            ]),
          ),
          letra(CUENTA[cual], 1.2, [0, TABLA.fondo / 2 - RENGLON.cuenta]),
        ],
      },
    ),
    ...TODAS.map((casilla) => {
      const numero = enSuSitio.get(casilla);
      return caja(
        `casilla-${cual}-${String(casilla)}`,
        piezaDe(casilla, cual),
        enElArray(casilla, cual),
        [PASO - 0.12, CASILLA.alto, CASILLA.fondo],
        'papel',
        {
          giro,
          tono: numero === undefined ? -0.35 : -0.05,
          impresos: numero === undefined ? [] : [letra(String(numero), 1.3)],
        },
      );
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] =>
  LOS_DOS.flatMap((cual) => [...armazon(cual), ...lasFichas(estado, cual), ...elArray(estado, cual)]);

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
