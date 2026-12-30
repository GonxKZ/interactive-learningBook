/**
 * En qué orden lee un bucle los enteros de un array o de una matriz, y en qué página cae cada uno. Los enteros
 * miden 4 bytes, las páginas 4096, y lo primero que se lee está al principio de la página 0.
 */
export const ENTEROS_POR_PAGINA = 1024;
const BYTES_POR_ENTERO = 4;

export type Recorrido =
  | {
      readonly forma: 'array';
      readonly enteros: number;
      /** 1 para leerlos todos, 1024 para leer uno de cada página. */
      readonly paso: number;
      readonly vueltas: number;
    }
  | {
      readonly forma: 'matriz';
      readonly filas: number;
      /** Enteros de una fila, y por tanto lo que hay de una fila a la siguiente. */
      readonly ancho: number;
      /** Cuántas columnas se leen, empezando por la primera. */
      readonly columnas: number;
      readonly orden: 'por-filas' | 'por-columnas';
    };

export interface Acceso {
  /** Como se escribe en C: `v[12]`, `a[3][0]`. */
  readonly nombre: string;
  readonly pagina: number;
  /** Posición dentro de la página, en bytes. */
  readonly byte: number;
}

const porVuelta = ({ enteros, paso }: Extract<Recorrido, { forma: 'array' }>): number =>
  Math.ceil(enteros / paso);

export function cuantosAccesos(recorrido: Recorrido): number {
  return recorrido.forma === 'array'
    ? porVuelta(recorrido) * recorrido.vueltas
    : recorrido.filas * recorrido.columnas;
}

/** Cuántas páginas ocupa lo que se lee, desde la 0 hasta la del último entero. */
export function cuantasPaginas(recorrido: Recorrido): number {
  const ultimo =
    recorrido.forma === 'array'
      ? recorrido.enteros - 1
      : (recorrido.filas - 1) * recorrido.ancho + recorrido.columnas - 1;
  return Math.floor(ultimo / ENTEROS_POR_PAGINA) + 1;
}

/** Cómo se escribe en C el entero que ocupa ese lugar, contando desde el principio. */
export const nombreDe = (recorrido: Recorrido, entero: number): string =>
  recorrido.forma === 'array'
    ? `v[${entero}]`
    : `a[${Math.floor(entero / recorrido.ancho)}][${entero % recorrido.ancho}]`;

const enLaPosicion = (recorrido: Recorrido, entero: number): Acceso => ({
  nombre: nombreDe(recorrido, entero),
  pagina: Math.floor(entero / ENTEROS_POR_PAGINA),
  byte: (entero % ENTEROS_POR_PAGINA) * BYTES_POR_ENTERO,
});

/** La lectura que ocupa el lugar `numero`, contando desde 0. */
export function leerAcceso(recorrido: Recorrido, numero: number): Acceso {
  if (recorrido.forma === 'array') {
    return enLaPosicion(recorrido, (numero % porVuelta(recorrido)) * recorrido.paso);
  }
  const { filas, columnas, ancho, orden } = recorrido;
  const [fila, columna] =
    orden === 'por-filas'
      ? [Math.floor(numero / columnas), numero % columnas]
      : [numero % filas, Math.floor(numero / filas)];
  return enLaPosicion(recorrido, fila * ancho + columna);
}

/** Cuántas lecturas seguidas caen en la misma página que la número `desde`, contándola a ella. */
export function seguidosEnLaPagina(recorrido: Recorrido, desde: number): number {
  const total = cuantosAccesos(recorrido);
  if (desde >= total) return 0;
  const { pagina } = leerAcceso(recorrido, desde);
  let hasta = desde + 1;
  while (hasta < total && leerAcceso(recorrido, hasta).pagina === pagina) hasta += 1;
  return hasta - desde;
}
