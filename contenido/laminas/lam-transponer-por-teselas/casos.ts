/**
 * Qué línea se toca en cada momento, a qué conjunto va y qué hay en la caché, según cómo se recorran las dos matrices. Las
 * cuentas salen de recorrerlas con una caché pequeña que echa la línea que lleva más tiempo sin usarse, y
 * `pruebas/transponer-por-teselas.prueba.ts` las vuelve a sacar con el motor de caché del laboratorio.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Las filas de cada matriz, y también las columnas. */
export const FILAS = 16;
/** Los números que hay en una línea. */
export const NUMEROS = 4;
/** Las líneas que hay en una fila. */
export const LINEAS = FILAS / NUMEROS;

export type Matriz = 'leida' | 'escrita';
export const MATRICES: readonly Matriz[] = ['leida', 'escrita'];

export interface Linea {
  readonly de: Matriz;
  readonly fila: number;
  /** Cuál de las de su fila. */
  readonly cual: number;
}
export interface Numero {
  readonly de: Matriz;
  readonly fila: number;
  readonly columna: number;
}

/** Cómo se recorren las matrices, qué ancho tienen y en qué caché. */
export interface Manera {
  /** El lado de la tesela. Con 16 es la matriz entera, que es ir fila a fila. */
  readonly lado: number;
  readonly porColumnas: boolean;
  /** Las líneas de más que lleva cada fila. */
  readonly relleno: Readonly<Record<Matriz, number>>;
  readonly conjuntos: number;
  readonly vias: number;
}

export const hasta = (cuantos: number, de = 1): readonly number[] =>
  Array.from({ length: Math.ceil(cuantos / de) }, (_, i) => i * de);

/** Qué línea de la memoria es. Las dos matrices van seguidas. */
function lugarDe({ de, fila, cual }: Linea, { relleno }: Manera): number {
  const primera = de === 'escrita' ? FILAS * (LINEAS + relleno.leida) : 0;
  return primera + fila * (LINEAS + relleno[de]) + cual;
}
export const conjuntoDe = (linea: Linea, manera: Manera): number => lugarDe(linea, manera) % manera.conjuntos;
export const nombreDe = ({ de, fila, cual }: Linea): string => `${de}-${String(fila)}-${String(cual)}`;

/** Las líneas que se van tocando, en orden: una para leer cada número y otra para escribirlo. */
function toques({ lado, porColumnas }: Manera): readonly Linea[] {
  return hasta(FILAS, lado).flatMap((a) =>
    hasta(FILAS, lado).flatMap((b) =>
      hasta(lado).flatMap((i) =>
        hasta(lado).flatMap((j): readonly Linea[] => {
          const [fila, columna] = porColumnas ? [b + j, a + i] : [a + i, b + j];
          return [
            { de: 'leida', fila, cual: Math.floor(columna / NUMEROS) },
            { de: 'escrita', fila: columna, cual: Math.floor(fila / NUMEROS) },
          ];
        }),
      ),
    ),
  );
}

type PorMatriz = Readonly<Record<Matriz, number>>;
export interface Recorrida {
  /** Lo que hay en cada hueco: `huecos[conjunto][vía]`. */
  readonly huecos: readonly (readonly (Linea | null)[])[];
  /** Las veces que se ha traído una línea de cada matriz. */
  readonly traidas: PorMatriz;
  /** Las veces que se ha echado una. */
  readonly echadas: PorMatriz;
}

/** Recorre las matrices hasta el toque `cuantos`. Si el conjunto está lleno, sale la que lleva más tiempo sin usarse. */
export function recorrer(manera: Manera, cuantos = Infinity): Recorrida {
  const huecos = hasta(manera.conjuntos).map((): (Linea | null)[] => hasta(manera.vias).map(() => null));
  const usadas = new Map<string, number>();
  const cuando = (una: Linea | null | undefined): number =>
    una === null || una === undefined ? -1 : (usadas.get(nombreDe(una)) ?? 0);
  const traidas = { leida: 0, escrita: 0 };
  const echadas = { leida: 0, escrita: 0 };
  for (const [ahora, linea] of toques(manera).entries()) {
    if (ahora >= cuantos) break;
    const nombre = nombreDe(linea);
    const suyo = huecos[conjuntoDe(linea, manera)] ?? [];
    if (!suyo.some((una) => una !== null && nombreDe(una) === nombre)) {
      traidas[linea.de] += 1;
      // Un hueco vacío cuenta como el más viejo de todos.
      const via = suyo.reduce((mejor, una, cual) => (cuando(una) < cuando(suyo[mejor]) ? cual : mejor), 0);
      const sale = suyo[via] ?? null;
      if (sale !== null) echadas[sale.de] += 1;
      suyo[via] = linea;
    }
    usadas.set(nombre, ahora);
  }
  return { huecos, traidas, echadas };
}

/* ---- Lo que cambia de un paso a otro ---- */

/** Un cuadrado de números de la matriz que se lee. En la otra se cambian las filas por las columnas. */
export interface Tesela {
  readonly fila: number;
  readonly columna: number;
  readonly lado: number;
}
/** Lo que pone el cartel. Casi siempre, arriba lo que se suma y abajo lo que sale. */
export interface Cuenta {
  readonly partes: string;
  readonly total: string;
}
export interface Estado {
  readonly manera: Manera;
  /** Cuántas veces se ha tocado una línea, para leer de ella o para escribir. */
  readonly van: number;
  readonly tesela: Tesela;
  readonly cuenta: Cuenta;
  /** Lo que se enciende, por el nombre de la línea o el `id` del sólido. */
  readonly luces: readonly string[];
  /** Los números que se encienden de uno en uno. */
  readonly numeros: readonly Numero[];
}

const SIN_RELLENO: PorMatriz = { leida: 0, escrita: 0 };
const deMas = (cuantas: number): PorMatriz => ({ leida: cuantas, escrita: cuantas });
export const FILA_A_FILA: Manera = {
  ...{ lado: FILAS, porColumnas: false, relleno: SIN_RELLENO },
  ...{ conjuntos: 4, vias: 4 },
};
const CON_TESELAS: Manera = { ...FILA_A_FILA, lado: 4 };
const CON_RELLENO: Manera = { ...FILA_A_FILA, relleno: deMas(1) };
const LAS_DOS: Manera = { ...CON_TESELAS, relleno: deMas(1) };
const TODOS = 2 * FILAS * FILAS;
/** Lo que se toca con una fila entera, que es lo mismo que con una tesela de cuatro. */
const UNA_FILA = 2 * FILAS;

const ENTERA: Tesela = { fila: 0, columna: 0, lado: FILAS };
/** La que se rodea en el papel: las filas 0 a 3 y las columnas 4 a 7. */
const LA_DE_AL_LADO: Tesela = { fila: 0, columna: 4, lado: 4 };

/** Lo de cada matriz, y la suma. */
const suman = ({ leida, escrita }: PorMatriz, de: string): Cuenta => ({
  partes: `${String(leida)} + ${String(escrita)}`,
  total: `${String(leida + escrita)} ${de}`,
});

type Mas = Partial<Pick<Estado, 'tesela' | 'cuenta' | 'luces' | 'numeros'>>;
function hastaAqui(manera: Manera, van: number, mas: Mas = {}): Estado {
  const { traidas } = recorrer(manera, van);
  return {
    ...{ manera, van, luces: [], numeros: [] },
    tesela: manera.lado === FILAS ? ENTERA : { fila: 0, columna: 0, lado: manera.lado },
    cuenta: suman(traidas, van === TODOS ? 'líneas traídas' : 'de momento'),
    ...mas,
  };
}
const alAcabar = (manera: Manera, mas: Mas = {}): Estado =>
  hastaAqui(manera, TODOS, { luces: ['cuenta'], ...mas });

export const REPOSO: Estado = {
  ...hastaAqui(FILA_A_FILA, UNA_FILA),
  ...{ tesela: LA_DE_AL_LADO, cuenta: suman(recorrer(FILA_A_FILA).traidas, 'líneas traídas') },
};

/* ---- Lo que se enciende ---- */

const lineas = (de: Matriz, filas: readonly number[], cuales: readonly number[]): readonly string[] =>
  filas.flatMap((fila) => cuales.map((cual) => nombreDe({ de, fila, cual })));
const LAS_CUATRO = hasta(LINEAS);
const TODAS_LAS_FILAS = hasta(FILAS);
const desde = (primera: number, cuantas: number): readonly number[] =>
  hasta(cuantas).map((una) => primera + una);
/** Las líneas de la primera columna de la que se escribe. */
const laColumna = lineas('escrita', TODAS_LAS_FILAS, [0]);
/** Las líneas de las dos matrices que toca una tesela. */
function deLaTesela({ fila, columna, lado }: Tesela): readonly string[] {
  const suyas = (primera: number): readonly number[] => [
    ...new Set(desde(primera, lado).map((una) => Math.floor(una / NUMEROS))),
  ];
  return [
    ...lineas('leida', desde(fila, lado), suyas(columna)),
    ...lineas('escrita', desde(columna, lado), suyas(fila)),
  ];
}
const lee = (fila: number, columna: number): Numero => ({ de: 'leida', fila, columna });
const escribe = (fila: number, columna: number): Numero => ({ de: 'escrita', fila, columna });

/* ---- Los pasos ---- */

/** Lo que se ha traído para la tesela número `cual`, contando desde 0. */
function soloEsa(manera: Manera, cual: number): Cuenta {
  const toca = 2 * manera.lado * manera.lado;
  const [antes, luego] = [recorrer(manera, cual * toca), recorrer(manera, (cual + 1) * toca)];
  const suyas = (de: Matriz): number => luego.traidas[de] - antes.traidas[de];
  return suman({ leida: suyas('leida'), escrita: suyas('escrita') }, 'en esta tesela');
}
const LA_PRIMERA: Tesela = { fila: 0, columna: 0, lado: 4 };
const enLaPrimera = hastaAqui(CON_TESELAS, UNA_FILA, {
  ...{ tesela: LA_PRIMERA, luces: deLaTesela(LA_PRIMERA), cuenta: soloEsa(CON_TESELAS, 0) },
});
const enLaDeAlLado = hastaAqui(CON_TESELAS, 2 * UNA_FILA, {
  ...{ tesela: LA_DE_AL_LADO, luces: deLaTesela(LA_DE_AL_LADO), cuenta: soloEsa(CON_TESELAS, 1) },
});

/** Los viajes de ida, y los de las líneas en las que se ha escrito y han tenido que volver. */
function deVuelta(manera: Manera, van = TODOS): Cuenta {
  const { traidas, echadas } = recorrer(manera, van);
  // Al acabar vuelven también las que siguen dentro.
  const vuelven = van === TODOS ? traidas.escrita : echadas.escrita;
  return {
    partes: `${String(traidas.leida + traidas.escrita)} traídas`,
    total: `${String(vuelven)} ${vuelven === 1 ? 'devuelta' : 'devueltas'}`,
  };
}

const CON_OCHO_VIAS: Manera = { ...FILA_A_FILA, vias: 8 };
const SIN_CONJUNTOS: Manera = { ...FILA_A_FILA, conjuntos: 1, vias: 16 };
const POR_COLUMNAS: Manera = { ...FILA_A_FILA, porColumnas: true };
const DE_DOS: Manera = { ...FILA_A_FILA, lado: 2 };
const DE_OCHO: Manera = { ...FILA_A_FILA, lado: 8 };
/** Con teselas de dos, las filas 0 y 1 enteras, y la primera tesela de las filas 2 y 3. */
const DOS_FILAS = 2 * UNA_FILA;
const LA_DE_ABAJO: Tesela = { fila: 2, columna: 0, lado: 2 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'fila-a-fila': [
    hastaAqui(FILA_A_FILA, 1, { luces: ['leida-0-0'] }),
    hastaAqui(FILA_A_FILA, 8, { luces: ['leida-0-0', ...lineas('escrita', desde(0, 4), [0])] }),
    hastaAqui(FILA_A_FILA, UNA_FILA, { luces: ['conjunto-0', ...laColumna] }),
    hastaAqui(FILA_A_FILA, 2 * UNA_FILA, { luces: laColumna }),
    alAcabar(FILA_A_FILA),
  ],
  'dos-remedios': [
    enLaDeAlLado,
    alAcabar(CON_TESELAS),
    alAcabar(CON_RELLENO, { luces: ['cuenta', 'relleno-leida', 'relleno-escrita'] }),
    alAcabar(LAS_DOS),
  ],
  'adonde-va': [
    hastaAqui(FILA_A_FILA, 2 * (2 * FILAS + 5) + 1, { numeros: [lee(2, 5)] }),
    hastaAqui(FILA_A_FILA, 2 * (2 * FILAS + 5) + 2, { numeros: [lee(2, 5), escribe(5, 2)] }),
    hastaAqui(FILA_A_FILA, 3 * UNA_FILA, {
      numeros: TODAS_LAS_FILAS.flatMap((una) => [lee(2, una), escribe(una, 2)]),
    }),
  ],
  'por-columnas': [
    hastaAqui(POR_COLUMNAS, UNA_FILA, { luces: lineas('leida', TODAS_LAS_FILAS, [0]) }),
    hastaAqui(POR_COLUMNAS, 2 * UNA_FILA, { luces: lineas('escrita', [0, 1], LAS_CUATRO) }),
    alAcabar(POR_COLUMNAS),
  ],
  'un-viaje': [
    hastaAqui(FILA_A_FILA, 1, { numeros: [lee(0, 0)] }),
    hastaAqui(FILA_A_FILA, 3, { numeros: [lee(0, 1)] }),
    hastaAqui(FILA_A_FILA, 7, { numeros: [lee(0, 2), lee(0, 3)] }),
    hastaAqui(FILA_A_FILA, 9, { numeros: [lee(0, 4)] }),
  ],
  'la-cuarta-echa': [
    hastaAqui(FILA_A_FILA, 6, { luces: ['leida-0-0', ...lineas('escrita', desde(0, 3), [0])] }),
    hastaAqui(FILA_A_FILA, 8, { luces: ['escrita-0-0', 'escrita-3-0'] }),
    hastaAqui(FILA_A_FILA, UNA_FILA, { luces: lineas('escrita', desde(12, 4), [0]) }),
    hastaAqui(FILA_A_FILA, UNA_FILA + 2, { luces: ['escrita-0-0'] }),
  ],
  'hay-que-devolverla': [
    hastaAqui(FILA_A_FILA, 2, { luces: ['escrita-0-0'], cuenta: deVuelta(FILA_A_FILA, 2) }),
    hastaAqui(FILA_A_FILA, 8, { luces: ['escrita-0-0'], cuenta: deVuelta(FILA_A_FILA, 8) }),
    alAcabar(FILA_A_FILA, { cuenta: deVuelta(FILA_A_FILA) }),
    alAcabar(LAS_DOS, { cuenta: deVuelta(LAS_DOS) }),
  ],
  'una-vez-cada-una': [
    hastaAqui(FILA_A_FILA, 0, {
      luces: lineas('leida', TODAS_LAS_FILAS, LAS_CUATRO),
      cuenta: { partes: '16 · 4', total: '64 para leer' },
    }),
    hastaAqui(FILA_A_FILA, 0, {
      luces: MATRICES.flatMap((de) => lineas(de, TODAS_LAS_FILAS, LAS_CUATRO)),
      cuenta: { partes: '64 + 64', total: '128 como poco' },
    }),
    alAcabar(FILA_A_FILA, { cuenta: { partes: '320 − 128', total: '192 repetidas' } }),
  ],
  'con-el-doble': [
    hastaAqui(CON_OCHO_VIAS, UNA_FILA, { luces: ['conjunto-0', ...laColumna] }),
    alAcabar(CON_OCHO_VIAS),
    alAcabar(
      { ...CON_OCHO_VIAS, relleno: deMas(1) },
      { luces: ['cuenta', 'relleno-leida', 'relleno-escrita'] },
    ),
  ],
  'sin-conjuntos': [
    hastaAqui(SIN_CONJUNTOS, UNA_FILA, { luces: laColumna }),
    hastaAqui(SIN_CONJUNTOS, UNA_FILA + 2, { luces: ['escrita-0-0'] }),
    alAcabar(SIN_CONJUNTOS),
    alAcabar({ ...SIN_CONJUNTOS, vias: 21 }),
  ],
  'la-diagonal': [
    enLaPrimera,
    enLaDeAlLado,
    alAcabar(CON_TESELAS, { cuenta: { partes: '4 · 20 + 12 · 8', total: '176 líneas traídas' } }),
  ],
  'tesela-de-dos': [
    hastaAqui(DE_DOS, 8, { luces: deLaTesela({ ...LA_PRIMERA, lado: 2 }) }),
    hastaAqui(DE_DOS, DOS_FILAS, { luces: laColumna }),
    hastaAqui(DE_DOS, DOS_FILAS + 8, { tesela: LA_DE_ABAJO, luces: deLaTesela(LA_DE_ABAJO) }),
    alAcabar(DE_DOS),
  ],
  'tesela-de-ocho': [
    hastaAqui(DE_OCHO, 16, { luces: lineas('escrita', desde(0, 8), [0]) }),
    alAcabar(DE_OCHO),
    alAcabar({ ...DE_OCHO, relleno: deMas(1) }, { luces: ['cuenta', 'relleno-leida', 'relleno-escrita'] }),
  ],
  'una-linea-mas': [
    hastaAqui(CON_RELLENO, 8, { luces: lineas('escrita', desde(0, 4), [0]) }),
    hastaAqui(CON_RELLENO, UNA_FILA, { luces: laColumna }),
    alAcabar(CON_RELLENO),
    alAcabar(LAS_DOS),
  ],
  'otros-rellenos': [
    hastaAqui({ ...FILA_A_FILA, relleno: deMas(2) }, UNA_FILA, { luces: laColumna }),
    alAcabar({ ...FILA_A_FILA, relleno: deMas(2) }),
    alAcabar({ ...FILA_A_FILA, relleno: deMas(3) }),
    alAcabar({ ...FILA_A_FILA, relleno: deMas(4) }),
  ],
  'rellenar-una': [
    alAcabar({ ...CON_TESELAS, relleno: { leida: 1, escrita: 0 } }, { luces: ['cuenta', 'relleno-leida'] }),
    alAcabar({ ...CON_TESELAS, relleno: { leida: 0, escrita: 1 } }, { luces: ['cuenta', 'relleno-escrita'] }),
  ],
  'con-la-cuenta-vieja': [
    hastaAqui(CON_RELLENO, 0, {
      numeros: [lee(2, 5), escribe(5, 2)],
      cuenta: { partes: '5 · 20 + 2', total: 'el sitio 102' },
    }),
    hastaAqui(CON_RELLENO, 0, {
      numeros: [lee(2, 5), escribe(4, 2)],
      cuenta: { partes: '5 · 16 + 2', total: 'el sitio 82' },
    }),
  ],
};
/** Todos los estados por los que pasa, para saber qué líneas entran alguna vez en la caché. */
export const TODOS_LOS_ESTADOS: readonly Estado[] = [REPOSO, ...Object.values(PASOS).flat()];
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
