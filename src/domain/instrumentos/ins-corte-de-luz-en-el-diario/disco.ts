/**
 * Un disco al que se le corta la corriente mientras añade un bloque a `nota.txt`.
 *
 * Las escrituras de una misma tanda llegan en cualquier orden, porque el disco tiene su propia memoria y
 * las reparte como le conviene. Una tanda no empieza hasta que el disco asegura que ha terminado la anterior.
 */

export const METODOS = [
  'sin-diario',
  'diario-completo',
  'metadatos-ordenado',
  'metadatos-sin-orden',
] as const;
export type Metodo = (typeof METODOS)[number];

export const SITIOS = ['mapa', 'inodo', 'datos'] as const;
/** Lo que hay que cambiar en el disco: el mapa de libres, el inodo y el bloque nuevo. */
export type Sitio = (typeof SITIOS)[number];
export type Copia = `copia-${Sitio}`;
export type IdEscritura = 'lista' | Copia | 'confirmacion' | Sitio;

export interface Configuracion {
  readonly metodo: Metodo;
  /** El sistema espera a que lo apuntado esté a salvo antes de escribir la confirmación. */
  readonly esperaAntesDeConfirmar: boolean;
  /** El sistema espera a que la confirmación esté a salvo antes de escribir en su sitio. */
  readonly esperaAntesDeSuSitio: boolean;
  /** La confirmación lleva una suma de comprobación de las copias. */
  readonly conSuma: boolean;
}

export interface Escritura {
  readonly id: IdEscritura;
  /** Con `null`, llega cuando quiere: nadie la espera. */
  readonly tanda: number | null;
}

/** `viejo` es lo que había antes. En el bloque de los datos, una carta borrada de otra persona. */
export type Contenido = 'viejo' | 'nuevo' | 'ceros';
export type Disco = Readonly<Record<Sitio, Contenido>>;

const COPIAS: Readonly<Record<Metodo, readonly Sitio[]>> = {
  'sin-diario': [],
  'diario-completo': SITIOS,
  'metadatos-ordenado': ['mapa', 'inodo'],
  'metadatos-sin-orden': ['mapa', 'inodo'],
};

/** Lo que el sistema manda escribir, en el orden en que lo manda. */
export function escriturasDe(configuracion: Configuracion): readonly Escritura[] {
  const { metodo, esperaAntesDeConfirmar, esperaAntesDeSuSitio } = configuracion;
  if (metodo === 'sin-diario') return SITIOS.map((id) => ({ id, tanda: 0 }));
  const copiados = COPIAS[metodo];
  const confirmar = esperaAntesDeConfirmar ? 1 : 0;
  const enSuSitio = confirmar + (esperaAntesDeSuSitio ? 1 : 0);
  return [
    ...(metodo === 'metadatos-ordenado' ? [{ id: 'datos', tanda: 0 } as const] : []),
    { id: 'lista', tanda: 0 },
    ...copiados.map((sitio) => ({ id: `copia-${sitio}`, tanda: 0 }) as const),
    { id: 'confirmacion', tanda: confirmar },
    ...copiados.map((id) => ({ id, tanda: enSuSitio })),
    ...(metodo === 'metadatos-sin-orden' ? [{ id: 'datos', tanda: null } as const] : []),
  ];
}

/** La tanda de una escritura, o `null` si con este método no se escribe. */
export const tandaDe = (escrituras: readonly Escritura[], cual: IdEscritura): number | null =>
  escrituras.find(({ id }) => id === cual)?.tanda ?? null;

export type Llegadas = readonly IdEscritura[];

/** Las que el disco puede escribir ahora. */
export function pendientesQuePuedenLlegar(
  escrituras: readonly Escritura[],
  llegadas: Llegadas,
): readonly IdEscritura[] {
  const faltan = escrituras.filter(({ id }) => !llegadas.includes(id));
  const tanda = Math.min(...faltan.map((escritura) => escritura.tanda ?? Infinity));
  return faltan
    .filter((escritura) => escritura.tanda === null || escritura.tanda === tanda)
    .map(({ id }) => id);
}

/** Qué hace el sistema con el diario cuando vuelve la corriente. */
export type Repaso = 'no-hay' | 'vacio' | 'sin-confirmar' | 'no-cuadra' | 'repetido';

function repasar({ metodo, conSuma }: Configuracion, llegadas: Llegadas): Repaso {
  if (metodo === 'sin-diario') return 'no-hay';
  if (!llegadas.includes('lista')) return 'vacio';
  if (!llegadas.includes('confirmacion')) return 'sin-confirmar';
  const faltaAlguna = COPIAS[metodo].some((sitio) => !llegadas.includes(`copia-${sitio}`));
  return faltaAlguna && conSuma ? 'no-cuadra' : 'repetido';
}

/** Lo que hay en cada sitio si solo se ha escrito lo que ha llegado. */
export function loQueHay(llegadas: Llegadas): Disco {
  const contenido = (sitio: Sitio): Contenido => (llegadas.includes(sitio) ? 'nuevo' : 'viejo');
  return { mapa: contenido('mapa'), inodo: contenido('inodo'), datos: contenido('datos') };
}

/** Los bloques que se vuelven a escribir desde el diario. */
export const porCopiar = ({ metodo }: Configuracion, repaso: Repaso): readonly Sitio[] =>
  repaso === 'repetido' ? COPIAS[metodo] : [];

/** Lo que hay en el disco después de repasar el diario. */
export function encender(
  configuracion: Configuracion,
  llegadas: Llegadas,
): { readonly repaso: Repaso; readonly disco: Disco } {
  const repaso = repasar(configuracion, llegadas);
  // En el hueco de una copia que no llegó hay ceros, y es lo que se copia.
  const copiados = porCopiar(configuracion, repaso).map(
    (sitio) => [sitio, llegadas.includes(`copia-${sitio}`) ? 'nuevo' : 'ceros'] as const,
  );
  return { repaso, disco: { ...loQueHay(llegadas), ...Object.fromEntries(copiados) } };
}

export type Nota = 'antigua' | 'nueva' | 'con-la-carta' | 'con-ceros' | 'ilegible';
export type Queja = 'ninguna' | 'bloque-perdido' | 'bloque-sin-marcar' | 'mapa-borrado' | 'inodo-borrado';

export interface Dictamen {
  /** Lo que sale al leer el archivo. */
  readonly nota: Nota;
  /** Lo que encuentra `fsck`. */
  readonly queja: Queja;
}

const CON_EL_BLOQUE: Readonly<Record<Contenido, Nota>> = {
  viejo: 'con-la-carta',
  nuevo: 'nueva',
  ceros: 'con-ceros',
};

export function dictaminar({ mapa, inodo, datos }: Disco): Dictamen {
  if (inodo === 'ceros') return { nota: 'ilegible', queja: 'inodo-borrado' };
  const nota = inodo === 'viejo' ? 'antigua' : CON_EL_BLOQUE[datos];
  if (mapa === 'ceros') return { nota, queja: 'mapa-borrado' };
  if (mapa === inodo) return { nota, queja: 'ninguna' };
  return { nota, queja: mapa === 'nuevo' ? 'bloque-perdido' : 'bloque-sin-marcar' };
}

/** Lo único que nadie debería encontrarse: ni la antigua ni la nueva, o un disco que se contradice. */
export const estaBien = ({ nota, queja }: Dictamen): boolean =>
  queja === 'ninguna' && (nota === 'antigua' || nota === 'nueva');
