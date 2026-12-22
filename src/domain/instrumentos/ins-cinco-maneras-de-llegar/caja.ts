/**
 * Una caja de partículas que crece, se ordena y pierde partículas, y cinco cosas que se guardaron para volver a
 * la partícula `c`: su dirección, un puntero, una referencia, su índice y un handle.
 *
 * El asignador de memoria es de juguete. Coloca cada bloque en el primer hueco en el que cabe y, si no hay
 * ninguno, detrás del último. Las direcciones empiezan en `0x1000` y cada partícula ocupa 8 bytes.
 */

const BYTES = 8;
const PRIMERA_DIRECCION = 0x1000;
const CASILLAS_COMO_MUCHO = 16;
/** La partícula a la que se quiere volver. */
export const VIGILADA = 'c';
const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
/** Las de la otra caja van en mayúscula, para que no se confundan. */
const LAS_DE_LA_OTRA = 'WXYZ';

export const MANERAS = ['direccion', 'puntero', 'referencia', 'indice', 'handle'] as const;
export type Manera = (typeof MANERAS)[number];

export interface Bloque {
  readonly id: number;
  readonly base: number;
  /** De quién es, o `null` si se ha liberado. */
  readonly duena: 'caja' | 'otra' | null;
  /** Lo que hay en cada casilla. Aquí liberar no toca nada; el `free` de un programa sí apunta sus datos. */
  readonly casillas: readonly (string | null)[];
}

/** Lo que dice la tabla de un lugar: en qué casilla está su partícula y cuántas ha tenido antes. */
export interface Lugar {
  readonly posicion: number | null;
  readonly generacion: number;
}

export interface Guardado {
  readonly direccion: number;
  /** De qué bloque salieron el puntero y la referencia, y a cuántos bytes de su principio. */
  readonly origen: { readonly bloque: number; readonly byte: number };
  readonly indice: number;
  readonly handle: { readonly lugar: number; readonly generacion: number };
}

export interface Mundo {
  /** Uno detrás de otro, sin huecos. */
  readonly bloques: readonly Bloque[];
  /** El bloque donde está ahora la caja. */
  readonly caja: number;
  readonly cuantas: number;
  readonly tabla: readonly Lugar[];
  readonly guardado: Guardado;
  /** Las partículas que ha habido desde el principio. */
  readonly nacidas: number;
}

/**
 * Qué encuentra una manera de llegar:
 * - `bien`: la partícula `c`.
 * - `otra`: otra partícula de la caja.
 * - `vacia`: una casilla de la caja sin partícula.
 * - `liberado`: memoria que ya no es de nadie.
 * - `ajena`: lo que otra caja ha puesto en ese sitio.
 * - `sin-permiso`: lo mismo, pero el puntero salió de un bloque que ya no existe y la norma no deja usarlo.
 * - `no-esta`: nada, y lo sabe.
 */
export type Clase = 'bien' | 'otra' | 'vacia' | 'liberado' | 'ajena' | 'sin-permiso' | 'no-esta';

export interface Hallazgo {
  readonly clase: Clase;
  readonly letra: string | null;
  /** El bloque y la casilla en que ha acabado, aunque ya no sean de nadie; `null` si en ninguna. */
  readonly donde: { readonly bloque: number; readonly posicion: number } | null;
}

export type Suceso =
  | {
      readonly tipo: 'crece';
      readonly de: number;
      readonly a: number;
      readonly base: number;
      /** El trozo que se libera y el que se estrena. */
      readonly bloques: readonly [number, number];
    }
  | {
      readonly tipo: 'entra';
      readonly letra: string;
      readonly posicion: number;
      readonly lugar: number;
      readonly generacion: number;
    }
  | { readonly tipo: 'sale'; readonly letra: string; readonly posicion: number; readonly lugar: number }
  | {
      readonly tipo: 'se-muda';
      readonly letra: string;
      readonly de: number;
      readonly a: number;
      readonly lugar: number;
    }
  | { readonly tipo: 'se-ordena'; readonly movidas: readonly string[] }
  | { readonly tipo: 'otra-caja'; readonly base: number; readonly bloque: number }
  | { readonly tipo: 'lleva'; readonly maneras: readonly Manera[]; readonly hallazgo: Hallazgo }
  | { readonly tipo: 'no-hay-orden' }
  | { readonly tipo: 'no-cabe' }
  | { readonly tipo: 'sin-letras' }
  | { readonly tipo: 'no-hay-nadie'; readonly posicion: number }
  | { readonly tipo: 'ya-hay-otra' };

export interface Cambio {
  readonly mundo: Mundo;
  readonly sucesos: readonly [Suceso, ...Suceso[]];
}

const bloqueDe = ({ bloques }: Mundo, id: number): Bloque | undefined =>
  bloques.find((bloque) => bloque.id === id);
const casillasDe = (mundo: Mundo): readonly (string | null)[] => bloqueDe(mundo, mundo.caja)?.casillas ?? [];

/** Las letras de la caja, por casillas. */
export const particulasDe = (mundo: Mundo): readonly (string | null)[] =>
  casillasDe(mundo).slice(0, mundo.cuantas);

const lugarDeLaPosicion = ({ tabla }: Mundo, posicion: number): number =>
  tabla.findIndex((lugar) => lugar.posicion === posicion);

/** Pide un bloque: en el primer hueco que valga, partiéndolo si sobra, o al final. */
function pedir(
  bloques: readonly Bloque[],
  duena: 'caja' | 'otra',
  contenido: readonly (string | null)[],
): { readonly bloques: readonly Bloque[]; readonly nuevo: Bloque } {
  const id = Math.max(...bloques.map((bloque) => bloque.id)) + 1;
  const hueco = bloques.find((bloque) => bloque.duena === null && bloque.casillas.length >= contenido.length);
  if (hueco === undefined) {
    const ultimo = bloques.at(-1);
    const base = ultimo === undefined ? PRIMERA_DIRECCION : ultimo.base + ultimo.casillas.length * BYTES;
    const nuevo: Bloque = { id, base, duena, casillas: contenido };
    return { bloques: [...bloques, nuevo], nuevo };
  }
  const nuevo: Bloque = { id, base: hueco.base, duena, casillas: contenido };
  const sobra = hueco.casillas.slice(contenido.length);
  const resto: readonly Bloque[] =
    sobra.length === 0
      ? []
      : [{ id: id + 1, base: hueco.base + contenido.length * BYTES, duena: null, casillas: sobra }];
  return { bloques: bloques.flatMap((bloque) => (bloque === hueco ? [nuevo, ...resto] : [bloque])), nuevo };
}

const rellenar = (letras: readonly (string | null)[], cabida: number): readonly (string | null)[] =>
  Array.from({ length: cabida }, (_, posicion) => letras[posicion] ?? null);

/** Una caja con esas partículas, en las casillas y en los lugares del 0 en adelante. */
export function empezar(letras: string, cabida: number): Mundo {
  const contenido = letras.split('');
  const indice = contenido.indexOf(VIGILADA);
  return {
    bloques: [{ id: 1, base: PRIMERA_DIRECCION, duena: 'caja', casillas: rellenar(contenido, cabida) }],
    caja: 1,
    cuantas: contenido.length,
    tabla: contenido.map((_, posicion) => ({ posicion, generacion: 0 })),
    guardado: {
      direccion: PRIMERA_DIRECCION + indice * BYTES,
      origen: { bloque: 1, byte: indice * BYTES },
      indice,
      handle: { lugar: indice, generacion: 0 },
    },
    nacidas: contenido.length,
  };
}

/** Lo que hay en una casilla de la caja, visto por alguien que espera a `c`. */
function enLaCaja(mundo: Mundo, posicion: number): Hallazgo {
  const donde = { bloque: mundo.caja, posicion };
  const letra = particulasDe(mundo)[posicion] ?? null;
  if (letra === null) return { clase: 'vacia', letra, donde };
  return { clase: letra === VIGILADA ? 'bien' : 'otra', letra, donde };
}

/** Qué encuentra ahora esa manera de llegar a la partícula `c`. */
export function llevaA(mundo: Mundo, manera: Manera): Hallazgo {
  const { bloques, guardado, tabla } = mundo;
  if (manera === 'indice') return enLaCaja(mundo, guardado.indice);
  if (manera === 'handle') {
    const { lugar, generacion } = guardado.handle;
    const { posicion = null, generacion: actual = -1 } = tabla[lugar] ?? {};
    return posicion === null || generacion !== actual
      ? { clase: 'no-esta', letra: null, donde: null }
      : enLaCaja(mundo, posicion);
  }
  const { direccion, origen } = guardado;
  const bloque = bloques.find(
    ({ base, casillas }) => direccion >= base && direccion < base + casillas.length * BYTES,
  );
  if (bloque === undefined) return { clase: 'liberado', letra: null, donde: null };
  const posicion = (direccion - bloque.base) / BYTES;
  const donde = { bloque: bloque.id, posicion };
  if (bloque.duena === null) return { clase: 'liberado', letra: null, donde };
  const suyo = manera === 'direccion' || bloque.id === origen.bloque;
  if (suyo && bloque.duena === 'caja') return enLaCaja(mundo, posicion);
  return {
    clase: suyo ? 'ajena' : 'sin-permiso',
    letra: bloque.casillas[posicion] ?? null,
    donde,
  };
}

const mismoHallazgo = (a: Hallazgo, b: Hallazgo): boolean =>
  a.clase === b.clase &&
  a.letra === b.letra &&
  a.donde?.bloque === b.donde?.bloque &&
  a.donde?.posicion === b.donde?.posicion;

/** Añade a lo ocurrido lo que ha cambiado para cada manera de llegar, junto si a varias les pasa lo mismo. */
function contar(antes: Mundo, mundo: Mundo, primero: Suceso, ...resto: readonly Suceso[]): Cambio {
  const grupos: { readonly maneras: Manera[]; readonly hallazgo: Hallazgo }[] = [];
  for (const manera of MANERAS) {
    const hallazgo = llevaA(mundo, manera);
    if (mismoHallazgo(llevaA(antes, manera), hallazgo)) continue;
    const grupo = grupos.find((otro) => mismoHallazgo(otro.hallazgo, hallazgo));
    if (grupo === undefined) grupos.push({ maneras: [manera], hallazgo });
    else grupo.maneras.push(manera);
  }
  return {
    mundo,
    sucesos: [primero, ...resto, ...grupos.map((grupo): Suceso => ({ tipo: 'lleva', ...grupo }))],
  };
}

const conCasillas = (
  bloques: readonly Bloque[],
  id: number,
  casillas: readonly (string | null)[],
): readonly Bloque[] => bloques.map((bloque) => (bloque.id === id ? { ...bloque, casillas } : bloque));

/** Muda la caja a un bloque el doble de grande y libera el que tenía. */
function crecer(mundo: Mundo): { readonly mundo: Mundo; readonly suceso: Suceso } {
  const casillas = casillasDe(mundo);
  const cabida = casillas.length * 2;
  const { bloques, nuevo } = pedir(mundo.bloques, 'caja', rellenar(casillas, cabida));
  return {
    mundo: {
      ...mundo,
      bloques: bloques.map((bloque) => (bloque.id === mundo.caja ? { ...bloque, duena: null } : bloque)),
      caja: nuevo.id,
    },
    suceso: {
      tipo: 'crece',
      de: casillas.length,
      a: cabida,
      base: nuevo.base,
      bloques: [mundo.caja, nuevo.id],
    },
  };
}

/** Le da a la partícula de esa casilla el primer lugar libre de la tabla, o uno nuevo. */
function darLugar(
  tabla: readonly Lugar[],
  posicion: number,
): { readonly tabla: readonly Lugar[]; readonly lugar: number } {
  const libre = tabla.findIndex((lugar) => lugar.posicion === null);
  if (libre === -1) return { tabla: [...tabla, { posicion, generacion: 0 }], lugar: tabla.length };
  return { tabla: tabla.map((lugar, i) => (i === libre ? { ...lugar, posicion } : lugar)), lugar: libre };
}

export function anadir(antes: Mundo): Cambio {
  const lleno = antes.cuantas === casillasDe(antes).length;
  if (lleno && antes.cuantas >= CASILLAS_COMO_MUCHO) {
    return { mundo: antes, sucesos: [{ tipo: 'no-cabe' }] };
  }
  const letra = LETRAS[antes.nacidas];
  if (letra === undefined) return { mundo: antes, sucesos: [{ tipo: 'sin-letras' }] };
  const crecida = lleno ? crecer(antes) : null;
  const mundo = crecida?.mundo ?? antes;
  const posicion = mundo.cuantas;
  const { tabla, lugar } = darLugar(mundo.tabla, posicion);
  const entra: Suceso = { tipo: 'entra', letra, posicion, lugar, generacion: tabla[lugar]?.generacion ?? 0 };
  const nuevo: Mundo = {
    ...mundo,
    bloques: conCasillas(mundo.bloques, mundo.caja, casillasDe(mundo).with(posicion, letra)),
    cuantas: posicion + 1,
    tabla,
    nacidas: mundo.nacidas + 1,
  };
  return crecida === null ? contar(antes, nuevo, entra) : contar(antes, nuevo, crecida.suceso, entra);
}

/** Quita una partícula y pone en su casilla la última, para no dejar un hueco en medio. */
export function quitar(antes: Mundo, posicion: number): Cambio {
  const letra = Number.isInteger(posicion) ? particulasDe(antes)[posicion] : undefined;
  if (letra === undefined || letra === null) {
    return { mundo: antes, sucesos: [{ tipo: 'no-hay-nadie', posicion }] };
  }
  const ultima = antes.cuantas - 1;
  const laUltima = particulasDe(antes)[ultima] ?? letra;
  const [lugar, lugarDeLaUltima] = [lugarDeLaPosicion(antes, posicion), lugarDeLaPosicion(antes, ultima)];
  const tabla = antes.tabla.map((uno, i): Lugar => {
    if (i === lugar) return { posicion: null, generacion: uno.generacion + 1 };
    return i === lugarDeLaUltima ? { ...uno, posicion } : uno;
  });
  const casillas = casillasDe(antes).with(posicion, laUltima).with(ultima, null);
  const mundo: Mundo = {
    ...antes,
    bloques: conCasillas(antes.bloques, antes.caja, casillas),
    cuantas: ultima,
    tabla,
  };
  const sale: Suceso = { tipo: 'sale', letra, posicion, lugar };
  return posicion === ultima
    ? contar(antes, mundo, sale)
    : contar(antes, mundo, sale, {
        tipo: 'se-muda',
        letra: laUltima,
        de: ultima,
        a: posicion,
        lugar: lugarDeLaUltima,
      });
}

/** Le da la vuelta al orden de la caja. Cambian de casilla y no de bloque. */
export function ordenar(antes: Mundo): Cambio {
  const { cuantas } = antes;
  if (cuantas < 2) return { mundo: antes, sucesos: [{ tipo: 'no-hay-orden' }] };
  const casillas = casillasDe(antes);
  const movidas = casillas
    .slice(0, cuantas)
    .flatMap((letra, posicion) => (letra === null || posicion * 2 === cuantas - 1 ? [] : [letra]));
  const mundo: Mundo = {
    ...antes,
    bloques: conCasillas(antes.bloques, antes.caja, [
      ...casillas.slice(0, cuantas).toReversed(),
      ...casillas.slice(cuantas),
    ]),
    tabla: antes.tabla.map((lugar) =>
      lugar.posicion === null ? lugar : { ...lugar, posicion: cuantas - 1 - lugar.posicion },
    ),
  };
  return contar(antes, mundo, { tipo: 'se-ordena', movidas });
}

/** Otra parte del programa pide sitio para cuatro partículas suyas. */
export function pedirOtra(antes: Mundo): Cambio {
  if (antes.bloques.some(({ duena }) => duena === 'otra')) {
    return { mundo: antes, sucesos: [{ tipo: 'ya-hay-otra' }] };
  }
  const { bloques, nuevo } = pedir(antes.bloques, 'otra', LAS_DE_LA_OTRA.split(''));
  return contar(antes, { ...antes, bloques }, { tipo: 'otra-caja', base: nuevo.base, bloque: nuevo.id });
}
