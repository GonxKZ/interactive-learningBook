/**
 * Lo que el modelo de memoria de PTX dice de cuatro programas de dos hilos.
 *
 * El modelo mira una ejecución ya terminada, con lo que ha visto cada lectura. De ahí y de las vallas sale qué va antes que
 * qué, y la ejecución se prohíbe si alguna lectura ha visto algo que contradice ese orden. Los hilos están en bloques
 * distintos y todos los accesos son `relaxed` de ámbito de GPU, así que todos son moralmente fuertes entre sí. En ninguna de
 * las cuatro lo que se escribe depende de lo leído, y por eso la regla de que nada sale del aire no tiene nada que decir.
 *
 * Fuente: NVIDIA, *Parallel Thread Execution ISA*, versión 9.5: §8.5 (ámbitos), §8.7 (operaciones moralmente fuertes), §8.8
 * (parejas de `release` y `acquire`), §8.9 (los órdenes) y §8.10 (las reglas).
 */

export const HILOS = ['uno', 'otro'] as const;
export type Hilo = (typeof HILOS)[number];

export type Variable = 'dato' | 'aviso' | 'x' | 'y';

export interface Acceso {
  readonly clase: 'escribe' | 'lee';
  readonly en: Variable;
}

export type IdAcceso = `${Hilo}/${'primera' | 'segunda'}`;
/** Un acceso o la valla que va entre los dos. */
export type IdEvento = IdAcceso | `${Hilo}/valla`;

export const VALLAS = ['ninguna', 'bloque', 'gpu', 'gpu-sc'] as const;
/** Sin valla, `acq_rel` de ámbito de bloque, `acq_rel` de GPU y `seq_cst` de GPU. */
export type Valla = (typeof VALLAS)[number];

/** Si una lectura ha encontrado ya lo que escribe el otro hilo. */
export type Visto = 'nuevo' | 'viejo';
export type Leido = Readonly<Partial<Record<IdAcceso, Visto>>>;

export interface Prueba {
  readonly hilos: Readonly<Record<Hilo, readonly Acceso[]>>;
  /** Lo que tiene que haber visto cada lectura para que sea lo raro. */
  readonly raro: Leido;
}

export const TODAS = ['aviso', 'cruce', 'adelanto', 'dos-veces'] as const;
export type IdPrueba = (typeof TODAS)[number];

const escribe = (en: Variable): Acceso => ({ clase: 'escribe', en });
const lee = (en: Variable): Acceso => ({ clase: 'lee', en });

/** Los del capítulo, en el mismo orden: `pruebas.cu`. */
export const PRUEBAS: Readonly<Record<IdPrueba, Prueba>> = {
  aviso: {
    hilos: { uno: [escribe('dato'), escribe('aviso')], otro: [lee('aviso'), lee('dato')] },
    raro: { 'otro/primera': 'nuevo', 'otro/segunda': 'viejo' },
  },
  cruce: {
    hilos: { uno: [escribe('x'), lee('y')], otro: [escribe('y'), lee('x')] },
    raro: { 'uno/segunda': 'viejo', 'otro/segunda': 'viejo' },
  },
  adelanto: {
    hilos: { uno: [lee('x'), escribe('y')], otro: [lee('y'), escribe('x')] },
    raro: { 'uno/primera': 'nuevo', 'otro/primera': 'nuevo' },
  },
  'dos-veces': {
    hilos: { uno: [escribe('x')], otro: [lee('x'), lee('x')] },
    raro: { 'otro/primera': 'nuevo', 'otro/segunda': 'viejo' },
  },
};

export interface Puesto {
  readonly id: IdAcceso;
  readonly hilo: Hilo;
  readonly acceso: Acceso;
}

/** Los accesos de una prueba, cada uno con su nombre. Primero los de `uno`, en el orden de su programa. */
export function accesosDe(prueba: IdPrueba): readonly Puesto[] {
  const { hilos } = PRUEBAS[prueba];
  return HILOS.flatMap((hilo) => {
    const [primera, segunda] = hilos[hilo];
    return [
      ...(primera === undefined ? [] : [{ id: `${hilo}/primera` as const, hilo, acceso: primera }]),
      ...(segunda === undefined ? [] : [{ id: `${hilo}/segunda` as const, hilo, acceso: segunda }]),
    ];
  });
}

/** Los hilos que llevan la valla: los que tienen algo delante y algo detrás. */
export const conValla = (prueba: IdPrueba, valla: Valla): readonly Hilo[] =>
  valla === 'ninguna' ? [] : HILOS.filter((hilo) => PRUEBAS[prueba].hilos[hilo].length > 1);

/** Una valla solo cuenta para otro hilo si está en su ámbito. El otro está siempre en otro bloque. */
export const llegaAlOtro = (valla: Valla): boolean => valla === 'gpu' || valla === 'gpu-sc';

type Flecha = readonly [antes: IdEvento, despues: IdEvento];

/** El camino más corto de flechas de un sitio a otro, o `null` si no hay. Tiene al menos una flecha. */
function caminoEntre(
  flechas: readonly Flecha[],
  desde: IdEvento,
  hasta: IdEvento,
): readonly IdEvento[] | null {
  let caminos: readonly (readonly IdEvento[])[] = [[desde]];
  const pisados = new Set<IdEvento>();
  while (caminos.length > 0) {
    const alargados = caminos.flatMap((camino) =>
      flechas.flatMap(([antes, despues]) => (antes === camino.at(-1) ? [[...camino, despues]] : [])),
    );
    const llega = alargados.find((camino) => camino.at(-1) === hasta);
    if (llega !== undefined) return llega;
    caminos = alargados.filter((camino) => {
      const ultimo = camino.at(-1);
      if (ultimo === undefined || pisados.has(ultimo)) return false;
      pisados.add(ultimo);
      return true;
    });
  }
  return null;
}

/** El orden en que cada hilo hace las cosas (§8.9.1). */
function ordenDelPrograma(prueba: IdPrueba, valla: Valla): readonly Flecha[] {
  const vallas = conValla(prueba, valla);
  return HILOS.filter((hilo) => PRUEBAS[prueba].hilos[hilo].length > 1).flatMap((hilo): readonly Flecha[] =>
    vallas.includes(hilo)
      ? [
          [`${hilo}/primera`, `${hilo}/valla`],
          [`${hilo}/valla`, `${hilo}/segunda`],
        ]
      : [[`${hilo}/primera`, `${hilo}/segunda`]],
  );
}

/**
 * Los enlaces entre las dos vallas (§8.9.4). Con `seq_cst` van siempre una detrás de otra, y `antes` dice cuál fue la
 * primera. Con las dos clases hay enlace si un hilo ha leído, delante de su valla, lo que el otro escribió detrás de la suya:
 * es la pareja de `release` y `acquire` que se hace con vallas (§8.8).
 */
function enlaces(prueba: IdPrueba, valla: Valla, leido: Leido, antes: Hilo | null): readonly Flecha[] {
  if (!llegaAlOtro(valla) || conValla(prueba, valla).length < HILOS.length) return [];
  const { hilos } = PRUEBAS[prueba];
  return HILOS.flatMap((hilo): readonly Flecha[] => {
    const otro = hilo === 'uno' ? 'otro' : 'uno';
    const enFila = valla === 'gpu-sc' && antes === hilo;
    const [, detras] = hilos[hilo];
    const [delante] = hilos[otro];
    const leLlega =
      detras?.clase === 'escribe' &&
      delante?.clase === 'lee' &&
      delante.en === detras.en &&
      leido[`${otro}/primera`] === 'nuevo';
    return enFila || leLlega ? [[`${hilo}/valla`, `${otro}/valla`]] : [];
  });
}

/** Qué valla va antes que cuál, si es que alguna va. */
export const seEnlazan = (
  prueba: IdPrueba,
  valla: Valla,
  leido: Leido,
  antes: Hilo | null = null,
): readonly Flecha[] => enlaces(prueba, valla, leido, antes);

export interface Motivo {
  readonly regla: 'orden en cada variable' | 'causalidad';
  /** Cada uno va antes que el siguiente, y el último tenía que haber visto lo que dejó el primero, o al revés. */
  readonly camino: readonly IdEvento[];
}

/** La escritura de una variable. En estas pruebas a cada una se le escribe una vez. */
const quienEscribe = (accesos: readonly Puesto[], variable: Variable): Puesto | undefined =>
  accesos.find(({ acceso }) => acceso.clase === 'escribe' && acceso.en === variable);

/**
 * Los accesos a una misma variable no van hacia atrás (§8.10.5). Cada lectura va detrás de la escritura si ha visto lo
 * nuevo, y delante si ha visto lo viejo. Con el orden del programa, eso no puede dar una vuelta entera.
 */
function haciaAtras(prueba: IdPrueba, leido: Leido): Motivo | null {
  const accesos = accesosDe(prueba);
  for (const { id: escritura, hilo, acceso } of accesos.filter((uno) => uno.acceso.clase === 'escribe')) {
    const lecturas = accesos.filter(
      (uno) => uno.acceso.clase === 'lee' && uno.acceso.en === acceso.en && uno.hilo !== hilo,
    );
    const flechas: readonly Flecha[] = [
      ...lecturas.flatMap(({ id }): readonly Flecha[] =>
        leido[id] === 'nuevo' ? [[escritura, id]] : leido[id] === 'viejo' ? [[id, escritura]] : [],
      ),
      ...lecturas.flatMap(({ id }, i): readonly Flecha[] =>
        lecturas.slice(i + 1).map((otra) => [id, otra.id]),
      ),
    ];
    const vuelta = caminoEntre(flechas, escritura, escritura);
    if (vuelta !== null) return { regla: 'orden en cada variable', camino: vuelta.slice(0, -1) };
  }
  return null;
}

/**
 * Por qué no puede haber pasado eso, o `null` si puede. `antes` es el hilo cuya valla `seq_cst` fue la primera.
 *
 * La causalidad (§8.10.6) tiene dos mitades: no se puede leer lo viejo si la escritura iba antes, ni leer una escritura que
 * iba después.
 */
export function loImpide(
  prueba: IdPrueba,
  valla: Valla,
  leido: Leido,
  antes: Hilo | null = null,
): Motivo | null {
  const atras = haciaAtras(prueba, leido);
  if (atras !== null) return atras;
  const accesos = accesosDe(prueba);
  const flechas = [...ordenDelPrograma(prueba, valla), ...enlaces(prueba, valla, leido, antes)];
  for (const { id, acceso } of accesos) {
    const visto = leido[id];
    const escritura = quienEscribe(accesos, acceso.en)?.id;
    if (acceso.clase === 'escribe' || visto === undefined || escritura === undefined) continue;
    const camino =
      visto === 'viejo' ? caminoEntre(flechas, escritura, id) : caminoEntre(flechas, id, escritura);
    if (camino !== null) return { regla: 'causalidad', camino };
  }
  return null;
}

/** Si las reglas dejan que las lecturas hayan visto eso, vaya delante la valla que vaya. */
export function permite(prueba: IdPrueba, valla: Valla, leido: Leido): boolean {
  const ordenes = valla === 'gpu-sc' ? HILOS : [null];
  return ordenes.some((antes) => loImpide(prueba, valla, leido, antes) === null);
}
