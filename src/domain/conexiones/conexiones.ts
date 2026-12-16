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
  'mito',
  'rayosx',
  'ejemplo',
  'hito',
  'recurso',
  'hiperarista',
  'ruta',
] as const;
export type ClaseDeElemento = (typeof CLASES_DE_ELEMENTO)[number];

/** «termino:linea-de-cache», «pieza:lam-cpu#nucleo/l1d», «seccion:v1-c12#tres-fallos». */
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
    conexiones.map((conexion) => [`${conexion.desde} ${conexion.motivo} ${conexion.hacia}`, conexion]),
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

/** Elementos que nombran los mismos términos o citan las mismas obras, de más a menos coincidencias. */
export function relacionados(
  indice: IndiceDeConexiones,
  elemento: Elemento,
): readonly { readonly elemento: Elemento; readonly comparten: number }[] {
  const puentes = new Set(
    indice
      .salen(elemento)
      .map((conexion) => conexion.hacia)
      .filter((destino) => claseDe(destino) === 'termino' || claseDe(destino) === 'recurso'),
  );
  const cuentas = new Map<Elemento, number>();
  for (const puente of puentes) {
    for (const origen of new Set(indice.llegan(puente).map((conexion) => conexion.desde))) {
      if (origen !== elemento) cuentas.set(origen, (cuentas.get(origen) ?? 0) + 1);
    }
  }
  return [...cuentas]
    .map(([otro, comparten]) => ({ elemento: otro, comparten }))
    .sort((a, b) => b.comparten - a.comparten || a.elemento.localeCompare(b.elemento));
}
