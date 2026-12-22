/**
 * Lo que comprueba cada componente editorial al construirse. Cada función anota en el alcance lo que
 * encuentra mal, para que la página se detenga con todos los errores a la vez, y devuelve lo que el
 * componente necesita para dibujarse.
 *
 * Están aquí, fuera de los `.astro`, para probarlas sin construir nada.
 */
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import { CATEGORIAS_EPISTEMICAS, esCategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import { defectosDeTabla, papelesDe } from '#dominio/explicaciones/tabla.ts';
import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { esperado } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import { numeracionDe, posicionDe, responsableDe } from './consultas.ts';
import { leerTabla } from './papeles.ts';
import type { Pieza } from './piezas.ts';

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

/** Lo construye otro capítulo del plan que aún no ha escrito su ficha. No es un error: se está escribiendo. */
function terminoPendiente(alcance: Alcance, id: string): boolean {
  const { plan, terminos } = alcance.libro.contenido;
  const responsable = responsableDe(plan, 'terminos', id);
  return !terminos.has(id) && responsable !== null && responsable.id !== alcance.capitulo;
}

/**
 * `<T>`: el término tiene ficha, o la tendrá porque el plan se lo asigna a otro capítulo, y si se
 * construye más adelante se adelanta la primera vez.
 */
export function usarTermino(alcance: Alcance, id: string, adelanto: string | undefined): void {
  const anotar = anotador(alcance, 'T');
  const { plan, terminos } = alcance.libro.contenido;
  if (!terminos.has(id) && !terminoPendiente(alcance, id)) {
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

/** Lo que `<Predice>` sabe de sí misma después de dibujar su contenido. */
export interface Prediccion {
  readonly id: string;
  readonly ejemplo?: string | undefined;
  readonly paso?: string | undefined;
  readonly piezas: readonly Pieza[];
  /** Texto escrito fuera de las opciones y de la respuesta. */
  readonly sobra: string;
  /** Qué opción acierta; `null` si depende de una salida que no se tiene. */
  readonly aciertos: readonly boolean[] | null;
  /** Lo que escribió el programa, para enseñarlo junto a lo que esperaban las opciones. */
  readonly salida: string | null;
}

/** Lo más largo que se enseña de una salida dentro de un error. */
const LARGO_DE_MUESTRA = 300;

/** Una salida en una sola línea, con «⏎» donde cambia de línea. */
function muestra(salida: string): string {
  const enLinea = salida.trimEnd().replaceAll('\n', ' ⏎ ');
  return enLinea.length <= LARGO_DE_MUESTRA ? enLinea : `${enLinea.slice(0, LARGO_DE_MUESTRA)}…`;
}

/** `<Predice>`: un id único en la página, al menos dos opciones, una respuesta y alguna opción que acierta. */
export function comprobarPrediccion(alcance: Alcance, prediccion: Prediccion): void {
  const { id, ejemplo, paso, piezas, sobra, aciertos, salida } = prediccion;
  const anotar = (problema: string, que: string) => {
    anotador(alcance, 'Predice')('id', id, problema, que);
  };
  if (!alcance.estrenar(`prediccion:${id}`)) {
    anotar(
      'ya hay otra predicción con ese id en la página',
      'Se esperaba un id distinto para cada una: con él se recuerda lo que contestó el lector.',
    );
    return;
  }
  const opciones = piezas.filter((pieza) => pieza.clase === 'opcion');
  const respuestas = piezas.length - opciones.length;
  if (opciones.length < 2) {
    anotar(
      `tiene ${opciones.length} ${opciones.length === 1 ? 'opción' : 'opciones'}`,
      'Se esperaban al menos dos <Opcion>.',
    );
  }
  if (respuestas === 0) {
    anotar('no tiene <Respuesta>', 'Se esperaba una <Respuesta> después de las opciones.');
  } else if (respuestas > 1) {
    anotar(`tiene ${respuestas} <Respuesta>`, 'Se esperaba una sola, después de las opciones.');
  }
  for (const { contenido } of opciones) {
    if (/<(a|button|input|select|textarea|details)\b/iu.test(contenido)) {
      const leido = contenido
        .replace(/<[^>]*>/gu, '')
        .replace(/\s+/gu, ' ')
        .trim();
      anotar(
        `la opción «${leido}» lleva un enlace o un botón`,
        'Se esperaba solo texto: cada opción ya es un botón.',
      );
    }
  }
  if (sobra !== '') {
    anotar(
      `hay texto fuera de las opciones y de la respuesta: «${sobra}»`,
      'Se esperaba todo dentro de una <Opcion> o de la <Respuesta>.',
    );
  }
  const conSalida = opciones.some((opcion) => opcion.salida !== undefined);
  if (conSalida && ejemplo === undefined) {
    anotar(
      'una opción lleva salida, pero la predicción no dice de qué programa',
      'Se esperaban ejemplo y paso en <Predice>.',
    );
  } else if ((ejemplo === undefined) !== (paso === undefined)) {
    anotar(
      ejemplo === undefined ? 'dice el paso, pero no el ejemplo' : 'dice el ejemplo, pero no el paso',
      'Se esperaban los dos, ejemplo y paso.',
    );
  } else if (aciertos !== null && !aciertos.includes(true)) {
    if (conSalida && ejemplo !== undefined && paso !== undefined) {
      const esperadas = opciones.flatMap((opcion) =>
        opcion.salida === undefined ? [] : [`«${muestra(opcion.salida)}»`],
      );
      anotar(
        `ninguna opción acierta. Esperan ${esperadas.join(', ')}, y el paso «${paso}» de «${ejemplo}» ${salida === null || salida === '' ? 'no escribió nada' : `escribió «${muestra(salida)}»`}`,
        'Se esperaba en una opción una salida copiada de lo que escribe el programa.',
      );
    } else {
      anotar('ninguna opción lleva correcta', 'Se esperaba correcta en la opción que acierta.');
    }
  } else if (aciertos !== null) {
    const queAparecen = opciones.flatMap(({ salida: esperada }, lugar) =>
      esperada !== undefined && aciertos[lugar] === true ? [`«${muestra(esperada)}»`] : [],
    );
    if (queAparecen.length > 1) {
      anotar(
        `aciertan ${queAparecen.length} opciones, porque en lo que escribió el programa aparecen ${queAparecen.join(' y ')}`,
        'Se esperaba una sola. Quítale salida a la que es falsa: sin ella, no acierta.',
      );
    }
  }
}

/**
 * Lo que escribió un paso de un ejemplo, según los resultados guardados: la salida normal y detrás la de
 * errores, que es por donde hablan los detectores de memoria. Son las dos que enseña `<Salida>`. Sin
 * resultados en la página, `null`: no se sabe, y no es un error. Un ejemplo o un paso que no existen, sí.
 */
export async function salidaDelPaso(
  alcance: Alcance,
  ejemplo: IdEjemplo,
  paso: string,
): Promise<string | null> {
  if (alcance.evidencia === null) return null;
  const comprobado = await alcance.evidencia.ejemplo(ejemplo).catch(() => null);
  if (comprobado === null) {
    anotador(alcance, 'Predice')(
      'ejemplo',
      ejemplo,
      'no hay resultados guardados de este ejemplo',
      'Se esperaba un ejemplo de ejemplos/ que se haya ejecutado con pnpm ejemplos.',
    );
    return null;
  }
  const { pasos } = comprobado.resultado;
  const resultado = pasos.find(({ id }) => id === paso);
  if (resultado === undefined) {
    anotador(alcance, 'Predice')(
      'paso',
      paso,
      `el ejemplo «${ejemplo}» no tiene ningún paso «${paso}»`,
      esperado(
        'uno de sus pasos',
        paso,
        pasos.map(({ id }) => id),
      ),
    );
    return null;
  }
  const { salida, errores } = resultado;
  // Si la primera no acaba en salto, su última línea y la que sigue se leerían como una sola.
  const juntas = salida === '' || errores === '' || salida.endsWith('\n');
  return juntas ? salida + errores : `${salida}\n${errores}`;
}

/** `<Comparativa>`: rodea una tabla, solo una y nada más. */
export function comprobarComparativa(alcance: Alcance, titulo: string, html: string): void {
  const anotar = anotador(alcance, 'Comparativa');
  const tablas = html.match(/<table\b/giu)?.length ?? 0;
  if (tablas === 0) {
    anotar(
      'titulo',
      titulo,
      'no tiene ninguna tabla',
      'Se esperaba una tabla de Markdown, con una línea en blanco antes y otra después.',
    );
    return;
  }
  if (tablas > 1) anotar('titulo', titulo, `tiene ${tablas} tablas`, 'Se esperaba una sola.');
  const fuera = html
    .replace(/<table\b[\s\S]*?<\/table>/giu, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  if (fuera !== '') {
    anotar(
      'titulo',
      titulo,
      `hay texto fuera de la tabla: «${fuera}»`,
      'Se esperaba solo la tabla: lo demás va antes o después de <Comparativa>.',
    );
  }
}

/** `<Comparativa id>`: la explicación existe, casa con la tabla impresa y cita obras de la biblioteca. */
export function comprobarExplicacion(
  alcance: Alcance,
  id: string,
  html: string,
  tablas: ReadonlyMap<string, TablaExplicada>,
): TablaExplicada | null {
  const anotar = anotador(alcance, 'Comparativa');
  const tabla = tablas.get(id);
  if (tabla === undefined) {
    anotar(
      'id',
      id,
      `no hay ninguna tabla «${id}» en contenido/tablas/`,
      esperado('el nombre de uno de sus archivos', id, tablas.keys()),
    );
    return null;
  }
  for (const defecto of defectosDeTabla(tabla, leerTabla(html))) {
    anotar('id', id, defecto, `Se esperaba que contenido/tablas/${id}.ts dijera lo mismo que la tabla.`);
  }
  for (const { fila, celda } of papelesDe(tabla)) {
    for (const { recurso, lugar } of (celda ?? fila).citas ?? []) citarObra(alcance, recurso, lugar);
  }
  return tabla;
}
