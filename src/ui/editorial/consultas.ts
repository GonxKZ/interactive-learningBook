/** Preguntas al libro que se repiten en varias fichas. */
import type { Libro } from '#aplicacion/libro/libro.ts';
import type { IdCapitulo, IdTermino } from '#dominio/compartido/identificadores.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { capitulosDe, numerar } from '#dominio/curriculo/capitulo.ts';
import type { Numeracion, PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

const numeraciones = new WeakMap<readonly PlanDeVolumen[], ReadonlyMap<IdCapitulo, Numeracion>>();

/** «2·15» para cada capítulo. Se calcula una vez por plan: un capítulo enlaza muchos otros. */
export function numeracionDe(plan: readonly PlanDeVolumen[]): ReadonlyMap<IdCapitulo, Numeracion> {
  const conocida = numeraciones.get(plan);
  if (conocida !== undefined) return conocida;
  const nueva = numerar(plan);
  numeraciones.set(plan, nueva);
  return nueva;
}

/**
 * Cómo se llama cada término, para el marcado de los datos. De uno que otro capítulo aún no ha escrito
 * solo se sabe su identificador. Uno que no está ni en el plan es un error de los datos.
 */
export function nombrador({ contenido }: Libro): (id: IdTermino) => string {
  return (id) => {
    const nombre = contenido.terminos.get(id)?.nombre;
    if (nombre !== undefined) return nombre;
    if (responsableDe(contenido.plan, 'terminos', id) !== null) return id.replaceAll('-', ' ');
    throw new Error(`Los datos enlazan con «${id}», que no es ningún término.`);
  };
}

/** El capítulo que declara en el plan que se encarga de algo. Cada cosa tiene uno, o ninguno todavía. */
export function responsableDe(
  plan: readonly PlanDeVolumen[],
  campo: 'terminos' | 'hitos',
  id: string,
): PlanDeCapitulo | null {
  return capitulosDe(plan).find((capitulo) => capitulo[campo].some((uno) => uno === id)) ?? null;
}

/** Lugar del capítulo en el orden de lectura de todo el libro, desde cero. */
export function posicionDe(plan: readonly PlanDeVolumen[], capitulo: IdCapitulo): number | null {
  const posicion = capitulosDe(plan).findIndex(({ id }) => id === capitulo);
  return posicion === -1 ? null : posicion;
}

const capituloDe = (elemento: Elemento): IdCapitulo => {
  const nombre = elemento.slice(elemento.indexOf(':') + 1);
  const almohadilla = nombre.indexOf('#');
  return almohadilla === -1 ? nombre : nombre.slice(0, almohadilla);
};

/**
 * Los capítulos y apartados que enlazan con un elemento, en orden de lectura y sin repetir. Una obra
 * aparece además en los capítulos que la tienen entre sus fuentes o sus lecturas, y un hito en el que lo
 * narra. Si ya figura un apartado de un capítulo, el capítulo entero sobra.
 */
export function apariciones({ contenido }: Libro, elemento: Elemento): readonly Elemento[] {
  const capitulos = capitulosDe(contenido.plan);
  const delPlan = capitulos
    .filter((capitulo) => {
      if (claseDe(elemento) === 'recurso') {
        const id = elemento.slice('recurso:'.length);
        return capitulo.fuentes.includes(id) || capitulo.lecturas.includes(id);
      }
      return claseDe(elemento) === 'hito' && capitulo.hitos.some((hito) => `hito:${hito}` === elemento);
    })
    .map(({ id }): Elemento => `capitulo:${id}`);
  const enlazan = contenido.conexiones
    .llegan(elemento)
    .map(({ desde }) => desde)
    .filter((desde) => claseDe(desde) === 'seccion' || claseDe(desde) === 'capitulo');
  const todos = [...new Set([...delPlan, ...enlazan])];
  const conApartado = new Set(todos.filter((uno) => claseDe(uno) === 'seccion').map(capituloDe));
  const orden = new Map(capitulos.map(({ id }, posicion) => [id, posicion]));
  const apartado = (uno: Elemento): number => {
    if (claseDe(uno) === 'capitulo') return -1;
    const id = uno.slice('seccion:'.length);
    return (contenido.secciones.get(capituloDe(uno)) ?? []).findIndex((seccion) => seccion.id === id);
  };
  return todos
    .filter((uno) => claseDe(uno) === 'seccion' || !conApartado.has(capituloDe(uno)))
    .sort(
      (a, b) =>
        (orden.get(capituloDe(a)) ?? Infinity) - (orden.get(capituloDe(b)) ?? Infinity) ||
        apartado(a) - apartado(b),
    );
}
