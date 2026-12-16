/**
 * Lo que comprueba cada componente editorial al construirse. Cada función anota en el alcance lo que
 * encuentra mal, para que la página se detenga con todos los errores a la vez, y devuelve lo que el
 * componente necesita para dibujarse.
 *
 * Están aquí, fuera de los `.astro`, para probarlas sin construir nada.
 */
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import { CATEGORIAS_EPISTEMICAS, esCategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { esperado } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import { numeracionDe, posicionDe, responsableDe } from './consultas.ts';

type Anotador = (atributo: string, valor: string, problema: string, que: string) => void;

const anotador =
  (alcance: Alcance, componente: string): Anotador =>
  (atributo, valor, problema, que) => {
    alcance.anotar({ componente, atributo, valor, problema, esperado: que });
  };

/** «el capítulo 2·15, «Cuatro preguntas sobre un nombre»». */
function nombreDelCapitulo(alcance: Alcance, capitulo: string, titulo: string): string {
  const etiqueta = numeracionDe(alcance.libro.contenido.plan).get(capitulo)?.etiqueta ?? '?';
  return `el capítulo ${etiqueta}, «${titulo}»`;
}

/** `<T>`: el término existe y, si se construye más adelante, se adelanta la primera vez. */
export function usarTermino(alcance: Alcance, id: string, adelanto: string | undefined): void {
  const anotar = anotador(alcance, 'T');
  const { plan, terminos } = alcance.libro.contenido;
  if (!terminos.has(id)) {
    anotar(
      'id',
      id,
      `no hay ningún término «${id}»`,
      esperado('el identificador de un término', id, terminos.keys()),
    );
    return;
  }
  if (adelanto !== undefined) {
    if (adelanto.trim() === '') {
      anotar(
        'adelanto',
        adelanto,
        'el adelanto está vacío',
        'Se esperaba lo imprescindible para seguir leyendo, en pocas palabras.',
      );
    } else if (!alcance.adelantos.has(id)) {
      alcance.adelantos.set(id, adelanto.trim());
    }
    return;
  }
  if (alcance.capitulo === null || alcance.adelantos.has(id)) return;
  const responsable = responsableDe(plan, 'terminos', id);
  const aqui = posicionDe(plan, alcance.capitulo);
  const alli = responsable === null ? null : posicionDe(plan, responsable.id);
  if (responsable !== null && aqui !== null && alli !== null && alli > aqui) {
    anotar(
      'id',
      id,
      `se construye más adelante, en ${nombreDelCapitulo(alcance, responsable.id, responsable.titulo)}, y aquí no se adelanta`,
      'Se esperaba un `adelanto` con lo imprescindible la primera vez que aparece en el capítulo.',
    );
  }
}

/** `<Define>`: una sola vez por página y en el capítulo que el plan hace responsable del término. */
export function construirTermino(alcance: Alcance, id: string): void {
  const anotar = anotador(alcance, 'Define');
  const { plan, terminos } = alcance.libro.contenido;
  if (!terminos.has(id)) {
    anotar(
      'id',
      id,
      `no hay ningún término «${id}»`,
      esperado('el identificador de un término', id, terminos.keys()),
    );
    return;
  }
  if (alcance.definidos.has(id)) {
    anotar(
      'id',
      id,
      'se define dos veces en la misma página',
      'Se esperaba una sola definición; el resto de las veces, <T>.',
    );
  }
  alcance.definidos.add(id);
  if (alcance.capitulo === null) return;
  const responsable = responsableDe(plan, 'terminos', id);
  if (responsable === null) {
    anotar(
      'id',
      id,
      'ningún capítulo del plan se encarga de este término',
      `Se esperaba «${id}» en la lista \`terminos\` del plan de este capítulo.`,
    );
  } else if (responsable.id !== alcance.capitulo) {
    anotar(
      'id',
      id,
      `lo construye ${nombreDelCapitulo(alcance, responsable.id, responsable.titulo)}, no este`,
      `Se esperaba <T id="${id}"> para usarlo aquí, o pasar el término a este capítulo en el plan.`,
    );
  }
}

/** `<F>`: una obra que se puede citar y el lugar exacto. Devuelve la obra, o `null` si no vale. */
export function citarObra(alcance: Alcance, id: string, en: string): Recurso | null {
  const anotar = anotador(alcance, 'F');
  const { recursos } = alcance.libro.biblioteca;
  const recurso = recursos.get(id) ?? null;
  if (recurso === null) {
    anotar(
      'id',
      id,
      `no hay ninguna obra «${id}» en la biblioteca`,
      esperado('el identificador de una obra del catálogo', id, recursos.keys()),
    );
  } else if (recurso.acceso === 'documento-de-origen') {
    anotar(
      'id',
      id,
      'es un documento de origen del proyecto, que no se publica ni se cita',
      'Se esperaba una obra de la biblioteca que se pueda citar.',
    );
  } else {
    alcance.incluir(`recurso:${id}`);
  }
  if (en.trim() === '') {
    anotar(
      'en',
      en,
      'no dice en qué lugar de la obra',
      'Se esperaba el lugar exacto: «§6.2.4», «pág. 37», «cap. 3».',
    );
  }
  return recurso?.acceso === 'documento-de-origen' ? null : recurso;
}

/** `<Hito>`: el hito existe y la página lleva su ficha. */
export function mencionarHito(alcance: Alcance, id: string): Hito | null {
  const { hitos } = alcance.libro.biblioteca.hipergrafo;
  const hito = hitos.find((uno) => uno.id === id) ?? null;
  if (hito === null) {
    anotador(alcance, 'Hito')(
      'id',
      id,
      `no hay ningún hito «${id}»`,
      esperado(
        'el identificador de un hito, como «ms-1960-algol60-bnf-blocks»',
        id,
        hitos.map((uno) => uno.id),
      ),
    );
  } else {
    alcance.incluir(`hito:${id}`);
  }
  return hito;
}

export interface EnlaceACapitulo {
  readonly destino: Elemento;
  readonly titulo: string;
  /** «2·15», o «?» si el capítulo no existe. */
  readonly etiqueta: string;
  /** Si ya tiene texto: a un capítulo sin escribir no se enlaza. */
  readonly escrito: boolean;
}

/** `<C>`: el capítulo existe y, si se nombra un apartado, también. */
export function enlazarCapitulo(alcance: Alcance, id: string, a: string | undefined): EnlaceACapitulo {
  const anotar = anotador(alcance, 'C');
  const { plan, secciones } = alcance.libro.contenido;
  const capitulos = capitulosDe(plan);
  const capitulo = capitulos.find((uno) => uno.id === id);
  const apartados = secciones.get(id);
  if (capitulo === undefined) {
    anotar(
      'id',
      id,
      `no hay ningún capítulo «${id}» en el plan`,
      esperado(
        'el nombre de un capítulo del plan',
        id,
        capitulos.map((uno) => uno.id),
      ),
    );
  }
  if (a?.startsWith('#') === true) {
    anotar('a', a, 'el apartado se escribe sin almohadilla', `Se esperaba a="${a.slice(1)}".`);
  } else if (
    a !== undefined &&
    apartados !== undefined &&
    !apartados.some((uno) => uno.id === `${id}#${a}`)
  ) {
    anotar(
      'a',
      a,
      `el capítulo «${id}» no tiene ningún apartado «${a}»`,
      esperado(
        'uno de sus apartados',
        a,
        apartados.map((uno) => uno.id.slice(id.length + 1)),
      ),
    );
  }
  return {
    destino: a === undefined ? `capitulo:${id}` : `seccion:${id}#${a.replace(/^#/u, '')}`,
    titulo: capitulo?.titulo ?? id,
    etiqueta: numeracionDe(plan).get(id)?.etiqueta ?? '?',
    escrito: capitulo !== undefined && apartados !== undefined,
  };
}

/** `<Epi>`: una de las cinco clases de afirmación. La página lleva la explicación de las que usa. */
export function clasificar(alcance: Alcance, c: string): CategoriaEpistemica | null {
  if (esCategoriaEpistemica(c)) {
    alcance.categorias.add(c);
    return c;
  }
  anotador(alcance, 'Epi')(
    'c',
    c,
    `no hay ninguna clase de afirmación «${c}»`,
    esperado(
      'una de estas: norma, implementacion, abi, observacion o ilustracion',
      c,
      CATEGORIAS_EPISTEMICAS,
    ),
  );
  return null;
}

/** `<Desarrolla>`: un tema del plan del capítulo en el que está. */
export function reclamarTema(alcance: Alcance, tema: string): void {
  const anotar = anotador(alcance, 'Desarrolla');
  const capitulo =
    alcance.capitulo === null
      ? undefined
      : capitulosDe(alcance.libro.contenido.plan).find(({ id }) => id === alcance.capitulo);
  if (capitulo === undefined) {
    anotar(
      'tema',
      tema,
      'solo tiene sentido en el texto de un capítulo del plan',
      'Se esperaba dentro de un capítulo.',
    );
  } else if (!capitulo.temas.some(({ id }) => id === tema)) {
    anotar(
      'tema',
      tema,
      `el plan de «${capitulo.id}» no tiene ningún tema «${tema}»`,
      esperado(
        'uno de los temas de su plan',
        tema,
        capitulo.temas.map(({ id }) => id),
      ),
    );
  }
}
