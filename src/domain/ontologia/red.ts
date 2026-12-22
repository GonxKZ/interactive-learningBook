/**
 * El vocabulario entero como un corte del terreno: cada palabra descansa sobre las que hacen falta para
 * entenderla. Un término declara sus vínculos con otros; aquí solo cuentan los que dicen «sin esta, aquella
 * no se entiende». Lo demás (parecidos, alternativas, partes) está en la ficha.
 */
import type { IdTermino } from '../compartido/identificadores.ts';
import type { Termino, VinculoEntreTerminos } from './termino.ts';

/** Lo particular tampoco se entiende sin lo general: una instancia es un tipo de objeto. */
const PIDEN: ReadonlySet<VinculoEntreTerminos> = new Set(['presupone', 'es-un']);

export interface Red {
  /** Todas las palabras, por orden alfabético. */
  readonly palabras: readonly IdTermino[];
  readonly nombre: (id: IdTermino) => string;
  /** Las que hay que saber justo antes. */
  readonly necesita: (id: IdTermino) => readonly IdTermino[];
  /** Las que la piden directamente. */
  readonly necesitan: (id: IdTermino) => readonly IdTermino[];
  /** Todo lo que hay que saber para llegar a ella, en el orden en que conviene leerlo. */
  readonly antes: (id: IdTermino) => readonly IdTermino[];
  /** Todas las que dejarían de entenderse sin ella, de la más cercana al suelo a la más alta. */
  readonly despues: (id: IdTermino) => readonly IdTermino[];
  /** A qué altura está: 0 si se entiende sola. Dos que se explican la una a la otra comparten altura. */
  readonly estrato: (id: IdTermino) => number;
}

type Vecinas = (id: IdTermino) => readonly IdTermino[];

/** Todas las palabras a las que se llega desde una, sin contarla. */
function alcanzables(id: IdTermino, vecinas: Vecinas): ReadonlySet<IdTermino> {
  const vistas = new Set<IdTermino>([id]);
  // Un conjunto se puede recorrer mientras crece: cada palabra nueva se visita una vez.
  for (const actual of vistas) for (const otra of vecinas(actual)) vistas.add(otra);
  vistas.delete(id);
  return vistas;
}

export function crearRed(terminos: readonly Pick<Termino, 'id' | 'nombre' | 'vecinos'>[]): Red {
  const nombres = new Map(terminos.map(({ id, nombre }) => [id, nombre]));
  const abajo = new Map<IdTermino, readonly IdTermino[]>();
  const arriba = new Map<IdTermino, IdTermino[]>();
  for (const { id, vecinos } of terminos) {
    const suyas = new Set(
      vecinos
        .filter(({ termino, vinculo }) => PIDEN.has(vinculo) && termino !== id && nombres.has(termino))
        .map(({ termino }) => termino),
    );
    abajo.set(id, [...suyas]);
    for (const otra of suyas) arriba.set(otra, [...(arriba.get(otra) ?? []), id]);
  }
  const necesita: Vecinas = (id) => abajo.get(id) ?? [];
  const necesitan: Vecinas = (id) => arriba.get(id) ?? [];

  const alturas = new Map<IdTermino, number>();
  const estrato = (id: IdTermino): number => {
    const sabida = alturas.get(id);
    if (sabida !== undefined) return sabida;
    const encima = alcanzables(id, necesitan);
    const juntas = new Set([id, ...[...alcanzables(id, necesita)].filter((otra) => encima.has(otra))]);
    const debajo = [...juntas].flatMap(necesita).filter((otra) => !juntas.has(otra));
    const altura = Math.max(0, ...debajo.map((otra) => estrato(otra) + 1));
    for (const una of juntas) alturas.set(una, altura);
    return altura;
  };

  const { compare } = new Intl.Collator('es');
  const nombre = (id: IdTermino): string => nombres.get(id) ?? id;
  const deAbajoArriba = (ids: Iterable<IdTermino>): readonly IdTermino[] =>
    [...ids].sort((a, b) => estrato(a) - estrato(b) || compare(nombre(a), nombre(b)));
  return {
    palabras: [...nombres.keys()].sort((a, b) => compare(nombre(a), nombre(b))),
    nombre,
    necesita,
    necesitan,
    antes: (id) => deAbajoArriba(alcanzables(id, necesita)),
    despues: (id) => deAbajoArriba(alcanzables(id, necesitan)),
    estrato,
  };
}
