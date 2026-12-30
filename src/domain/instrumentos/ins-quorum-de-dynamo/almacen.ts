/**
 * Seis máquinas en un círculo y un carrito, que es de las tres primeras. Escribir, leer y devolver son las tres funciones de
 * `relajado.py`. Cada vez que se escribe, el carrito lleva un libro más, y así se ve cuál de dos es el nuevo.
 */
export const MAQUINAS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
export type Id = (typeof MAQUINAS)[number];
/** Cuántas copias hay, que son las máquinas de la lista de preferencia. */
export const COPIAS = 3;
export const SUYAS: readonly Id[] = MAQUINAS.slice(0, COPIAS);

/** Lo que guarda una para otra mientras no está. */
export interface Nota {
  readonly para: Id;
  readonly libros: number;
}
export interface Maquina {
  readonly id: Id;
  readonly viva: boolean;
  /** Los libros que tiene su carrito, o `0` si no tiene ninguno. */
  readonly libros: number;
  readonly notas: readonly Nota[];
}
export interface Reglas {
  readonly relajado: boolean;
  /** Cuántas tienen que contestar al escribir y al leer. */
  readonly w: number;
  readonly r: number;
}

export const alEmpezar: readonly Maquina[] = MAQUINAS.map((id) => ({
  id,
  viva: true,
  libros: SUYAS.includes(id) ? 1 : 0,
  notas: [],
}));

const lasSuyas = (maquinas: readonly Maquina[]): readonly Maquina[] => maquinas.slice(0, COPIAS);
const vivasDe = (maquinas: readonly Maquina[]): readonly Maquina[] => maquinas.filter(({ viva }) => viva);

export interface Escritura {
  readonly maquinas: readonly Maquina[];
  /** Las que lo han guardado, y para quién, si no es suyo. */
  readonly en: readonly { readonly id: Id; readonly para: Id | null }[];
  readonly hecha: boolean;
}
/** En las tres primeras o, si se relaja, en las tres primeras vivas. */
export function escribir(maquinas: readonly Maquina[], libros: number, { relajado, w }: Reglas): Escritura {
  const suyas = lasSuyas(maquinas);
  const caidas = suyas.filter(({ viva }) => !viva);
  const otras = relajado ? vivasDe(maquinas.slice(COPIAS)) : [];
  const prestadas = new Map(otras.slice(0, caidas.length).map(({ id }, i) => [id, caidas[i]?.id ?? id]));
  const en = [
    ...vivasDe(suyas).map(({ id }) => ({ id, para: null })),
    ...[...prestadas].map(([id, para]) => ({ id, para })),
  ];
  if (en.length < w) return { maquinas, en, hecha: false };
  return {
    en,
    hecha: true,
    maquinas: maquinas.map((una) => {
      const para = prestadas.get(una.id);
      if (para !== undefined)
        // De dos notas para la misma vale la nueva.
        return { ...una, notas: [...una.notas.filter((nota) => nota.para !== para), { para, libros }] };
      return una.viva && SUYAS.includes(una.id) ? { ...una, libros } : una;
    }),
  };
}

export interface Lectura {
  readonly de: readonly Id[];
  /** Los libros del carrito más nuevo de los que han contestado. */
  readonly ve: number;
  readonly hecha: boolean;
}
/** Se pregunta a las tres primeras vivas, y basta con las primeras que contesten. Sin relajar, solo a las de la lista. */
export function leer(maquinas: readonly Maquina[], { relajado, r }: Reglas): Lectura {
  const vivas = relajado ? vivasDe(maquinas).slice(0, COPIAS) : vivasDe(lasSuyas(maquinas));
  const contestan = vivas.slice(0, r);
  return {
    de: contestan.map(({ id }) => id),
    ve: Math.max(0, ...contestan.map(({ libros }) => libros)),
    hecha: contestan.length === r,
  };
}

export interface Devolucion extends Nota {
  readonly de: Id;
}
/** Las notas cuyo dueño ha vuelto, si quien las guarda sigue en pie. */
export const porDevolver = (maquinas: readonly Maquina[]): readonly Devolucion[] =>
  vivasDe(maquinas).flatMap(({ id, notas }) =>
    notas
      .filter(({ para }) => maquinas.some((una) => una.id === para && una.viva))
      .map((nota) => ({ ...nota, de: id })),
  );
export function devolver(maquinas: readonly Maquina[]): readonly Maquina[] {
  const devueltas = porDevolver(maquinas);
  return maquinas.map((una) => ({
    ...una,
    libros: Math.max(
      una.libros,
      ...devueltas.filter(({ para }) => para === una.id).map(({ libros }) => libros),
    ),
    notas: una.notas.filter(
      ({ para }) => !devueltas.some((nota) => nota.de === una.id && nota.para === para),
    ),
  }));
}
export const cambiar = (maquinas: readonly Maquina[], cual: Id): readonly Maquina[] =>
  maquinas.map((una) => (una.id === cual ? { ...una, viva: !una.viva } : una));
