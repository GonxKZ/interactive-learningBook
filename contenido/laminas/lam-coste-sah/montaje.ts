/**
 * Los mismos ocho triángulos tres veces, a la misma escala: en una caja sola, partidos por la mitad y partidos por el
 * hueco. El suelo vacío de cada caja es el aire. A la derecha, una torre tan alta como lo que cuesta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Hoja, Impreso, Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Reparto = 'juntos' | 'cuatro' | 'cinco';

export interface Estado {
  /** El reparto del que se habla. En él se encienden los triángulos que el rayo tiene que probar. */
  readonly mira: Reparto | 'caja' | 'caja/cinco' | null;
}
export const REPOSO: Estado = { mira: null };

export const estadoDelPaso = pasosDe({
  'probar-dos': [
    { mira: 'caja' },
    { mira: 'juntos' },
    { mira: 'cuatro' },
    { mira: 'cinco' },
    { mira: 'caja/cinco' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Las cuentas ——————————————————————————————————————————————————————————————— */

/** En qué metro empieza cada triángulo. Todos miden uno. */
export const TRIANGULOS = [0, 1, 2, 3, 4, 20, 21, 22] as const;

/** De un trozo de la fila: desde qué triángulo y hasta cuál, sin contarlo. */
type Trozo = readonly [desde: number, hasta: number];
const REPARTOS: Readonly<Record<Reparto, readonly Trozo[]>> = {
  juntos: [[0, 8]],
  cuatro: [
    [0, 4],
    [4, 8],
  ],
  cinco: [
    [0, 5],
    [5, 8],
  ],
};

/** De qué metro a qué metro va la caja de un trozo. */
export const metrosDe = ([desde, hasta]: Trozo): readonly [number, number] => [
  TRIANGULOS[desde] ?? 0,
  (TRIANGULOS[hasta - 1] ?? 0) + 1,
];
/** El área de una caja de un metro de alto y uno de fondo. */
export const areaDe = (trozo: Trozo): number => {
  const [desde, hasta] = metrosDe(trozo);
  return 4 * (hasta - desde) + 2;
};
const ENTERA: Trozo = [0, 8];
/** De cada cien rayos que tocan la caja grande, los que tocan esta. */
export const rayosDe = (trozo: Trozo): number => Math.round((100 * areaDe(trozo)) / areaDe(ENTERA));
/** Sin partir se prueban todos. Partida, se paga mirar las dos cajas y los triángulos de las que se tocan. */
export const costeDe = (reparto: Reparto): number => {
  const trozos = REPARTOS[reparto];
  const probados = trozos.reduce(
    (suma, trozo) => suma + (areaDe(trozo) / areaDe(ENTERA)) * (trozo[1] - trozo[0]),
    0,
  );
  return trozos.length === 1 ? probados : 1 + probados;
};
const escrito = (coste: number): string => String(Math.round(coste * 10) / 10).replace('.', ',');

/* — Cada reparto, en su fila ————————————————————————————————————————————————— */

const METRO = 1.5;
const IZQUIERDA = -21.6;
const enMetro = (metro: number): number => IZQUIERDA + metro * METRO;
const SUELO = 0.4;
const BORDE = 0.9;
const PARED = 0.28;
const FONDO = 3.5;
/** La mesa de cada reparto, con sus cajas detrás y lo que se lee delante. */
const MESA = { izquierda: IZQUIERDA - 0.6, derecha: 22.4, fondo: 7.4 };
const RENDIJA = 0.5;

interface Fila {
  readonly id: Reparto;
  readonly nombre: string;
  /** La pieza que es el reparto, y la de cada una de sus cajas. */
  readonly pieza: string;
  readonly cajas: readonly string[];
}
const FILAS: readonly Fila[] = [
  { id: 'juntos', nombre: 'sin partir', pieza: 'sin-partir', cajas: ['caja'] },
  {
    id: 'cuatro',
    nombre: '4 y 4',
    pieza: 'cortes/cuatro',
    cajas: ['cortes/cuatro', 'cortes/cuatro'],
  },
  { id: 'cinco', nombre: '5 y 3', pieza: 'cortes/cinco', cajas: ['caja/cinco', 'caja/tres'] },
];
const enFila = (cual: number): number => (cual - 1) * (MESA.fondo + RENDIJA);
/** Desde el centro de la mesa: por dónde van las cajas y por dónde la letra. */
const LAS_CAJAS = -1.6;
const LA_LETRA = 2.1;
const CUERPO = 2.1;

const TRIANGULO: Hoja = {
  contorno: [
    [-0.6, 0.6],
    [0, -0.7],
    [0.6, 0.6],
  ],
};

/** Si hay que encender esa caja, porque los rayos de los que se habla prueban lo que tiene dentro. */
function seEnciende(fila: Fila, lugar: number, mira: Estado['mira']): boolean {
  if (mira === 'caja/cinco') return fila.cajas[lugar] === mira;
  // De los dos hijos de cuatro, el que cuesta es el de la derecha.
  return mira === fila.id && (mira !== 'cuatro' || lugar === 1);
}

/** Una caja sin tapa: el suelo y sus cuatro paredes bajas, con sus triángulos dentro. Lo que sobra de suelo es aire. */
function cajaDe(fila: Fila, z: number, trozo: Trozo, lugar: number, mira: Estado['mira']): readonly Solido[] {
  const { id } = fila;
  const pieza = fila.cajas[lugar] ?? fila.pieza;
  const [desde, hasta] = metrosDe(trozo);
  const [x0, x1] = [enMetro(desde) + 0.08, enMetro(hasta) - 0.08];
  const [ancho, medio] = [x1 - x0, (x0 + x1) / 2];
  const luz = seEnciende(fila, lugar, mira) ? 1 : 0;
  const mas: Mas = { aparte: [0, 2, 0], turno: 0.2 };
  const pared = (cual: string, en: readonly [number, number], mide: readonly [number, number]): Solido =>
    caja(
      `${id}-${String(lugar)}-${cual}`,
      pieza,
      [en[0], SUELO, en[1]],
      [mide[0], BORDE, mide[1]],
      'aluminio',
      mas,
    );
  return [
    pared('detras', [medio, z - FONDO / 2 + PARED / 2], [ancho, PARED]),
    pared('delante', [medio, z + FONDO / 2 - PARED / 2], [ancho, PARED]),
    pared('izquierda', [x0 + PARED / 2, z], [PARED, FONDO]),
    pared('derecha', [x1 - PARED / 2, z], [PARED, FONDO]),
    caja(`${id}-${String(lugar)}-suelo`, pieza, [medio, SUELO, z], [ancho, 0.1, FONDO], 'plastico', {
      ...mas,
      tono: 0.3,
    }),
    ...TRIANGULOS.slice(trozo[0], trozo[1]).map((metro, i): Solido => ({
      ...mas,
      id: `${id}-triangulo-${String(trozo[0] + i)}`,
      pieza,
      forma: 'hoja',
      en: [enMetro(metro + 0.5), SUELO + 0.12, z],
      hoja: TRIANGULO,
      grosor: 0.4,
      material: 'papel',
      luz,
    })),
  ];
}

/** Lo que cuesta, en una torre que se compara de un vistazo con las otras dos. */
const TORRE = { x: 18.6, z: -0.6, ancho: 5, fondo: 2.7, alto: 0.5 };

function filaDe(fila: Fila, cual: number, { mira }: Estado): readonly Solido[] {
  const { id, nombre, pieza } = fila;
  const z = enFila(cual);
  const { izquierda, derecha, fondo } = MESA;
  const centro = (izquierda + derecha) / 2;
  const trozos = REPARTOS[id];
  const coste = costeDe(id);
  // Bajo cada caja, qué parte de los rayos la toca. La grande dice de qué son los tantos por ciento.
  const dice = trozos.map((trozo): Impreso => {
    const rayos = rayosDe(trozo);
    const texto = rayos === 100 ? '100 % de los rayos' : `${String(rayos)} %`;
    const [desde, hasta] = metrosDe(trozo);
    const x = (enMetro(desde) + enMetro(hasta)) / 2;
    return letra(texto, CUERPO, [x - centro, LA_LETRA], { letra: 'interfaz' });
  });
  return [
    caja(`mesa-${id}`, pieza, [centro, 0, z], [derecha - izquierda, SUELO, fondo], 'carton', {
      impresos: [...dice, letra(nombre, CUERPO, [TORRE.x - 0.4 - centro, LA_LETRA], { letra: 'interfaz' })],
    }),
    ...trozos.flatMap((trozo, lugar) => cajaDe(fila, z + LAS_CAJAS, trozo, lugar, mira)),
    caja(
      `torre-${id}`,
      pieza,
      [TORRE.x, SUELO, z + TORRE.z],
      [TORRE.ancho, coste * TORRE.alto, TORRE.fondo],
      'cobre',
      {
        aparte: [2.5, 0, 0],
        turno: 0.4,
        luz: mira === id ? 1 : 0,
        impresos: [letra(escrito(coste), 2.2, [0, 0], { letra: 'interfaz' })],
      },
    ),
  ];
}

/* — Los cortes y el rayo —————————————————————————————————————————————————————— */

/** Entre cada triángulo y el siguiente, una cuchilla. La del hueco cae en medio del aire. */
const cortes = (): readonly Solido[] =>
  TRIANGULOS.slice(1).map((metro, i) => {
    const anterior = (TRIANGULOS[i] ?? 0) + 1;
    return caja(
      `corte-${String(i + 1)}`,
      'cortes',
      [enMetro((anterior + metro) / 2), SUELO + 0.1, enFila(0) + LAS_CAJAS],
      [0.14, 1.3, FONDO + 0.7],
      'cobre',
      { aparte: [0, 4, 0], turno: 0 },
    );
  });

/** El rayo que ya se sabe que toca la caja grande. */
function rayo({ mira }: Estado): readonly Solido[] {
  const z = enFila(0) + LAS_CAJAS;
  return flecha(
    'rayo',
    'caja',
    [enMetro(17.5), 6.5, z - 3.4],
    [enMetro(8.6), SUELO + 0.3, z + 0.8],
    { arco: 0, radio: 0.16, material: 'cobre' },
    { luz: mira === 'caja' ? 1 : 0, aparte: [0, 3, 0], turno: 0.6 },
  );
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...FILAS.flatMap((fila, cual) => filaDe(fila, cual, estado)),
  ...cortes(),
  ...rayo(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1, pose: POSE, solidos: solidos(estado) });
