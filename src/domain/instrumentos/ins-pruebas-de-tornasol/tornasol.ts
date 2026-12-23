/**
 * Qué resultados permite un modelo de consistencia en un programa de unos pocos accesos.
 *
 * Una ejecución es una fila con los accesos de todos los hilos. El modelo dice qué parejas de un mismo hilo tienen que
 * ir en la fila en el orden de su programa. Cada lectura da la última escritura a su dirección, en el orden de la
 * fila, entre las que van delante de ella y las que su propio hilo ya había hecho.
 *
 * Fuentes: Nagarajan, Sorin, Hill y Wood (2020), *A Primer on Memory Consistency and Cache Coherence*, 2.ª ed., §3.5 y
 * tabla 3.4 (SC), §4.3 y tabla 4.4 (TSO) y §5.2 (modelo relajado); RISC-V, §3.1.1 (el axioma del valor leído).
 */

export const MODELOS = ['sc', 'tso', 'debil'] as const;
/** Consistencia secuencial, el de x86, y uno que solo ata lo que va a la misma dirección, como RISC-V sin dependencias. */
export type Modelo = (typeof MODELOS)[number];

export type Direccion = 'x' | 'y';
export type Valor = 0 | 1;

/** Deja un 1. Todas las direcciones empiezan en 0. */
export interface Escritura {
  readonly clase: 'escribe';
  readonly en: Direccion;
}
export interface Lectura {
  readonly clase: 'lee';
  readonly en: Direccion;
  /** Dónde queda lo leído. */
  readonly registro: string;
}
export type Acceso = Escritura | Lectura;

export const BARRERAS = ['completa', 'lecturas', 'escrituras'] as const;
/**
 * `completa` ata todo lo de antes con todo lo de después (`dmb ish`, `fence rw,rw`). `lecturas`, las lecturas de antes
 * con todo lo de después (`dmb ishld`, `fence r,rw`). `escrituras`, las escrituras de antes con las de después
 * (`dmb ishst`, `fence w,w`).
 */
export type Barrera = (typeof BARRERAS)[number];

export interface Hilo {
  readonly accesos: readonly Acceso[];
  /** Entre el primer acceso y el segundo. */
  readonly barrera: Barrera | null;
}

export type Leido = Readonly<Record<string, Valor>>;

export interface Prueba {
  readonly hilos: readonly Hilo[];
  /** El resultado por el que se pregunta. */
  readonly busca: Leido;
}

/** El número del hilo, un punto y el lugar del acceso dentro de él: `1.0` es el primero del hilo 1. */
export type IdAcceso = string;

export interface Resultado {
  readonly leido: Leido;
  /** Una de las filas que llevan a él. */
  readonly fila: readonly IdAcceso[];
}

const escribe = (en: Direccion): Escritura => ({ clase: 'escribe', en });
const lee = (registro: string, en: Direccion): Lectura => ({ clase: 'lee', en, registro });
const hilo = (...accesos: readonly Acceso[]): Hilo => ({ accesos, barrera: null });

export const PRUEBAS = {
  'dos-ceros': {
    hilos: [hilo(escribe('x'), lee('r1', 'y')), hilo(escribe('y'), lee('r2', 'x'))],
    busca: { r1: 0, r2: 0 },
  },
  aviso: {
    hilos: [hilo(escribe('x'), escribe('y')), hilo(lee('r1', 'y'), lee('r2', 'x'))],
    busca: { r1: 1, r2: 0 },
  },
  'del-futuro': {
    hilos: [hilo(lee('r1', 'x'), escribe('y')), hilo(lee('r2', 'y'), escribe('x'))],
    busca: { r1: 1, r2: 1 },
  },
  'misma-direccion': {
    hilos: [hilo(escribe('x')), hilo(lee('r1', 'x'), lee('r2', 'x'))],
    busca: { r1: 1, r2: 0 },
  },
  'cada-uno-la-suya': {
    hilos: [
      hilo(escribe('x'), lee('r1', 'x'), lee('r2', 'y')),
      hilo(escribe('y'), lee('r3', 'y'), lee('r4', 'x')),
    ],
    busca: { r1: 1, r2: 0, r3: 1, r4: 0 },
  },
  cuatro: {
    hilos: [
      hilo(escribe('x')),
      hilo(escribe('y')),
      hilo(lee('r1', 'x'), lee('r2', 'y')),
      hilo(lee('r3', 'y'), lee('r4', 'x')),
    ],
    busca: { r1: 1, r2: 0, r3: 1, r4: 0 },
  },
} as const satisfies Readonly<Record<string, Prueba>>;
export type IdPrueba = keyof typeof PRUEBAS;

/** Pone una barrera en cada hilo que tenga más de un acceso, por orden. `null` lo deja sin ella. */
export function conBarreras(prueba: Prueba, barreras: readonly (Barrera | null)[]): Prueba {
  return {
    ...prueba,
    hilos: prueba.hilos.map((uno, i) =>
      uno.accesos.length > 1 ? { ...uno, barrera: barreras[i] ?? null } : uno,
    ),
  };
}

interface Puesto {
  readonly id: IdAcceso;
  readonly hilo: number;
  readonly acceso: Acceso;
  /** Los de su hilo que tienen que ir delante en la fila. */
  readonly detrasDe: readonly IdAcceso[];
  /** Los de su hilo que van antes en el programa, tengan o no que ir delante. */
  readonly anteriores: readonly IdAcceso[];
}

/** Lo que el modelo respeta entre dos accesos seguidos de un hilo a direcciones distintas. */
function respeta(modelo: Modelo, antes: Acceso, despues: Acceso): boolean {
  if (modelo === 'sc') return true;
  if (modelo === 'tso') return antes.clase === 'lee' || despues.clase === 'escribe';
  return false;
}

/** A la misma dirección solo se puede adelantar una lectura a una escritura, y entonces da el valor de esa escritura. */
function mismaDireccion(antes: Acceso, despues: Acceso): boolean {
  return antes.en === despues.en && !(antes.clase === 'escribe' && despues.clase === 'lee');
}

function ata(barrera: Barrera, antes: Acceso, despues: Acceso): boolean {
  if (barrera === 'completa') return true;
  if (barrera === 'lecturas') return antes.clase === 'lee';
  return antes.clase === 'escribe' && despues.clase === 'escribe';
}

function colocar(prueba: Prueba, modelo: Modelo): ReadonlyMap<IdAcceso, Puesto> {
  const puestos = prueba.hilos.flatMap(({ accesos, barrera }, numero) =>
    accesos.map((acceso, lugar): Puesto => {
      const previos = accesos.slice(0, lugar);
      const id = (i: number): IdAcceso => `${String(numero)}.${String(i)}`;
      const atado = (antes: Acceso, i: number): boolean =>
        respeta(modelo, antes, acceso) ||
        mismaDireccion(antes, acceso) ||
        (barrera !== null && i === 0 && ata(barrera, antes, acceso));
      return {
        id: id(lugar),
        hilo: numero,
        acceso,
        detrasDe: previos.flatMap((antes, i) => (atado(antes, i) ? [id(i)] : [])),
        anteriores: previos.map((_, i) => id(i)),
      };
    }),
  );
  return new Map(puestos.map((puesto) => [puesto.id, puesto]));
}

function siguientes(puestos: ReadonlyMap<IdAcceso, Puesto>, fila: readonly IdAcceso[]): readonly Puesto[] {
  return [...puestos.values()].filter(
    ({ id, detrasDe }) => !fila.includes(id) && detrasDe.every((otro) => fila.includes(otro)),
  );
}

/** Los accesos que se pueden poner ahora en la fila. */
export function colocables(prueba: Prueba, modelo: Modelo, fila: readonly IdAcceso[]): readonly IdAcceso[] {
  return siguientes(colocar(prueba, modelo), fila).map(({ id }) => id);
}

/** Los de su hilo que tienen que ir delante de él en la fila. */
export function atadosA(prueba: Prueba, modelo: Modelo, id: IdAcceso): readonly IdAcceso[] {
  return colocar(prueba, modelo).get(id)?.detrasDe ?? [];
}

function leer(puestos: ReadonlyMap<IdAcceso, Puesto>, fila: readonly IdAcceso[]): Leido {
  const leido: Record<string, Valor> = {};
  fila.forEach((id, lugar) => {
    const puesto = puestos.get(id);
    if (puesto?.acceso.clase !== 'lee') return;
    const { registro, en } = puesto.acceso;
    const visibles = [...fila.slice(0, lugar), ...puesto.anteriores];
    const hayUna = visibles.some((otro) => {
      const acceso = puestos.get(otro)?.acceso;
      return acceso?.clase === 'escribe' && acceso.en === en;
    });
    leido[registro] = hayUna ? 1 : 0;
  });
  return leido;
}

/** Qué ha leído cada lectura de la fila, que puede estar a medias. Lanza si el modelo no la deja formar. */
export function resultadoDe(prueba: Prueba, modelo: Modelo, fila: readonly IdAcceso[]): Leido {
  const puestos = colocar(prueba, modelo);
  fila.forEach((id, lugar) => {
    if (!siguientes(puestos, fila.slice(0, lugar)).some((uno) => uno.id === id))
      throw new RangeError(`El modelo «${modelo}» no deja poner ${id} en ese lugar de la fila`);
  });
  return leer(puestos, fila);
}

/** Todas las filas completas que el modelo deja formar. */
export function filas(prueba: Prueba, modelo: Modelo): readonly (readonly IdAcceso[])[] {
  const puestos = colocar(prueba, modelo);
  const alargar = (fila: readonly IdAcceso[]): readonly (readonly IdAcceso[])[] =>
    fila.length === puestos.size
      ? [fila]
      : siguientes(puestos, fila).flatMap(({ id }) => alargar([...fila, id]));
  return alargar([]);
}

/** Cada resultado posible, una vez, con la primera fila que lleva a él. */
export function resultados(prueba: Prueba, modelo: Modelo): readonly Resultado[] {
  const puestos = colocar(prueba, modelo);
  const vistos = new Map<string, Resultado>();
  for (const fila of filas(prueba, modelo)) {
    const leido = leer(puestos, fila);
    const clave = claveDe(leido);
    if (!vistos.has(clave)) vistos.set(clave, { leido, fila });
  }
  return [...vistos.values()];
}

function claveDe(leido: Leido): string {
  return Object.keys(leido)
    .toSorted()
    .map((registro) => `${registro}=${String(leido[registro])}`)
    .join(' ');
}

/**
 * Una fila completa que empieza por la que se da y acaba en el resultado que busca la prueba, o `null` si ya no hay
 * ninguna.
 */
export function haciaLoBuscado(
  prueba: Prueba,
  modelo: Modelo,
  fila: readonly IdAcceso[],
): readonly IdAcceso[] | null {
  const puestos = colocar(prueba, modelo);
  const encaja = (parte: readonly IdAcceso[]): boolean =>
    Object.entries(leer(puestos, parte)).every(
      ([registro, valor]) => (prueba.busca[registro] ?? valor) === valor,
    );
  const seguir = (parte: readonly IdAcceso[]): readonly IdAcceso[] | null => {
    if (!encaja(parte)) return null;
    if (parte.length === puestos.size) return parte;
    for (const { id } of siguientes(puestos, parte)) {
      const entera = seguir([...parte, id]);
      if (entera !== null) return entera;
    }
    return null;
  };
  return seguir(fila);
}

/** Si el resultado que busca la prueba puede salir. */
export function permite(prueba: Prueba, modelo: Modelo): boolean {
  return haciaLoBuscado(prueba, modelo, []) !== null;
}
