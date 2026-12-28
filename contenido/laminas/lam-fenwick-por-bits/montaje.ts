/**
 * Un tablero con una columna por posición. En ella está escrito su número en binario, de abajo arriba: el bit del 1, el del
 * 2, el del 4… Encima, una tabla por casilla. Cada una va en el renglón de su último uno, empieza en su columna y se
 * alarga hacia la izquierda tantos números como valga ese uno.
 *
 * Por eso, para sumar hasta una columna, basta con mirar los unos que tiene: a la izquierda de cada uno está, pegada, la
 * tabla que hace falta. Un marco que corre, como el de una regla de cálculo, dice qué posición se está mirando.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const CUANTAS = 16;
const BITS = 5;
const TODAS = Array.from({ length: CUANTAS }, (_, i) => i + 1);

/** En qué renglón está el último uno, contando desde el del 1. */
const ultimoDe = (posicion: number): number => Math.log2(posicion & -posicion);
const tieneUno = (posicion: number, bit: number): boolean => (posicion & (1 << bit)) !== 0;

export interface Estado {
  /** La posición que rodea el marco. */
  readonly mira: number;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const tablas = (...cuales: readonly number[]): readonly string[] =>
  cuales.map((cual) => `tabla-${String(cual)}`);
const unos = (posicion: number, ...bits: readonly number[]): readonly string[] =>
  bits.map((bit) => `uno-${String(posicion)}-${String(bit)}`);
const elUltimo = (posicion: number): readonly string[] => unos(posicion, ultimoDe(posicion));
const numeros = (hasta: number, desde = 1): readonly string[] =>
  TODAS.filter((uno) => uno >= desde && uno <= hasta).map((uno) => `numero-${String(uno)}`);

export const REPOSO: Estado = { mira: 13, luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'sumar-trece': [
    { mira: 13, luces: unos(13, 0, 2, 3) },
    { mira: 13, luces: [...elUltimo(13), ...tablas(13)] },
    { mira: 12, luces: [...elUltimo(12), ...tablas(13, 12)] },
    { mira: 8, luces: [...elUltimo(8), ...tablas(13, 12, 8), ...numeros(13)] },
  ],
  'cambiar-el-cinco': [
    { mira: 5, luces: numeros(5, 5) },
    { mira: 5, luces: [...numeros(5, 5), ...elUltimo(5), ...tablas(5)] },
    { mira: 6, luces: [...numeros(5, 5), ...elUltimo(6), ...tablas(5, 6)] },
    { mira: 8, luces: [...numeros(5, 5), ...elUltimo(8), ...tablas(5, 6, 8)] },
    { mira: 16, luces: [...numeros(5, 5), ...elUltimo(16), ...tablas(5, 6, 8, 16)] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const PASO = 2.2;
/** Lo que se deja a la izquierda para escribir lo que vale cada renglón. */
const MARGEN = 2.4;
const LARGO = CUANTAS * PASO;
const xDe = (posicion: number): number => MARGEN / 2 + (posicion - (CUANTAS + 1) / 2) * PASO;

const TABLERO = 0.35;
const { giro, punto } = atril([0, 0, 7]);
/** Desde el borde de delante, cuesta arriba. En cada renglón, los bits van debajo de las tablas. */
const NUMERO = { sube: 1.1, fondo: 1.5 } as const;
const RENGLON = { primero: 2.75, paso: 2.95, tabla: 1.3, bit: 1.3 } as const;
const subeDelBit = (bit: number): number => RENGLON.primero + bit * RENGLON.paso;
const subeDeLaTabla = (bit: number): number => subeDelBit(bit) + (RENGLON.bit + RENGLON.tabla) / 2 + 0.16;
const FONDO = subeDeLaTabla(BITS - 1) + RENGLON.tabla / 2 + 0.3;
const GRUESO = { tabla: 0.4, uno: 0.14 } as const;

/** Desde dónde se mira, en grados. */
const MIRADA = { grados: -8, altura: 40 } as const;
/** Al despiezarlo, cada cosa sale hacia quien mira, y así no tapa lo que está escrito al lado. */
function hacia(cuanto: number): V3 {
  const [grados, altura] = [(MIRADA.grados * Math.PI) / 180, (MIRADA.altura * Math.PI) / 180];
  const enLaMesa = cuanto * Math.cos(altura);
  return [enLaMesa * Math.sin(grados), cuanto * Math.sin(altura), enLaMesa * Math.cos(grados)];
}

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/* ---- El tablero y lo que lleva escrito ---- */

const elTablero = (): Solido =>
  caja('tablero', 'posicion', punto(0, FONDO / 2), [LARGO + MARGEN + 0.5, TABLERO, FONDO], 'carton', {
    giro,
    impresos: Array.from({ length: BITS }, (_, bit) => bit).flatMap((bit) => {
      const z = FONDO / 2 - subeDelBit(bit);
      return [
        // Lo que vale el renglón.
        letra(String(2 ** bit), 1.65, [xDe(1) - PASO / 2 - MARGEN / 2, z - 0.55], { letra: 'interfaz' }),
        ...TODAS.filter((posicion) => !tieneUno(posicion, bit)).map((posicion) =>
          letra('0', 1.65, [xDe(posicion), z]),
        ),
      ];
    }),
  });

/** Los unos, en su ficha. El último de cada número es de cobre. */
const losUnos = (estado: Estado): readonly Solido[] =>
  TODAS.flatMap((posicion) =>
    Array.from({ length: BITS }, (_, bit) => bit)
      .filter((bit) => tieneUno(posicion, bit))
      .map((bit) => {
        const esElUltimo = bit === ultimoDe(posicion);
        const id = `uno-${String(posicion)}-${String(bit)}`;
        return caja(
          id,
          esElUltimo ? 'posicion/ultimo-uno' : 'posicion',
          punto(xDe(posicion), subeDelBit(bit), TABLERO),
          [1.4, GRUESO.uno, RENGLON.bit],
          esElUltimo ? 'cobre' : 'papel',
          {
            ...{ giro, luz: luzDe(estado, id), impresos: [letra('1', 1.65)] },
            ...(esElUltimo && { ejemplar: String(posicion) }),
          },
        );
      }),
  );

/* ---- Lo que va encima ---- */

const PIEZAS: Readonly<Record<number, string>> = {
  6: 'casillas/seis',
  8: 'casillas/ocho',
  12: 'casillas/doce',
  16: 'casillas/dieciseis',
};

/** Una por casilla, tan larga como lo que suma. */
const lasTablas = (estado: Estado): readonly Solido[] =>
  TODAS.map((posicion) => {
    const bit = ultimoDe(posicion);
    const larga = 2 ** bit;
    const desde = posicion - larga + 1;
    const id = `tabla-${String(posicion)}`;
    const enMedio = (desde + posicion) / 2;
    return caja(
      id,
      PIEZAS[posicion] ?? (bit === 0 ? 'casillas/impares' : 'casillas'),
      punto(xDe(enMedio), subeDeLaTabla(bit), TABLERO),
      [larga * PASO - 0.16, GRUESO.tabla, RENGLON.tabla],
      'papel',
      {
        giro,
        ejemplar: String(posicion),
        luz: luzDe(estado, id),
        impresos: [
          letra(String(posicion), 1.4, [(posicion - enMedio) * PASO, 0]),
          // En las cortas no cabe, y se ve por dónde van. A la izquierda, el marco no pasa nunca por encima.
          ...(larga < 4
            ? []
            : [
                letra(`${String(desde)} a ${String(posicion)}`, 1.4, [(desde + 1 - enMedio) * PASO, 0], {
                  letra: 'interfaz',
                }),
              ]),
        ],
        aparte: hacia(0.7 + 0.1 * bit),
      },
    );
  });

const losNumeros = (estado: Estado): readonly Solido[] =>
  TODAS.map((posicion) => {
    const id = `numero-${String(posicion)}`;
    return caja(
      id,
      'numeros',
      punto(xDe(posicion), NUMERO.sube, TABLERO),
      [PASO - 0.3, 0.12, NUMERO.fondo],
      'aluminio',
      { giro, ejemplar: String(posicion), luz: luzDe(estado, id), impresos: [letra(String(posicion), 1.5)] },
    );
  });

/** Cuatro listones alrededor de una columna. Corren por encima de todo lo demás. */
function elMarco({ mira }: Estado): readonly Solido[] {
  const [x, encima] = [xDe(mira), TABLERO + GRUESO.tabla + 0.08];
  const [desde, hasta] = [NUMERO.sube - NUMERO.fondo / 2 - 0.12, FONDO - 0.12];
  const mas: Mas = { giro, aparte: hacia(1.5) };
  const liston = (lado: string, en: V3, mide: V3): Solido =>
    caja(`marco-${lado}`, 'posicion', en, mide, 'oro', mas);
  return [
    ...[-1, 1].map((lado) =>
      liston(lado < 0 ? 'izquierda' : 'derecha', punto(x + (lado * PASO) / 2, (desde + hasta) / 2, encima), [
        0.16,
        0.25,
        hasta - desde,
      ]),
    ),
    ...[desde, hasta].map((sube, cual) =>
      liston(cual === 0 ? 'delante' : 'detras', punto(x, sube, encima), [PASO + 0.16, 0.25, 0.2]),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  elTablero(),
  ...losUnos(estado),
  ...lasTablas(estado),
  ...losNumeros(estado),
  ...elMarco(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRADA);

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
