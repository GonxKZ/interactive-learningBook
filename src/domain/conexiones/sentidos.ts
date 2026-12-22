/**
 * Los dos sentidos en los que se lee el libro.
 *
 * Hacia arriba se sigue la historia: qué no se podía hacer, quién lo resolvió y qué problema trajo la
 * solución. Hacia abajo se abre lo que hoy escribimos hasta ver sus instrucciones y sus bytes. El lector
 * cambia de sentido en cualquier apartado, así que desde cada uno tiene que haber camino en los dos.
 */
import type { IdSeccion } from '../compartido/identificadores.ts';
import { claseDe, unidosPor } from './conexiones.ts';
import type { ClaseDeElemento, Elemento, IndiceDeConexiones } from './conexiones.ts';

export const SENTIDOS = ['ascendente', 'descendente'] as const;
export type Sentido = (typeof SENTIDOS)[number];

/** Un apartado de un capítulo: el punto de lectura más pequeño que se puede enlazar. */
export interface Seccion {
  readonly id: IdSeccion;
  readonly titulo: string;
  readonly nivel: 2 | 3;
}

/** A dónde lleva cada clase de elemento. `null` si por sí sola no lleva a ninguno de los dos sitios. */
const SENTIDO_DE: Readonly<Record<ClaseDeElemento, Sentido | null>> = {
  hito: 'ascendente',
  hiperarista: 'ascendente',
  ruta: 'ascendente',
  mito: 'ascendente',
  recurso: 'ascendente',
  rayosx: 'descendente',
  diseccion: 'descendente',
  ejemplo: 'descendente',
  medicion: 'descendente',
  laboratorio: 'descendente',
  instrumento: 'descendente',
  lamina: 'descendente',
  pieza: 'descendente',
  ecuacion: 'descendente',
  secuencia: 'descendente',
  capitulo: null,
  seccion: null,
  termino: null,
  carpeta: null,
  prediccion: null,
  ejercicio: null,
};

export function sentidoDe(elemento: Elemento): Sentido | null {
  return SENTIDO_DE[claseDe(elemento)];
}

/**
 * Lo que enlazan un capítulo y todos sus apartados, en el orden en que aparece. Los apartados de otro
 * capítulo que este enlaza no son suyos: lo que salga de ellos es de aquel.
 */
function destinosDelCapitulo(indice: IndiceDeConexiones, seccion: IdSeccion): ReadonlySet<Elemento> {
  const nombre = seccion.slice(0, seccion.indexOf('#'));
  const suyos = indice.salen(`capitulo:${nombre}`).map((conexion) => conexion.hacia);
  const apartados = suyos.filter((destino) => destino.startsWith(`seccion:${nombre}#`));
  return new Set([
    ...suyos,
    ...apartados.flatMap((apartado) => indice.salen(apartado).map((conexion) => conexion.hacia)),
  ]);
}

export interface Salidas {
  /** Lo que enlaza el propio apartado, en el orden en que lo hace. */
  readonly propias: readonly Elemento[];
  /** Lo que enlaza el resto de su capítulo. */
  readonly delCapitulo: readonly Elemento[];
  /** Lo que trata de los mismos términos en el resto del libro, de más a menos en común. */
  readonly cercanas: readonly Elemento[];
}

/** Por dónde se puede seguir desde un apartado, en un sentido. De cada cosa se habla una sola vez. */
export function salidasDe(indice: IndiceDeConexiones, seccion: IdSeccion, sentido: Sentido): Salidas {
  const aqui: Elemento = `seccion:${seccion}`;
  const propias = new Set(indice.salen(aqui).map((conexion) => conexion.hacia));
  const delCapitulo = destinosDelCapitulo(indice, seccion);
  const terminos = [...propias].filter((destino) => claseDe(destino) === 'termino');
  const llevaAlli = (destino: Elemento): boolean => sentidoDe(destino) === sentido;
  return {
    propias: [...propias].filter(llevaAlli),
    delCapitulo: [...delCapitulo].filter((destino) => llevaAlli(destino) && !propias.has(destino)),
    cercanas: unidosPor(indice, terminos, aqui)
      .map((afin) => afin.elemento)
      .filter((otro) => llevaAlli(otro) && !propias.has(otro) && !delCapitulo.has(otro)),
  };
}

export interface CalleSinSalida {
  readonly seccion: IdSeccion;
  readonly sentido: Sentido;
}

/**
 * Apartados desde los que no se puede seguir en alguno de los dos sentidos. Que algo lejano comparta una
 * palabra no cuenta: «byte» sale en medio libro, y llevar de ahí a una lámina cualquiera no ayuda a nadie.
 */
export function seccionesSinSalida(
  indice: IndiceDeConexiones,
  secciones: readonly Seccion[],
): readonly CalleSinSalida[] {
  return secciones.flatMap(({ id }) =>
    SENTIDOS.filter((sentido) => {
      const { propias, delCapitulo } = salidasDe(indice, id, sentido);
      return propias.length === 0 && delCapitulo.length === 0;
    }).map((sentido) => ({ seccion: id, sentido })),
  );
}
