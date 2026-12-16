/**
 * Dónde vive cada cosa en el sitio. Todo enlace del libro sale de aquí: si una página cambia de lugar,
 * se cambia una línea. Las direcciones no llevan números de capítulo, porque pueden cambiar.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';

/** Lo que va incrustado en un capítulo y no tiene página propia: «prediccion:tlb/cuantos-viajes». */
const INCRUSTADOS = ['ejemplo', 'medicion', 'prediccion', 'ejercicio'] as const;

/** Carpeta del sitio en la que cada clase tiene una página por elemento. */
const CARPETA_DE: Readonly<Record<ClaseDeElemento, string>> = {
  capitulo: 'libro',
  seccion: 'libro',
  ejemplo: 'libro',
  medicion: 'libro',
  prediccion: 'libro',
  ejercicio: 'libro',
  termino: 'glosario',
  lamina: 'laminas',
  pieza: 'laminas',
  diseccion: 'laminas',
  ecuacion: 'formulas',
  secuencia: 'secuencias',
  rayosx: 'rayos-x',
  laboratorio: 'laboratorios',
  instrumento: 'laboratorios',
  mito: 'mitos',
  hito: 'historia',
  hiperarista: 'historia/temas',
  ruta: 'rutas',
  recurso: 'biblioteca',
  carpeta: 'biblioteca/carpetas',
};

const nombreDe = (elemento: Elemento): string => elemento.slice(claseDe(elemento).length + 1);

/** Identificador HTML del punto exacto de la página en el que está un elemento, o `null` si es la página. */
export function anclaDe(elemento: Elemento): string | null {
  const clase = claseDe(elemento);
  const nombre = nombreDe(elemento);
  if (INCRUSTADOS.some((incrustada) => incrustada === clase)) {
    return `${clase}-${nombre.slice(nombre.indexOf('/') + 1)}`;
  }
  const almohadilla = nombre.indexOf('#');
  return almohadilla === -1 ? null : nombre.slice(almohadilla + 1);
}

/** Dirección de un elemento dentro del sitio. `raiz` es la carpeta en la que se publica. */
export function direccionDe(elemento: Elemento, raiz = '/'): string {
  const [pagina = ''] = nombreDe(elemento).split(/[#/]/u);
  const ancla = anclaDe(elemento);
  return `${raiz}${CARPETA_DE[claseDe(elemento)]}/${pagina}/${ancla === null ? '' : `#${ancla}`}`;
}
