/**
 * Abre lo que las páginas enseñan: la biblioteca, el contenido y la evidencia. Solo lo importan las
 * páginas, que se lo pasan a la interfaz.
 *
 * El contenido se lee aquí directamente de sus carpetas hasta que entre `abrirContenido()` (PR 14), que
 * además comprueba cada archivo y calcula qué enlaza con qué. Mientras tanto no hay conexiones ni
 * laboratorios: las fichas no dicen en qué otros sitios del libro aparece cada cosa.
 */
import { getCollection, render } from 'astro:content';
import type { Contenido, Evidencia, Libro } from '#aplicacion/libro/libro.ts';
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { IdCapitulo } from '#dominio/compartido/identificadores.ts';
import { indexarConexiones } from '#dominio/conexiones/conexiones.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import type { Mito } from '#dominio/mitos/mito.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';

/** El plan de los ocho volúmenes, en orden. */
export const plan: readonly PlanDeVolumen[] = Object.values(
  import.meta.glob<PlanDeVolumen>('/contenido/plan/volumen-*.ts', { eager: true, import: 'default' }),
).toSorted((a, b) => a.numero - b.numero);

const porId = <Id, T extends { readonly id: Id }>(modulos: Readonly<Record<string, T>>): ReadonlyMap<Id, T> =>
  new Map(Object.values(modulos).map((dato) => [dato.id, dato]));

async function seccionesEscritas(): Promise<ReadonlyMap<IdCapitulo, readonly Seccion[]>> {
  const capitulos = await getCollection('capitulos');
  return new Map(
    await Promise.all(
      capitulos.map(async (entrada) => {
        const { headings } = await render(entrada);
        const secciones = headings.flatMap(({ depth, slug, text }): readonly Seccion[] =>
          depth === 2 || depth === 3 ? [{ id: `${entrada.id}#${slug}`, titulo: text, nivel: depth }] : [],
        );
        return [entrada.id, secciones] as const;
      }),
    ),
  );
}

async function leerContenido(): Promise<Contenido> {
  return {
    plan,
    secciones: await seccionesEscritas(),
    terminos: porId(
      import.meta.glob<Termino>('/contenido/ontologia/*.ts', { eager: true, import: 'default' }),
    ),
    mitos: porId(import.meta.glob<Mito>('/contenido/mitos/*.ts', { eager: true, import: 'default' })),
    laminas: porId(
      import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', { eager: true, import: 'default' }),
    ),
    disecciones: porId(
      import.meta.glob<Diseccion>('/contenido/disecciones/*.ts', { eager: true, import: 'default' }),
    ),
    ecuaciones: porId(
      import.meta.glob<Ecuacion>('/contenido/ecuaciones/*.ts', { eager: true, import: 'default' }),
    ),
    secuencias: porId(
      import.meta.glob<Secuencia>('/contenido/secuencias/*.ts', { eager: true, import: 'default' }),
    ),
    laboratorios: new Map(),
    mesas: new Map(),
    incrustados: new Map(),
    conexiones: indexarConexiones([], []),
  };
}

/** Lee el disco en cada petición: al regenerar un resultado, el servidor de desarrollo ya ve el nuevo. */
export const evidencia: Evidencia = abrirEvidencia();
// Los capítulos de un libro de prueba nombran ejemplos que no existen: se dibujan con su hueco.
if (process.env['ESTRATOS_CAPITULOS'] === undefined) entregarEvidencia(evidencia);

let abierto: Promise<Libro> | undefined;

/** El libro de esta construcción. En desarrollo se lee en cada página, para ver al momento lo que cambia. */
export function abrirLibro(): Promise<Libro> {
  const leer = async (): Promise<Libro> => {
    const [biblioteca, contenido] = await Promise.all([abrirBiblioteca(), leerContenido()]);
    return { biblioteca, contenido };
  };
  if (import.meta.env.DEV) return leer();
  abierto ??= leer();
  return abierto;
}
