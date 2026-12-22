/**
 * Lo que comparten los componentes editoriales de una página mientras se construye.
 *
 * Un componente de la interfaz no abre los almacenes: no conoce la infraestructura. La página los abre y
 * envuelve su contenido con `<Editorial>`, que los deja aquí, guardados con la propia página como llave
 * (`Astro.locals`, un objeto distinto en cada página). Así cualquier `<T>`, `<F>` o `<Hito>` de dentro
 * encuentra el libro sin que nadie se lo pase, y dos páginas nunca se mezclan.
 *
 * Aquí se anotan también las fichas que la página tiene que llevar y las referencias rotas, que detienen
 * la construcción con su archivo y su línea.
 */
import type { Evidencia, Libro } from '#aplicacion/libro/libro.ts';
import { crearRotulador } from '#aplicacion/libro/rotulos.ts';
import type { Rotulo } from '#aplicacion/libro/rotulos.ts';
import type { IdCapitulo, IdRecurso, IdTermino } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import { lineasDe, masParecidos } from './ubicar.ts';

export interface FuenteDelContenido {
  /** Relativo a la raíz del proyecto, como lo enseña el editor: `contenido/v2/ambito-y-vida.mdx`. */
  readonly archivo: string;
  readonly texto: string;
}

export interface DatosDeEditorial {
  readonly libro: Libro;
  readonly evidencia?: Evidencia | undefined;
  /** El capítulo cuyo texto se dibuja, si la página es un capítulo. */
  readonly capitulo?: IdCapitulo | undefined;
  /** De dónde sale el contenido, para que cada error diga su línea. */
  readonly fuente?: FuenteDelContenido | undefined;
  /**
   * Dónde están las fichas de los términos. En el glosario, por omisión: se piden al abrirlas. Las
   * muestras, que no tienen glosario, las llevan todas en la página.
   */
  readonly terminos?: 'incrustados' | 'en-el-glosario' | undefined;
}

export interface Defecto {
  readonly componente: string;
  readonly atributo: string;
  readonly valor: string;
  /** Qué pasa, en minúscula: «no hay ningún término «vida-utl»». */
  readonly problema: string;
  /** Qué se esperaba, como frase completa: lo da `esperado`. */
  readonly esperado: string;
}

export interface Alcance {
  readonly libro: Libro;
  readonly evidencia: Evidencia | null;
  readonly capitulo: IdCapitulo | null;
  /** El texto del que sale la página, para quien necesite saber qué viene después. */
  readonly fuente: FuenteDelContenido | null;
  readonly rotular: (elemento: Elemento) => Rotulo | null;
  readonly terminos: 'incrustados' | 'en-el-glosario';
  /** Número de cada obra citada, por orden de primera cita en la página. */
  readonly numeros: ReadonlyMap<IdRecurso, number>;
  /** El número de una obra: el que ya tenía o, si es la primera vez que se cita, el siguiente. */
  readonly numerar: (recurso: IdRecurso) => number;
  /** Lo que se adelantó de cada término. Vale hasta el final de la página. */
  readonly adelantos: Map<IdTermino, string>;
  /** Términos definidos en la página: cada uno se define una sola vez. */
  readonly definidos: Set<IdTermino>;
  /** Clases de afirmación usadas en la página, para llevar su explicación. */
  readonly categorias: Set<CategoriaEpistemica>;
  /** Cuántos `<Editorial>` hay abiertos uno dentro de otro. */
  readonly estado: { profundidad: number };
  /** La página tiene que llevar la ficha de este elemento. */
  readonly incluir: (elemento: Elemento) => void;
  /** Lo incluido que aún no se ha entregado. Al pedirlo se da por entregado. */
  readonly pendientes: () => readonly Elemento[];
  /** Verdadero la primera vez que se pregunta por una clave: para no llevar dos veces lo mismo. */
  readonly estrenar: (clave: string) => boolean;
  readonly anotar: (defecto: Defecto) => void;
  /** Las referencias rotas, explicadas con su archivo y su línea, o `null`. Al pedirlo se vacía. */
  readonly informe: () => string | null;
}

const alcances = new WeakMap<object, Alcance>();
const numerosSinLibro = new WeakMap<object, Map<IdRecurso, number>>();

function numerarEn(numeros: Map<IdRecurso, number>, recurso: IdRecurso): number {
  const conocido = numeros.get(recurso);
  if (conocido !== undefined) return conocido;
  const nuevo = numeros.size + 1;
  numeros.set(recurso, nuevo);
  return nuevo;
}
const rotuladores = new WeakMap<Libro, (elemento: Elemento) => Rotulo | null>();

function rotuladorDe(libro: Libro): (elemento: Elemento) => Rotulo | null {
  const conocido = rotuladores.get(libro);
  if (conocido !== undefined) return conocido;
  const nuevo = crearRotulador(libro);
  rotuladores.set(libro, nuevo);
  return nuevo;
}

/** «2», «2 y 4», «2, 4 y 9». */
function enumerar(partes: readonly (string | number)[]): string {
  const textos = partes.map(String);
  const ultima = textos.at(-1) ?? '';
  return textos.length < 2 ? ultima : `${textos.slice(0, -1).join(', ')} y ${ultima}`;
}

/** «Se esperaba un hito.», con una sugerencia si algo se parece a lo escrito. */
export function esperado(que: string, valor: string, candidatos: Iterable<string>): string {
  const parecidos = masParecidos(valor, candidatos).map((uno) => `«${uno}»`);
  const frase = `Se esperaba ${que}.`;
  if (parecidos.length === 0) return frase;
  return parecidos.length === 1
    ? `${frase} El más parecido es ${parecidos.join('')}.`
    : `${frase} Los más parecidos son ${enumerar(parecidos)}.`;
}

function explicar(defecto: Defecto, fuente: FuenteDelContenido | null): string {
  const etiqueta = `<${defecto.componente} ${defecto.atributo}="${defecto.valor}">`;
  const lineas =
    fuente === null ? [] : lineasDe(fuente.texto, defecto.componente, defecto.atributo, defecto.valor);
  const donde =
    fuente === null
      ? ''
      : lineas.length === 0
        ? `${fuente.archivo}: `
        : `${fuente.archivo}:${enumerar(lineas)}: `;
  return `${donde}${etiqueta}: ${defecto.problema}. ${defecto.esperado}`;
}

function crearAlcance(direccion: string, datos: DatosDeEditorial): Alcance {
  const incluidos = new Set<Elemento>();
  const entregados = new Set<Elemento>();
  const defectos = new Map<string, Defecto>();
  const estrenadas = new Set<string>();
  const numeros = new Map<IdRecurso, number>();
  const fuente = datos.fuente ?? null;
  return {
    libro: datos.libro,
    evidencia: datos.evidencia ?? null,
    capitulo: datos.capitulo ?? null,
    fuente,
    rotular: rotuladorDe(datos.libro),
    terminos: datos.terminos ?? 'en-el-glosario',
    numeros,
    numerar: (recurso) => numerarEn(numeros, recurso),
    adelantos: new Map(),
    definidos: new Set(),
    categorias: new Set(),
    estado: { profundidad: 0 },
    incluir: (elemento) => {
      incluidos.add(elemento);
    },
    pendientes: () => {
      const nuevos = [...incluidos].filter((elemento) => !entregados.has(elemento));
      for (const elemento of nuevos) entregados.add(elemento);
      return nuevos;
    },
    estrenar: (clave) => {
      if (estrenadas.has(clave)) return false;
      estrenadas.add(clave);
      return true;
    },
    anotar: (defecto) => {
      const clave = JSON.stringify([defecto.componente, defecto.atributo, defecto.valor, defecto.problema]);
      if (!defectos.has(clave)) defectos.set(clave, defecto);
    },
    informe: () => {
      if (defectos.size === 0) return null;
      const lista = [...defectos.values()];
      defectos.clear();
      const cuantas = lista.length === 1 ? '1 referencia rota' : `${lista.length} referencias rotas`;
      return [
        `La página ${direccion} no se puede construir: tiene ${cuantas}.`,
        '',
        ...lista.map((defecto) => explicar(defecto, fuente)),
      ].join('\n');
    },
  };
}

/**
 * Lo abre `<Editorial>`. Si la página ya tiene uno con el mismo libro, lo devuelve: varias muestras de
 * una misma galería comparten fichas y numeración.
 */
export function abrirAlcance(pagina: object, direccion: string, datos: DatosDeEditorial): Alcance {
  const existente = alcances.get(pagina);
  if (existente !== undefined) {
    if (existente.libro !== datos.libro) {
      throw new Error(
        `La página ${direccion} envuelve su contenido con dos libros distintos. Ábrelo una sola vez y pásalo a todos los <Editorial>.`,
      );
    }
    return existente;
  }
  const nuevo = crearAlcance(direccion, datos);
  alcances.set(pagina, nuevo);
  return nuevo;
}

/**
 * Lo que usa cada componente, o `null` si la página no ha envuelto su contenido con `<Editorial>`.
 *
 * Sin libro no hay nada que comprobar ni fichas que llevar: el componente se dibuja tal cual, para que
 * el texto se lea igual. Pasa mientras la página de un capítulo no pueda abrir los almacenes.
 */
export function alcanceDe(pagina: object): Alcance | null {
  return alcances.get(pagina) ?? null;
}

/** Para lo que solo tiene sentido con libro, como una ficha: sin `<Editorial>` es un error de programa. */
export function alcanceObligatorio(pagina: object, componente: string): Alcance {
  const alcance = alcances.get(pagina);
  if (alcance === undefined) {
    throw new Error(
      `<${componente}> necesita estar dentro de <Editorial libro={…}>: la página tiene que abrir el libro y envolver su contenido con src/ui/editorial/Editorial.astro.`,
    );
  }
  return alcance;
}

/** El número de una obra en una página sin `<Editorial>`: la misma serie, por orden de primera cita. */
export function numeroSinLibro(pagina: object, recurso: IdRecurso): number {
  const numeros = numerosSinLibro.get(pagina) ?? new Map<IdRecurso, number>();
  numerosSinLibro.set(pagina, numeros);
  return numerarEn(numeros, recurso);
}
