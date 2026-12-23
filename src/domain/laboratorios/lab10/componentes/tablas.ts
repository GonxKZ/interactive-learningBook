/**
 * Una tabla por combinación de componentes, como en Flecs.
 *
 * Las entidades que tienen justo lo mismo son filas de la misma tabla, con una columna por componente.
 * Poner o quitar algo cambia la combinación, y la fila entera se muda a otra tabla. El hueco que deja lo
 * tapa la última fila. Un registro dice en qué tabla y en qué fila está cada entidad.
 */
import { COMPONENTES, NADA, sumar } from './componentes.ts';
import type { Componente, Medidas, Movimiento, Toque } from './componentes.ts';

/** Lo que tiene una entidad: el valor de cada componente, y ninguno si no lo tiene. */
export type Combinacion = Readonly<Partial<Record<Componente, number | undefined>>>;

export interface Fila {
  readonly indice: number;
  readonly valores: Combinacion;
}

export interface Tabla {
  readonly componentes: readonly Componente[];
  readonly filas: readonly Fila[];
}

export interface Sitio {
  readonly tabla: number;
  readonly fila: number;
}

export interface Tablas {
  /** En el orden en que se crearon. Una tabla vacía se queda: puede volver a hacer falta. */
  readonly tablas: readonly Tabla[];
  /** Por índice de entidad. */
  readonly registro: readonly (Sitio | null)[];
  /** La consulta guardada: qué pide y la lista de tablas que lo tienen. */
  readonly consulta: { readonly de: readonly Componente[]; readonly encajan: readonly number[] };
}

/** Lo que mide un identificador de entidad en la primera columna, y lo que mide una línea del registro. */
export const BYTES_DE_ENTIDAD = 8;
export const BYTES_DE_REGISTRO = 16;

export const sinTablas = (consulta: readonly Componente[]): Tablas => ({
  tablas: [],
  registro: [],
  consulta: { de: consulta, encajan: [] },
});

export const sitioDe = ({ registro }: Tablas, indice: number): Sitio | null => registro[indice] ?? null;

export function componentesDe(tablas: Tablas, indice: number): readonly Componente[] {
  const sitio = sitioDe(tablas, indice);
  return sitio === null ? [] : (tablas.tablas[sitio.tabla]?.componentes ?? []);
}

const enRegistro = (indice: number): Toque => ({
  array: 'registro',
  lugar: indice,
  bytes: BYTES_DE_REGISTRO,
});
const enEntidades = (tabla: number, fila: number): Toque => ({
  array: `tabla-${tabla}/entidades`,
  lugar: fila,
  bytes: BYTES_DE_ENTIDAD,
});
const enColumna = (tabla: number, componente: Componente, fila: number, medidas: Medidas): Toque => ({
  array: `tabla-${tabla}/${componente}`,
  lugar: fila,
  bytes: medidas[componente],
});

const pesar = (componentes: readonly Componente[], medidas: Medidas): number =>
  componentes.reduce((suma, uno) => suma + medidas[uno], 0);

/** La tabla de una combinación. Si no existe, la crea, y la consulta guardada la mira una vez. */
function buscarTabla(
  antes: Tablas,
  componentes: readonly Componente[],
): { readonly tablas: Tablas; readonly cual: number; readonly nueva: boolean } {
  const cual = antes.tablas.findIndex(
    (tabla) =>
      tabla.componentes.length === componentes.length &&
      tabla.componentes.every((uno) => componentes.includes(uno)),
  );
  if (cual >= 0) return { tablas: antes, cual, nueva: false };
  const { tablas, consulta } = antes;
  const encaja = consulta.de.every((uno) => componentes.includes(uno));
  return {
    tablas: {
      ...antes,
      tablas: [...tablas, { componentes, filas: [] }],
      consulta: encaja ? { ...consulta, encajan: [...consulta.encajan, tablas.length] } : consulta,
    },
    cual: tablas.length,
    nueva: true,
  };
}

const conFilas = (antes: Tablas, cual: number, filas: readonly Fila[]): Tablas => ({
  ...antes,
  tablas: antes.tablas.map((tabla, lugar) => (lugar === cual ? { ...tabla, filas } : tabla)),
});

function apuntar(registro: Tablas['registro'], indice: number, sitio: Sitio | null): Tablas['registro'] {
  const nuevo = [...registro];
  while (nuevo.length <= indice) nuevo.push(null);
  nuevo[indice] = sitio;
  return nuevo;
}

/** Tapa el hueco de una fila con la última de su tabla. */
function borrarFila(
  antes: Tablas,
  { tabla: cual, fila }: Sitio,
  medidas: Medidas,
): { readonly tablas: Tablas; readonly movimiento: Movimiento; readonly tapa: number | null } {
  const tabla = antes.tablas[cual];
  const ultima = tabla?.filas.at(-1);
  if (tabla === undefined || ultima === undefined) return { tablas: antes, movimiento: NADA, tapa: null };
  const final = tabla.filas.length - 1;
  if (fila === final) {
    return {
      tablas: conFilas(antes, cual, tabla.filas.slice(0, final)),
      movimiento: { ...NADA, toques: [enEntidades(cual, final)] },
      tapa: null,
    };
  }
  const sin = conFilas(antes, cual, tabla.filas.with(fila, ultima).slice(0, final));
  return {
    tablas: { ...sin, registro: apuntar(sin.registro, ultima.indice, { tabla: cual, fila }) },
    movimiento: {
      copias: tabla.componentes.length,
      bytes: pesar(tabla.componentes, medidas),
      toques: [
        enEntidades(cual, final),
        enEntidades(cual, fila),
        enRegistro(ultima.indice),
        ...tabla.componentes.flatMap((uno) => [
          enColumna(cual, uno, final, medidas),
          enColumna(cual, uno, fila, medidas),
        ]),
      ],
    },
    tapa: ultima.indice,
  };
}

export interface Mudanza {
  readonly tablas: Tablas;
  readonly movimiento: Movimiento;
  /** De dónde sale; `null` si acaba de nacer. */
  readonly desde: Sitio | null;
  /** Adónde va; `null` si la destruyen. */
  readonly hacia: Sitio | null;
  readonly nueva: boolean;
  /** Los bytes de la fila que se muda, sin contar los de la que tapa el hueco. */
  readonly equipaje: number;
  readonly tapa: number | null;
}

/** Deja a una entidad justo con esos componentes: la muda a la tabla de esa combinación. */
export function mudar(antes: Tablas, indice: number, combinacion: Combinacion, medidas: Medidas): Mudanza {
  const componentes = clavesDe(combinacion);
  const desde = sitioDe(antes, indice);
  const { tablas: conTabla, cual, nueva } = buscarTabla(antes, componentes);
  const destino = conTabla.tablas[cual]?.filas ?? [];
  const hacia = { tabla: cual, fila: destino.length };
  const traidos = componentesDe(antes, indice).filter((uno) => componentes.includes(uno));
  const llegada: Movimiento = {
    copias: traidos.length,
    bytes: pesar(traidos, medidas),
    toques: [
      enRegistro(indice),
      enEntidades(cual, hacia.fila),
      ...(desde === null ? [] : traidos.map((uno) => enColumna(desde.tabla, uno, desde.fila, medidas))),
      ...componentes.map((uno) => enColumna(cual, uno, hacia.fila, medidas)),
    ],
  };
  const llegado = conFilas(conTabla, cual, [...destino, { indice, valores: combinacion }]);
  const salida =
    desde === null ? { tablas: llegado, movimiento: NADA, tapa: null } : borrarFila(llegado, desde, medidas);
  return {
    tablas: { ...salida.tablas, registro: apuntar(salida.tablas.registro, indice, hacia) },
    movimiento: sumar(llegada, salida.movimiento),
    desde,
    hacia,
    nueva,
    equipaje: llegada.bytes,
    tapa: salida.tapa,
  };
}

/** Los componentes que tienen un valor. */
export const clavesDe = (combinacion: Combinacion): readonly Componente[] =>
  COMPONENTES.filter((uno) => combinacion[uno] !== undefined);

export const filaDe = ({ tablas, registro }: Tablas, indice: number): Fila | undefined => {
  const sitio = registro[indice] ?? null;
  return sitio === null ? undefined : tablas[sitio.tabla]?.filas[sitio.fila];
};

export function sacar(antes: Tablas, indice: number, medidas: Medidas): Mudanza {
  const desde = sitioDe(antes, indice);
  const nada = { tablas: antes, movimiento: NADA, desde, hacia: null, nueva: false, equipaje: 0, tapa: null };
  if (desde === null) return nada;
  const { tablas, movimiento, tapa } = borrarFila(antes, desde, medidas);
  return {
    ...nada,
    tablas: { ...tablas, registro: apuntar(tablas.registro, indice, null) },
    movimiento: sumar({ ...NADA, toques: [enRegistro(indice)] }, movimiento),
    tapa,
  };
}

/** Una fila por la que pasa la consulta. */
export interface VisitaDeTabla {
  readonly indice: number;
  readonly tabla: number;
  readonly fila: number;
  readonly toques: readonly Toque[];
}

/** Por dónde pasa la consulta guardada: tabla a tabla y fila a fila, y en cada tabla solo por sus columnas. */
export const visitasEnTablas = ({ tablas, consulta }: Tablas, medidas: Medidas): readonly VisitaDeTabla[] =>
  consulta.encajan.flatMap((cual) =>
    (tablas[cual]?.filas ?? []).map(({ indice }, fila) => ({
      indice,
      tabla: cual,
      fila,
      toques: [enEntidades(cual, fila), ...consulta.de.map((uno) => enColumna(cual, uno, fila, medidas))],
    })),
  );
