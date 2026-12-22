/**
 * El renglón del índice: se escribe «artículo abierto avanzado carpeta 12 1978» y sale el filtro que hoy se
 * hace marcando casillas.
 *
 * Se lee de izquierda a derecha y cada trozo es una opción de una faceta, unos años o una palabra que se
 * busca en los títulos y los autores. Los títulos están casi todos en inglés, así que «artículo» o «libro»
 * no son ambiguos. Para buscar una de esas palabras tal cual, va entre comillas.
 *
 * Nada se descarta en silencio: `partes` dice qué se ha entendido de cada trozo, y si una opción no existe
 * («carpeta 99»), también.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Opcion } from './catalogo.ts';
import { FACETAS, normalizarTexto, porFaceta } from './filtro.ts';
import type { Faceta, Filtro } from './filtro.ts';
import { NOMBRE_DE_FACETA } from './nombres.ts';
import { palabrasDe, plegar } from './texto.ts';

export interface Lexico {
  readonly opciones: Readonly<Record<Faceta, readonly Opcion[]>>;
  readonly anios: Intervalo;
  /** El número de cada capítulo, como «4·12», por su identificador. */
  readonly numeros: ReadonlyMap<string, string>;
}

export type Parte =
  | {
      readonly clase: 'opcion';
      readonly escrito: string;
      readonly faceta: Faceta;
      readonly claves: readonly string[];
    }
  | { readonly clase: 'anios'; readonly escrito: string }
  | { readonly clase: 'busqueda'; readonly escrito: string }
  | { readonly clase: 'no-existe'; readonly escrito: string };

export interface Renglon {
  /** Lo que se pide, sin el orden, que no se escribe aquí. */
  readonly filtro: Pick<Filtro, 'texto' | 'selecciones' | 'anios'>;
  /** Qué es cada trozo, en el orden en que se escribió. Las palabras sueltas, como «de» o «y», no salen. */
  readonly partes: readonly Parte[];
}

interface Trozo {
  readonly escrito: string;
  /** Plegado y sin los signos de los bordes. */
  readonly palabra: string;
  readonly citado: boolean;
}

/** Palabras que nombran una opción sin decir de qué faceta es. Las de varias palabras van antes. */
const FRASES: readonly (readonly [frase: RegExp, faceta: Faceta, clave: string])[] = [
  [/^borrador(?:es)? de normas?$/u, 'acceso', 'borrador-de-norma'],
  [/^documentacion oficial$/u, 'acceso', 'documentacion-oficial'],
  [/^copias? autorizadas?$/u, 'acceso', 'copia-autorizada'],
  [/^gratuit[ao]s? en parte$/u, 'acceso', 'parcialmente-gratuita'],
  [/^obras? abiertas?$/u, 'acceso', 'obra-abierta'],
  [/^de pago$/u, 'tipo', 'comercial'],
  [/^de consulta$/u, 'nivel', 'consulta'],
  [/^abiert[ao]s?$/u, 'acceso', 'obra-abierta'],
  [/^propuestas?$/u, 'acceso', 'propuesta'],
  [/^libros?$/u, 'tipo', 'libro'],
  [/^articulos?$/u, 'tipo', 'articulo'],
  [/^(?:normas?|manual(?:es)?|especificacion(?:es)?)$/u, 'tipo', 'especificacion'],
  [/^(?:cursos?|guias?)$/u, 'tipo', 'curso'],
  [/^comercial(?:es)?$/u, 'tipo', 'comercial'],
  [/^introductori[ao]s?$/u, 'nivel', 'introductorio'],
  [/^intermedi[ao]s?$/u, 'nivel', 'intermedio'],
  [/^avanzad[ao]s?$/u, 'nivel', 'avanzado'],
];
const PALABRAS_DE_LA_FRASE_MAS_LARGA = 3;

/** «carpeta 12», «tema concurrencia», «licencia MIT»: la palabra que dice de qué faceta es lo que sigue. */
const NOMBRADAS: Readonly<Record<string, Faceta>> = {
  carpeta: 'carpeta',
  carpetas: 'carpeta',
  ruta: 'ruta',
  rutas: 'ruta',
  tema: 'tema',
  temas: 'tema',
  licencia: 'licencia',
  licencias: 'licencia',
  capitulo: 'capitulo',
  capitulos: 'capitulo',
};

/** Lo que se escribe para unir y no pide nada. */
const DE_UNION = new Set(
  '- a al ano anos con de del el en entre la las los nivel obra obras publicada publicadas publicado publicados que sobre y'.split(
    ' ',
  ),
);

const ANIO = /^(?:18|19|20)\d\d$/u;
const DOS_ANIOS = /^((?:18|19|20)\d\d)-((?:18|19|20)\d\d)$/u;
const DECADA = /^\d0$/u;

function trocear(texto: string): readonly Trozo[] {
  return [...texto.matchAll(/"([^"]*)"|«([^»]*)»|“([^”]*)”|[^\s,;]+/gu)].flatMap((encontrado) => {
    const [escrito] = encontrado;
    const dentro = encontrado[1] ?? encontrado[2] ?? encontrado[3];
    const palabra =
      dentro === undefined ? plegar(escrito).replace(/^[("'¿¡.:]+|[)"'?!.:]+$/gu, '') : plegar(dentro);
    return palabra === '' ? [] : [{ escrito, palabra, citado: dentro !== undefined }];
  });
}

/** Los años que se han ido pidiendo. Dos sueltos son los extremos de un intervalo. */
class Anios {
  #desde: number | null = null;
  #hasta: number | null = null;
  readonly #sueltos: number[] = [];

  /** Lee los años que haya en `trozos[k]` y dice cuántos trozos ocupan. */
  leer(trozos: readonly Trozo[], k: number): number {
    const suelta = (j: number): string => (trozos[j]?.citado === false ? trozos[j].palabra : '');
    const una = suelta(k);
    const [, primero, ultimo] = DOS_ANIOS.exec(una) ?? [];
    if (primero !== undefined && ultimo !== undefined) {
      this.#sueltos.push(Number(primero), Number(ultimo));
      return 1;
    }
    if (ANIO.test(una)) {
      this.#sueltos.push(Number(una));
      return 1;
    }
    const otra = suelta(k + 1);
    if (una === 'anos' && DECADA.test(otra)) {
      const decada = Number(otra) + (Number(otra) < 30 ? 2000 : 1900);
      this.#sueltos.push(decada, decada + 9);
      return 2;
    }
    if (una === 'desde' && ANIO.test(otra)) {
      this.#desde = Number(otra);
      return 2;
    }
    if (una === 'hasta' && ANIO.test(otra)) {
      this.#hasta = Number(otra);
      return 2;
    }
    const tercera = suelta(k + 2);
    if (otra !== 'de' || !ANIO.test(tercera)) return 0;
    if (una === 'antes') this.#hasta = Number(tercera) - 1;
    else if (una === 'despues') this.#desde = Number(tercera) + 1;
    else return 0;
    return 3;
  }

  /** Un extremo que no se pide es el del catálogo. */
  pedidos(catalogo: Intervalo): Intervalo | null {
    if (this.#desde === null && this.#hasta === null && this.#sueltos.length === 0) return null;
    const desde = this.#desde ?? (this.#sueltos.length > 0 ? Math.min(...this.#sueltos) : catalogo.desde);
    const hasta = this.#hasta ?? (this.#sueltos.length > 0 ? Math.max(...this.#sueltos) : catalogo.hasta);
    return { desde, hasta };
  }
}

/** Las opciones que se llaman así o, si no hay ninguna, las que llevan todas esas palabras en su nombre. */
function opcionesLlamadas(opciones: readonly Opcion[], palabras: readonly string[]): readonly string[] {
  const dicho = palabras.join(' ');
  const exactas = opciones.filter(({ clave, etiqueta }) => clave === dicho || plegar(etiqueta) === dicho);
  if (exactas.length > 0) return exactas.map(({ clave }) => clave);
  return opciones
    .filter(({ etiqueta }) => {
      const suyas = new Set(plegar(etiqueta).split(/[^\p{L}\p{N}+]+/u));
      return palabras.every((palabra) => suyas.has(palabra));
    })
    .map(({ clave }) => clave);
}

export function leerRenglon(texto: string, lexico: Lexico): Renglon {
  const trozos = trocear(normalizarTexto(texto));
  const elegidas = porFaceta((): string[] => []);
  const anios = new Anios();
  const buscadas: string[] = [];
  const partes: Parte[] = [];
  const escrito = (desde: number, cuantos: number): string =>
    trozos
      .slice(desde, desde + cuantos)
      .map((trozo) => trozo.escrito)
      .join(' ');
  const elegir = (faceta: Faceta, claves: readonly string[], desde: number, cuantos: number): void => {
    elegidas[faceta].push(...claves);
    partes.push({ clase: 'opcion', escrito: escrito(desde, cuantos), faceta, claves });
  };

  /** «carpeta 12 y 16», «capítulo 4·12»: lo que nombra un número, detrás de la palabra que dice de qué es. */
  const leerNumeros = (faceta: Faceta, k: number): number => {
    let leidos = 0;
    for (let j = k; j < trozos.length; j += 1) {
      const { palabra = '', citado = true } = trozos[j] ?? {};
      if (citado) break;
      if (palabra === 'y' && leidos > 0) continue;
      if (!(faceta === 'capitulo' ? /^\d(?:[.-]?\d{1,2})?$/u : /^\d{1,2}$/u).test(palabra)) break;
      const clave =
        faceta === 'capitulo'
          ? [...lexico.numeros].find(([, numero]) => plegar(numero) === palabra.replace(/[.-]/u, ''))?.[0]
          : palabra.padStart(faceta === 'carpeta' ? 2 : 1, '0');
      const existe = lexico.opciones[faceta].some((opcion) => opcion.clave === clave);
      const desde = leidos === 0 ? k - 1 : j;
      if (clave !== undefined && existe) elegir(faceta, [clave], desde, j - desde + 1);
      else partes.push({ clase: 'no-existe', escrito: escrito(desde, j - desde + 1) });
      leidos = j - k + 1;
    }
    return leidos;
  };

  /** «licencia MIT», «tema concurrencia»: cuantas más palabras seguidas se reconozcan, mejor. */
  const leerNombre = (faceta: Faceta, k: number): number => {
    for (let cuantas = Math.min(6, trozos.length - k); cuantas > 0; cuantas -= 1) {
      const palabras = trozos.slice(k, k + cuantas).map(({ palabra }) => palabra);
      const claves = opcionesLlamadas(lexico.opciones[faceta], palabras);
      if (claves.length === 0) continue;
      elegir(faceta, claves, k - 1, cuantas + 1);
      return cuantas;
    }
    return 0;
  };

  const leerFrase = (k: number): number => {
    for (let cuantas = PALABRAS_DE_LA_FRASE_MAS_LARGA; cuantas > 0; cuantas -= 1) {
      const suyos = trozos.slice(k, k + cuantas);
      if (suyos.length < cuantas || suyos.some(({ citado }) => citado)) continue;
      const dicho = suyos.map(({ palabra }) => palabra).join(' ');
      const hallada = FRASES.find(([frase]) => frase.test(dicho));
      if (hallada === undefined) continue;
      const [, faceta, clave] = hallada;
      if (lexico.opciones[faceta].some((opcion) => opcion.clave === clave))
        elegir(faceta, [clave], k, cuantas);
      else partes.push({ clase: 'no-existe', escrito: escrito(k, cuantas) });
      return cuantas;
    }
    return 0;
  };

  for (let k = 0; k < trozos.length;) {
    const { palabra = '', citado = true, escrito: suyo = '' } = trozos[k] ?? {};
    if (citado) {
      buscadas.push(palabra);
      partes.push({ clase: 'busqueda', escrito: suyo });
      k += 1;
      continue;
    }
    const nombrada = Object.hasOwn(NOMBRADAS, palabra) ? NOMBRADAS[palabra] : undefined;
    if (nombrada !== undefined) {
      const leidos = leerNumeros(nombrada, k + 1) || leerNombre(nombrada, k + 1);
      if (leidos === 0) partes.push({ clase: 'no-existe', escrito: suyo });
      k += leidos + 1;
      continue;
    }
    const deAnios = anios.leer(trozos, k);
    if (deAnios > 0) partes.push({ clase: 'anios', escrito: escrito(k, deAnios) });
    const leidos = deAnios || leerFrase(k);
    if (leidos === 0 && !DE_UNION.has(palabra)) {
      buscadas.push(palabra);
      partes.push({ clase: 'busqueda', escrito: suyo });
    }
    k += Math.max(leidos, 1);
  }

  return {
    filtro: {
      texto: buscadas.join(' '),
      selecciones: porFaceta((faceta) =>
        lexico.opciones[faceta].flatMap(({ clave }) => (elegidas[faceta].includes(clave) ? [clave] : [])),
      ),
      anios: anios.pedidos(lexico.anios),
    },
    partes,
  };
}

/** Cómo se escribe cada opción de las que se nombran sin decir su faceta. */
const COMO_SE_ESCRIBE: Readonly<Record<string, string>> = {
  libro: 'libro',
  articulo: 'artículo',
  especificacion: 'norma',
  curso: 'curso',
  comercial: 'de pago',
  introductorio: 'introductorio',
  intermedio: 'intermedio',
  avanzado: 'avanzado',
  consulta: 'de consulta',
  'obra-abierta': 'abierto',
  'documentacion-oficial': 'documentación oficial',
  'borrador-de-norma': 'borrador de norma',
  propuesta: 'propuesta',
  'copia-autorizada': 'copia autorizada',
  'parcialmente-gratuita': 'gratuita en parte',
};

/** Lo que habría que escribir para pedir un filtro. Así el renglón enseña el de una dirección guardada. */
export function escribirRenglon(
  filtro: Pick<Filtro, 'texto' | 'selecciones' | 'anios'>,
  lexico: Lexico,
): string {
  const deLaOpcion = (faceta: Faceta, clave: string): string => {
    if (faceta === 'carpeta' || faceta === 'ruta') return `${faceta} ${String(Number(clave))}`;
    if (faceta === 'capitulo') return `capítulo ${lexico.numeros.get(clave) ?? clave}`;
    if (faceta === 'tema' || faceta === 'licencia') return `${faceta} ${clave}`;
    return COMO_SE_ESCRIBE[clave] ?? clave;
  };
  const { anios } = filtro;
  const deAnios =
    anios === null
      ? []
      : [anios.desde === anios.hasta ? String(anios.desde) : `${String(anios.desde)}-${String(anios.hasta)}`];
  return [
    // Entre comillas solo lo que, suelto, querría decir otra cosa.
    ...palabrasDe(filtro.texto).map((palabra) => {
      if (leerRenglon(palabra, lexico).filtro.texto === palabra) return palabra;
      return palabra.includes('"') ? `«${palabra}»` : `"${palabra}"`;
    }),
    ...FACETAS.flatMap((faceta) => filtro.selecciones[faceta].map((clave) => deLaOpcion(faceta, clave))),
    ...deAnios,
  ].join(' ');
}

export interface Explicacion {
  /** Lo que se ha entendido, condición a condición: tienen que cumplirse todas. */
  readonly entendido: readonly string[];
  /** Lo que no: opciones que no existen y palabras que no lleva ningún título ni autor. */
  readonly sinEntender: readonly string[];
}

/** La letra pequeña de debajo del renglón. `aparece` dice si alguna obra lleva esa palabra. */
export function explicarRenglon(
  { filtro, partes }: Renglon,
  lexico: Lexico,
  aparece: (palabra: string) => boolean,
): Explicacion {
  const nombrar = (faceta: Faceta, { clave, etiqueta }: Opcion): string => {
    if (faceta === 'carpeta' || faceta === 'ruta') {
      return `${faceta === 'ruta' ? 'Ruta' : 'Carpeta'} ${String(Number(clave))}: ${etiqueta}`;
    }
    if (faceta === 'capitulo') return `Capítulo ${lexico.numeros.get(clave) ?? ''}: ${etiqueta}`;
    if (faceta === 'tema' || faceta === 'licencia') return `${NOMBRE_DE_FACETA[faceta]}: ${etiqueta}`;
    return etiqueta;
  };
  const opciones = FACETAS.flatMap((faceta) => {
    const suyas = lexico.opciones[faceta].filter(({ clave }) => filtro.selecciones[faceta].includes(clave));
    // Dentro de una faceta basta con una.
    return suyas.length === 0 ? [] : [suyas.map((opcion) => nombrar(faceta, opcion)).join(', o ')];
  });
  const { anios } = filtro;
  const deAnios =
    anios === null
      ? []
      : [
          anios.desde === anios.hasta
            ? `De ${String(anios.desde)}`
            : `De ${String(anios.desde)} a ${String(anios.hasta)}`,
        ];
  const palabras = palabrasDe(filtro.texto);
  const halladas = palabras.filter(aparece);
  return {
    entendido: [
      ...opciones,
      ...deAnios,
      ...halladas.map((palabra) => `Con «${palabra}» en el título o en los autores`),
    ],
    sinEntender: [
      ...partes.flatMap((parte) => (parte.clase === 'no-existe' ? [parte.escrito] : [])),
      ...palabras.filter((palabra) => !aparece(palabra)),
    ],
  };
}
