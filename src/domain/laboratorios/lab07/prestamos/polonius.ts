/**
 * La cuenta de Polonius. En lugar de preguntar en qué puntos vale cada referencia, sigue por cada camino de qué préstamos
 * ha podido salir. En un punto, un préstamo está en pie si lo tiene alguna de las que todavía se van a usar.
 *
 * Es la de Niko Matsakis de 2018, sin nada de lo que se hizo después para que fuera más deprisa. Con los programas de la
 * mesa sobra. La que `rustc` guarda detrás de `-Zpolonius=next` sigue la misma idea y no es la misma, y por eso
 * `contrastar.ts` le pregunta por cada programa.
 */
import { ESTATICA, regionesDe } from './mir.ts';
import type { Cuerpo, Region } from './mir.ts';

/** De qué préstamos ha podido salir cada región. */
type DeQuien = Map<Region, Set<number>>;
/** Las que se han pasado algo: lo que tenga la primera lo puede tener la segunda. */
type Pasos = Map<Region, Set<Region>>;

const anadir = <C, V>(a: Map<C, Set<V>>, clave: C, valores: Iterable<V>): boolean => {
  const suyos = a.get(clave) ?? new Set();
  const cuantos = suyos.size;
  for (const uno of valores) suyos.add(uno);
  if (suyos.size > 0) a.set(clave, suyos);
  return suyos.size !== cuantos;
};
const copia = <C, V>(de: ReadonlyMap<C, ReadonlySet<V>>): Map<C, Set<V>> =>
  new Map([...de].map(([clave, valores]) => [clave, new Set(valores)]));

export interface PorCaminos {
  /** Los pasos en los que cada préstamo está en pie, por su número. */
  readonly puntos: readonly ReadonlySet<number>[];
  /** Los pasos que acaban dejándoselo a alguna región de la firma, que dura más que la función. */
  readonly seEscapa: readonly ReadonlySet<number>[];
  /** Al llegar a cada paso, los préstamos de los que ha podido salir cada región que todavía se va a usar. */
  readonly alLlegar: readonly ReadonlyMap<Region, ReadonlySet<number>>[];
}

export function seguirCaminos(
  cuerpo: Cuerpo,
  /** Las variables que se van a leer después de llegar a cada paso. */
  vivas: readonly ReadonlySet<number>[],
  prestamos: readonly { readonly paso: number; readonly region: Region }[],
  /** ¿Se olvida en este paso lo que estaba prestado, porque se ha puesto otro valor o ya no existe? */
  olvida: (prestamo: number, paso: number) => boolean,
): PorCaminos {
  const { pasos, siguientes, universales, duran, detrasDeMut, locales } = cuerpo;

  const deFuera = [ESTATICA, ...universales.map(({ region }) => region)];
  const seUsan = pasos.map(
    (_, paso) =>
      new Set([
        ...deFuera,
        ...[...(vivas[paso] ?? [])].flatMap((local) => regionesDe(locales[local]?.tipo ?? { clase: 'nada' })),
      ]),
  );
  // Lo que dice el tipo de un parámetro vale en toda la función, se use después o no.
  const siempre = duran.filter(({ motivo }) => motivo === 'parametro');
  const seExige = Map.groupBy(duran, ({ paso }) => paso);
  const nacen = Map.groupBy(prestamos.keys(), (cual) => prestamos[cual]?.paso ?? 0);
  const alLlegar = pasos.map((): DeQuien => new Map());
  const pasadas = pasos.map((): Pasos => new Map());

  /** Lo que se tiene y lo que se ha pasado cuando el paso ya ha hecho lo suyo. */
  const hacer = (paso: number): { readonly tienen: DeQuien; readonly pasan: Pasos } => {
    const tienen = copia(alLlegar[paso] ?? new Map<Region, Set<number>>());
    const pasan = copia(pasadas[paso] ?? new Map<Region, Set<Region>>());
    for (const { mayor, menor } of [...siempre, ...(seExige.get(paso) ?? [])]) anadir(pasan, mayor, [menor]);
    for (const cual of nacen.get(paso) ?? []) anadir(tienen, prestamos[cual]?.region ?? ESTATICA, [cual]);
    // Lo que tiene una lo tiene aquella a la que se lo pasa, y así de mano en mano.
    for (let cambia = true; cambia;) {
      cambia = false;
      for (const [de, a] of pasan)
        for (const una of [...a]) {
          if (anadir(pasan, de, pasan.get(una) ?? [])) cambia = true;
          if (anadir(tienen, una, tienen.get(de) ?? [])) cambia = true;
        }
    }
    return { tienen, pasan };
  };

  const llegado = new Set([0]);
  const pendientes = new Set([0]);
  for (const paso of pendientes) {
    pendientes.delete(paso);
    const { tienen, pasan } = hacer(paso);
    for (const siguiente of siguientes[paso] ?? []) {
      const usa = seUsan[siguiente] ?? new Set();
      const [suyos, suyas] = [alLlegar[siguiente], pasadas[siguiente]];
      if (suyos === undefined || suyas === undefined) continue;
      let hayMas = !llegado.has(siguiente);
      llegado.add(siguiente);
      for (const [region, cuales] of tienen)
        if (
          usa.has(region) &&
          anadir(
            suyos,
            region,
            [...cuales].filter((cual) => !olvida(cual, paso)),
          )
        )
          hayMas = true;
      // A las que no están detrás de un `&mut` solo se les mete algo asignando la variable, y lo que se pasó antes no cambia.
      for (const [de, a] of pasan)
        if (
          usa.has(de) &&
          detrasDeMut.has(de) &&
          anadir(
            suyas,
            de,
            [...a].filter((una) => usa.has(una)),
          )
        )
          hayMas = true;
      if (hayMas) pendientes.add(siguiente);
    }
  }
  const puntos = prestamos.map(() => new Set<number>());
  const seEscapa = prestamos.map(() => new Set<number>());
  for (const paso of llegado) {
    for (const cuales of alLlegar[paso]?.values() ?? []) for (const cual of cuales) puntos[cual]?.add(paso);
    const { tienen } = hacer(paso);
    for (const region of deFuera) for (const cual of tienen.get(region) ?? []) seEscapa[cual]?.add(paso);
  }
  return { puntos, seEscapa, alLlegar };
}
