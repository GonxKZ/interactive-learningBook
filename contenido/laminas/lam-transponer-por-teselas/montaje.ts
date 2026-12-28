/**
 * Las dos matrices en su atril, con la caché en medio. Cada línea es una tira de cuatro números, y su material dice a qué
 * conjunto va. En la caché hay una calle por conjunto, del mismo material, con sus cuatro huecos. Así se ve de lejos que
 * la columna que se escribe es toda del mismo, y que con una línea más por fila deja de serlo.
 *
 * Las líneas que hay en la caché y las que se traen en total no están puestas a mano: salen de recorrer las matrices con
 * una caché de verdad, de cuatro conjuntos y cuatro vías.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Atril, Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- La cuenta ---- */

const FILAS = 16;
const NUMEROS = 4;
const LINEAS = FILAS / NUMEROS;
const CONJUNTOS = 4;
const VIAS = 4;
const TESELA = 4;

type Matriz = 'leida' | 'escrita';
interface Linea {
  readonly de: Matriz;
  readonly fila: number;
  /** Cuál de las de su fila. */
  readonly cual: number;
}
interface Manera {
  readonly teselas: boolean;
  readonly relleno: boolean;
}

/** El conjunto de una línea. Las dos matrices van seguidas en la memoria. */
export function conjuntoDe({ de, fila, cual }: Linea, { relleno }: Manera): number {
  const porFila = LINEAS + (relleno ? 1 : 0);
  return ((de === 'escrita' ? FILAS * porFila : 0) + fila * porFila + cual) % CONJUNTOS;
}

const hasta = (cuantos: number, de = 1): readonly number[] =>
  Array.from({ length: Math.ceil(cuantos / de) }, (_, i) => i * de);

/** Las líneas que se van tocando, en orden: una para leer cada número y otra para escribirlo. */
function toques({ teselas }: Manera): readonly Linea[] {
  const lado = teselas ? TESELA : FILAS;
  return hasta(FILAS, lado).flatMap((desdeFila) =>
    hasta(FILAS, lado).flatMap((desdeColumna) =>
      hasta(lado).flatMap((i) =>
        hasta(lado).flatMap((j): readonly Linea[] => {
          const [fila, columna] = [desdeFila + i, desdeColumna + j];
          return [
            { de: 'leida', fila, cual: Math.floor(columna / NUMEROS) },
            { de: 'escrita', fila: columna, cual: Math.floor(fila / NUMEROS) },
          ];
        }),
      ),
    ),
  );
}

const nombreDe = ({ de, fila, cual }: Linea): string => `${de}-${String(fila)}-${String(cual)}`;

interface Recorrida {
  /** Lo que hay en cada hueco: `huecos[conjunto][vía]`. */
  readonly huecos: readonly (readonly (string | null)[])[];
  readonly traidas: number;
}

/** Recorre las matrices hasta el toque `cuantos`. Al llenarse un conjunto, sale la que lleva más tiempo sin usarse. */
export function recorrer(manera: Manera, cuantos = Infinity): Recorrida {
  const huecos = hasta(CONJUNTOS).map((): (string | null)[] => hasta(VIAS).map(() => null));
  const usadas = new Map<string, number>();
  let traidas = 0;
  for (const [cuando, linea] of toques(manera).entries()) {
    if (cuando >= cuantos) break;
    const nombre = nombreDe(linea);
    const suyo = huecos[conjuntoDe(linea, manera)] ?? [];
    if (!suyo.includes(nombre)) {
      traidas += 1;
      const libre = suyo.indexOf(null);
      const vieja = suyo.reduce(
        (mejor, una, via) =>
          (usadas.get(una ?? '') ?? 0) < (usadas.get(suyo[mejor] ?? '') ?? 0) ? via : mejor,
        0,
      );
      suyo[libre === -1 ? vieja : libre] = nombre;
    }
    usadas.set(nombre, cuando);
  }
  return { huecos, traidas };
}

/* ---- Los pasos ---- */

export interface Estado {
  readonly manera: Manera;
  /** Cuántos toques van dados. */
  readonly van: number;
  /** Lo que se enciende, por el nombre de la línea o el `id` del sólido. */
  readonly luces: readonly string[];
}

const FILA_A_FILA: Manera = { teselas: false, relleno: false };
const CON_TESELAS: Manera = { teselas: true, relleno: false };
const CON_RELLENO: Manera = { teselas: false, relleno: true };
const LAS_DOS: Manera = { teselas: true, relleno: true };
/** Lo que se toca con una fila entera, y con las dos primeras teselas. */
const UNA_FILA = 2 * FILAS;
const DOS_TESELAS = 2 * 2 * TESELA * TESELA;

const laColumna = hasta(FILAS).map((fila) => nombreDe({ de: 'escrita', fila, cual: 0 }));
/** La tesela que se rodea: la de las filas 0 a 3 y las columnas 4 a 7. Al escribirla se cambian unas por otras. */
const laTesela = hasta(TESELA).flatMap((i) => [
  nombreDe({ de: 'leida', fila: i, cual: 1 }),
  nombreDe({ de: 'escrita', fila: TESELA + i, cual: 0 }),
]);

export const REPOSO: Estado = { manera: FILA_A_FILA, van: UNA_FILA, luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'fila-a-fila': [
    { ...REPOSO, van: 1, luces: ['leida-0-0'] },
    { ...REPOSO, luces: laColumna },
    {
      ...REPOSO,
      luces: ['conjunto-0', ...(recorrer(FILA_A_FILA, UNA_FILA).huecos[0] ?? []).flatMap((una) => una ?? [])],
    },
    { ...REPOSO, van: 2 * UNA_FILA, luces: [...laColumna, 'cuenta'] },
  ],
  'dos-remedios': [
    { manera: CON_TESELAS, van: DOS_TESELAS, luces: [...laTesela, 'cuenta'] },
    { manera: CON_RELLENO, van: UNA_FILA, luces: ['relleno', ...laColumna, 'cuenta'] },
    { manera: LAS_DOS, van: DOS_TESELAS, luces: [...laTesela, 'cuenta'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const NUMERO = { ancho: 0.66, alto: 0.4, fondo: 0.6, paso: 0.72 } as const;
const TIRA = { ancho: NUMEROS * NUMERO.paso, paso: NUMEROS * NUMERO.paso + 0.22 } as const;
const ENTRE_FILAS = 0.76;
const TABLERO = 0.35;
/** Lo que se deja delante de cada cosa para su nombre. */
const NOMBRE = 2.2;
const ANCHO = LINEAS * TIRA.paso;
/** El relleno está apartado de su matriz mientras no se use. */
const APARTADO = 0.65;
const FONDO = NOMBRE + FILAS * ENTRE_FILAS + 0.45;
const DE_LA_MATRIZ = ANCHO + APARTADO + TIRA.paso + 0.7;
const HUECO = { fondo: 1.02, paso: 1.2 } as const;
const DE_LA_CACHE = ANCHO + 0.9;

const suelo: Atril = atril([0, 0, 6.2]);
const { giro, punto } = suelo;
const X: Readonly<Record<Matriz | 'cache', number>> = {
  leida: -(DE_LA_CACHE + DE_LA_MATRIZ) / 2 - 1.3,
  cache: 0,
  escrita: (DE_LA_CACHE + DE_LA_MATRIZ) / 2 + 1.3,
};

const MATERIALES: readonly Material[] = ['cobre', 'papel', 'aluminio', 'resina'];
const materialDe = (conjunto: number): Material => MATERIALES[conjunto] ?? 'papel';
const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/** El centro de una tira en su matriz. La fila 0 es la de más arriba. */
const enSuMatriz = ({ de, fila, cual }: Linea, encima = 0): V3 =>
  punto(
    X[de] - DE_LA_MATRIZ / 2 + 0.35 + TIRA.paso * (cual + 0.5),
    NOMBRE + (FILAS - 1 - fila + 0.5) * ENTRE_FILAS,
    TABLERO + encima,
  );
/** El centro de un hueco. La vía 0 es la de más arriba. */
const enSuHueco = (conjunto: number, via: number, encima = 0): V3 =>
  punto(
    X.cache - ANCHO / 2 + TIRA.paso * (conjunto + 0.5),
    NOMBRE + (VIAS - 1 - via + 0.5) * HUECO.paso,
    TABLERO + encima,
  );

/** Cuatro números en fila. `en` es el centro de la tira. */
function tira(id: string, pieza: string, [x, y, z]: V3, material: Material, mas: Mas, encoge = 1): Solido {
  const mide: V3 = [NUMERO.ancho * encoge, NUMERO.alto * encoge, NUMERO.fondo * encoge];
  return {
    ...{ id, pieza, forma: 'caja', material, mide, giro },
    en: [x - ((NUMEROS - 1) / 2) * NUMERO.paso, y, z],
    copias: { cuantas: [NUMEROS, 1, 1], paso: [NUMERO.paso, 0, 0] },
    ...mas,
  };
}

/* ---- Las matrices ---- */

const NOMBRES: Readonly<Record<Matriz, string>> = { leida: 'se lee', escrita: 'se escribe' };

function piezaDe({ de, fila, cual }: Linea): string {
  if (de === 'leida') return fila === 0 && cual === 0 ? 'leida/linea' : 'leida';
  return cual === 0 ? 'escrita/columna' : 'escrita';
}

function laMatriz(estado: Estado, de: Matriz): readonly Solido[] {
  const { manera } = estado;
  const rotulo = (FONDO - NOMBRE) / 2 + 0.05;
  return [
    caja(`tablero-${de}`, de, punto(X[de], FONDO / 2), [DE_LA_MATRIZ, TABLERO, FONDO], 'carton', {
      giro,
      impresos: [letra(NOMBRES[de], 1.75, [0, rotulo], { letra: 'interfaz' })],
    }),
    ...hasta(FILAS).flatMap((fila) => [
      ...hasta(LINEAS).map((cual) => {
        const linea: Linea = { de, fila, cual };
        const nombre = nombreDe(linea);
        return tira(
          `tira-${nombre}`,
          piezaDe(linea),
          enSuMatriz(linea),
          materialDe(conjuntoDe(linea, manera)),
          { luz: luzDe(estado, nombre) },
        );
      }),
    ]),
    // La línea de más de cada fila. Espera al lado, y se arrima cuando se usa.
    ...hasta(FILAS).map((fila) => {
      const [x, y, z] = enSuMatriz({ de, fila, cual: LINEAS });
      return tira(
        `relleno-${de}-${String(fila)}`,
        'relleno',
        [x + (manera.relleno ? 0 : APARTADO), y, z],
        'carton',
        { tono: -0.45, luz: luzDe(estado, 'relleno'), ejemplar: `${de}-${String(fila)}` },
      );
    }),
  ];
}

/** Cuatro listones alrededor de las cuatro tiras de una tesela. */
function elMarco(de: Matriz, desde: Linea): readonly Solido[] {
  const [arriba, abajo] = [enSuMatriz(desde), enSuMatriz({ ...desde, fila: desde.fila + TESELA - 1 })];
  const [x, y, z] = [arriba[0], (arriba[1] + abajo[1]) / 2, (arriba[2] + abajo[2]) / 2];
  const [ancho, fondo] = [TIRA.paso + 0.06, TESELA * ENTRE_FILAS + 0.06];
  /** Un punto a tanto del centro, en la cuesta. */
  const aUnLado = (dx: number, sube: number): V3 => {
    const [, y0, z0] = punto(0, 0);
    const [px, py, pz] = punto(dx, sube, 0.05);
    return [x + px, y + py - y0, z + pz - z0];
  };
  const mas: Mas = { giro, aparte: [0, 1.6, 0.9] };
  const alto = NUMERO.alto + 0.35;
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `marco-${de}-${lado < 0 ? 'izquierda' : 'derecha'}`,
        'tesela',
        aUnLado((lado * ancho) / 2, 0),
        [0.14, alto, fondo + 0.14],
        'oro',
        mas,
      ),
    ),
    ...[-1, 1].map((lado) =>
      caja(
        `marco-${de}-${lado < 0 ? 'delante' : 'detras'}`,
        'tesela',
        aUnLado(0, (lado * fondo) / 2),
        [ancho - 0.14, alto, 0.14],
        'oro',
        mas,
      ),
    ),
  ];
}

/* ---- La caché ---- */

/** Las líneas que pasan por la caché en algún paso. */
const QUE_VIAJAN = [REPOSO, ...Object.values(PASOS).flat()]
  .flatMap(({ manera, van }) => recorrer(manera, van).huecos.flat())
  .filter((una, i, todas): una is string => una !== null && todas.indexOf(una) === i);

function laCache(estado: Estado): readonly Solido[] {
  const { manera, van } = estado;
  const { huecos } = recorrer(manera, van);
  const { traidas } = recorrer(manera);
  const rotulo = (FONDO - NOMBRE) / 2 + 0.05;
  const cuentaEn = NOMBRE + VIAS * HUECO.paso + 3.6;
  return [
    caja('tablero-cache', 'cache', punto(X.cache, FONDO / 2), [DE_LA_CACHE, TABLERO, FONDO], 'plastico', {
      giro,
      impresos: hasta(CONJUNTOS).map((conjunto) =>
        letra(String(conjunto), 1.7, [TIRA.paso * (conjunto + 0.5) - ANCHO / 2, rotulo], { tinta: 'claro' }),
      ),
    }),
    // La calle de cada conjunto, de su material, y los cuatro huecos.
    ...hasta(CONJUNTOS).flatMap((conjunto) => {
      const pieza = conjunto === 0 ? 'cache/conjunto' : 'cache';
      const suya = `conjunto-${String(conjunto)}`;
      return hasta(VIAS).map((via) =>
        caja(
          `hueco-${String(conjunto)}-${String(via)}`,
          pieza,
          enSuHueco(conjunto, via),
          [TIRA.paso - 0.12, 0.16, HUECO.fondo],
          materialDe(conjunto),
          { giro, tono: -0.35, luz: luzDe(estado, suya) * 0.4 },
        ),
      );
    }),
    ...QUE_VIAJAN.map((nombre): Solido => {
      const conjunto = huecos.findIndex((suyo) => suyo.includes(nombre));
      const [de = 'leida', fila = '0', cual = '0'] = nombre.split('-');
      const linea: Linea = {
        de: de === 'escrita' ? 'escrita' : 'leida',
        fila: Number(fila),
        cual: Number(cual),
      };
      const dentro = conjunto !== -1;
      const via = huecos[conjunto]?.indexOf(nombre) ?? 0;
      return tira(
        `copia-${nombre}`,
        dentro ? (conjunto === 0 ? 'cache/conjunto' : 'cache') : piezaDe(linea),
        // La que no está en la caché espera dentro de la suya, sin verse.
        dentro ? enSuHueco(conjunto, via, 0.16) : enSuMatriz(linea, 0.03),
        materialDe(conjuntoDe(linea, manera)),
        { luz: dentro ? luzDe(estado, nombre) : 0 },
        dentro ? 1 : 0.8,
      );
    }),
    caja('cuenta', 'cache', punto(X.cache, cuentaEn, TABLERO), [DE_LA_CACHE - 1.2, 0.4, 4.4], 'papel', {
      giro,
      luz: luzDe(estado, 'cuenta'),
      impresos: [
        letra(String(traidas), 2.6, [0, -0.7]),
        letra('líneas traídas', 1.75, [0, 1.3], { letra: 'interfaz' }),
      ],
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laMatriz(estado, 'leida'),
  ...laCache(estado),
  ...laMatriz(estado, 'escrita'),
  ...elMarco('leida', { de: 'leida', fila: 0, cual: 1 }),
  ...elMarco('escrita', { de: 'escrita', fila: TESELA, cual: 0 }),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 42 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
