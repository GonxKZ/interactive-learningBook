/**
 * Lo que ya se sabe de cada capítulo desde la última vez que se comprobó el libro.
 *
 * Analizarlos todos son dos minutos de procesador, y entre una comprobación y la siguiente cambian uno o dos. Lo demás
 * se lee del disco. La clave es el texto del capítulo y el programa que lo analiza: no hay nada que borrar a mano.
 */
import { basename, join } from 'node:path';
import type { Analizador } from '#infra/contenido/contenido.ts';
import { leerPrograma, RAIZ_DEL_PROGRAMA } from '#infra/recuerdo/programa.ts';
import { abrirRecuerdo } from '#infra/recuerdo/recuerdo.ts';
import type { ArbolDeCapitulo, Arbolador } from './arbol.ts';

export interface Memoria {
  /** Lee un capítulo, o recuerda lo que leyó. */
  readonly lectura: (analizar: Analizador) => Analizador;
  /** Lo mismo con el árbol que dibuja su página. */
  readonly arbol: (arbolar: Arbolador) => Arbolador;
}

type Lectura = Awaited<ReturnType<Analizador>>;

/** Lo guardado ya lleva la huella del programa que lo escribió: aquí basta con saber que es una cosa y no la otra. */
const esLectura = (valor: unknown): valor is Lectura =>
  typeof valor === 'object' && valor !== null && 'legible' in valor && 'apariciones' in valor;
const esArbol = (valor: unknown): valor is ArbolDeCapitulo =>
  typeof valor === 'object' && valor !== null && 'arbol' in valor && 'tropiezo' in valor;

/** Varias copias del proyecto pueden compartir la carpeta: se dice en ESTRATOS_CACHE. */
export const carpetaDeLaMemoria = (proyecto: string, comun = process.env['ESTRATOS_CACHE']): string =>
  comun === undefined || comun === '' ? join(proyecto, '.cache', 'contenido') : comun;

export async function abrirMemoria(carpeta: string): Promise<Memoria> {
  const [lector, arbolador] = await Promise.all([
    leerPrograma(RAIZ_DEL_PROGRAMA, ['herramientas/contenido/hilo.ts']),
    leerPrograma(RAIZ_DEL_PROGRAMA, ['herramientas/contenido/arbol.ts']),
  ]);
  const lecturas = abrirRecuerdo({ carpeta: join(carpeta, 'lecturas'), programa: lector });
  const arboles = abrirRecuerdo({ carpeta: join(carpeta, 'arboles'), programa: arbolador });
  return {
    lectura: (analizar) => (id, fuente) =>
      lecturas.recordar({ de: id, texto: fuente, vale: esLectura, calcular: () => analizar(id, fuente) }),
    arbol: (arbolar) => (archivo, fuente) =>
      arboles.recordar({
        de: basename(archivo, '.mdx'),
        texto: fuente,
        vale: esArbol,
        delTexto: ({ tropiezo }) => tropiezo?.delTexto ?? true,
        calcular: () => arbolar(archivo, fuente),
      }),
  };
}
