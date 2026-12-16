/**
 * Conexiones: todo lo que el libro nombra y cómo se relaciona.
 *
 * Cada capítulo, lámina, pieza, laboratorio, término, mito, hito y obra es un elemento. Quien escribe
 * declara cada conexión en una dirección («este capítulo cita esta obra»); el índice las recorre en
 * las dos, y por eso cualquier elemento puede responder a «¿dónde más apareces?».
 */

export const CLASES_DE_ELEMENTO = [
  'capitulo',
  'seccion',
  'termino',
  'lamina',
  'pieza',
  'laboratorio',
  'instrumento',
  'diseccion',
  'ecuacion',
  'secuencia',
  'mito',
  'rayosx',
  'ejemplo',
  'medicion',
  'prediccion',
  'ejercicio',
  'hito',
  'recurso',
  'carpeta',
  'hiperarista',
  'ruta',
] as const;
export type ClaseDeElemento = (typeof CLASES_DE_ELEMENTO)[number];

/** «termino:linea-de-cache», «pieza:lam-cpu#l1d», «seccion:jerarquia-de-memoria#tres-fallos». */
export type Elemento = `${ClaseDeElemento}:${string}`;

/** Por qué dos elementos están unidos. Se lee de `desde` a `hacia`. */
export const MOTIVOS = [
  'contiene',
  'explica',
  'menciona',
  'cita',
  'muestra',
  'refuta',
  'narra',
  'requiere',
  'dialoga',
  'abre',
  'ejecuta',
] as const;
export type Motivo = (typeof MOTIVOS)[number];

export interface Conexion {
  readonly desde: Elemento;
  readonly hacia: Elemento;
  readonly motivo: Motivo;
}

export interface IndiceDeConexiones {
  readonly elementos: ReadonlySet<Elemento>;
  readonly salen: (elemento: Elemento) => readonly Conexion[];
  readonly llegan: (elemento: Elemento) => readonly Conexion[];
}

export function claseDe(elemento: Elemento): ClaseDeElemento {
  const clase = CLASES_DE_ELEMENTO.find((candidata) => elemento.startsWith(`${candidata}:`));
  if (clase === undefined) throw new RangeError(`Elemento de clase desconocida: ${elemento}`);
  return clase;
}

function agrupar(
  conexiones: readonly Conexion[],
  extremo: 'desde' | 'hacia',
): ReadonlyMap<Elemento, readonly Conexion[]> {
  const grupos = new Map<Elemento, Conexion[]>();
  for (const conexion of conexiones) {
    const grupo = grupos.get(conexion[extremo]);
    if (grupo === undefined) grupos.set(conexion[extremo], [conexion]);
    else grupo.push(conexion);
  }
  return grupos;
}

/** Prepara la consulta en los dos sentidos. Una conexión declarada varias veces cuenta una sola. */
export function indexarConexiones(
  elementos: Iterable<Elemento>,
  conexiones: readonly Conexion[],
): IndiceDeConexiones {
  const unicas = new Map(
    conexiones.map((conexion) => [
      JSON.stringify([conexion.desde, conexion.motivo, conexion.hacia]),
      conexion,
    ]),
  );
  const salidas = agrupar([...unicas.values()], 'desde');
  const llegadas = agrupar([...unicas.values()], 'hacia');
  return {
    elementos: new Set(elementos),
    salen: (elemento) => salidas.get(elemento) ?? [],
    llegan: (elemento) => llegadas.get(elemento) ?? [],
  };
}

/** Conexiones con un extremo que no existe: enlaces rotos, detectados antes de que nadie los pulse. */
export function conexionesRotas(
  indice: IndiceDeConexiones,
  conexiones: readonly Conexion[],
): readonly Conexion[] {
  return conexiones.filter(
    (conexion) => !indice.elementos.has(conexion.desde) || !indice.elementos.has(conexion.hacia),
  );
}

/** Todo lo que está unido a un elemento, lo haya declarado él o el otro. */
export function vecinosDe(indice: IndiceDeConexiones, elemento: Elemento): ReadonlySet<Elemento> {
  return new Set([
    ...indice.salen(elemento).map((conexion) => conexion.hacia),
    ...indice.llegan(elemento).map((conexion) => conexion.desde),
  ]);
}

export interface Afinidad {
  readonly elemento: Elemento;
  /** Con cuántos de los puentes está unido. */
  readonly comparten: number;
}

/**
 * Elementos unidos a alguno de los puentes, de más a menos puentes en común. A igual número, orden
 * alfabético: el mismo libro da siempre la misma página.
 */
export function unidosPor(
  indice: IndiceDeConexiones,
  puentes: Iterable<Elemento>,
  salvo: Elemento,
): readonly Afinidad[] {
  const cuentas = new Map<Elemento, number>();
  for (const puente of new Set(puentes)) {
    for (const vecino of vecinosDe(indice, puente)) {
      if (vecino !== salvo) cuentas.set(vecino, (cuentas.get(vecino) ?? 0) + 1);
    }
  }
  return [...cuentas]
    .map(([elemento, comparten]) => ({ elemento, comparten }))
    .sort((a, b) => b.comparten - a.comparten || (a.elemento < b.elemento ? -1 : 1));
}

/** Elementos que comparten con este los términos que nombra o las obras que cita. */
export function relacionados(indice: IndiceDeConexiones, elemento: Elemento): readonly Afinidad[] {
  const puentes = indice
    .salen(elemento)
    .map((conexion) => conexion.hacia)
    .filter((destino) => claseDe(destino) === 'termino' || claseDe(destino) === 'recurso');
  return unidosPor(indice, puentes, elemento);
}
