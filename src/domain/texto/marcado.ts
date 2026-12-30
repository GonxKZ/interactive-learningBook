/**
 * Marcado mínimo para los textos que viven en datos: fichas de piezas, relaciones, términos, mitos.
 *
 *   `código`   *énfasis*   **fuerza**   [[linea-de-cache]]   [[linea-de-cache|las líneas]]
 *
 * Los dobles corchetes enlazan con la ontología. Así, hasta la explicación más pequeña de una pieza
 * queda cosida al resto del libro. Las marcas no se anidan, y un realce abarca palabras enteras. Para
 * escribir un asterisco, un acento grave, un corchete o una barra invertida tal cual, se le antepone una
 * barra invertida: `\*`.
 *
 * Una marca mal escrita no se muestra como si nada: es un error, y detiene la construcción.
 */
import { esNombreEstable } from '../compartido/identificadores.ts';
import type { IdTermino } from '../compartido/identificadores.ts';

export type Fragmento =
  | { readonly clase: 'texto' | 'codigo' | 'enfasis' | 'fuerza'; readonly texto: string }
  | { readonly clase: 'termino'; readonly id: IdTermino; readonly texto: string | null };

export interface Marcado {
  readonly fragmentos: readonly Fragmento[];
  readonly errores: readonly string[];
}

const ESPECIALES = /[\\`*[\]]/gu;

/** Posición de `cierre` a partir de `desde`, sin contar los escapados; -1 si no está. */
function buscarCierre(fuente: string, cierre: string, desde: number): number {
  let posicion = desde;
  while (posicion < fuente.length) {
    if (fuente[posicion] === '\\') posicion += 2;
    else if (fuente.startsWith(cierre, posicion)) return posicion;
    else posicion += 1;
  }
  return -1;
}

const sinEscapes = (texto: string): string => texto.replace(/\\([\\`*[\]])/gu, '$1');
const tieneMarcas = (texto: string): boolean => /[`*[\]]/u.test(texto.replace(/\\./gu, ''));

/**
 * Un error puede decir hasta dónde llega lo mal escrito. Así el asterisco que cerraba un realce rechazado
 * no abre otro, y de un solo fallo no salen dos errores.
 */
type Lectura =
  | { readonly fragmento: Fragmento; readonly fin: number }
  | { readonly error: string; readonly hasta?: number };

function leerTermino(fuente: string, inicio: number): Lectura {
  const fin = buscarCierre(fuente, ']]', inicio + 2);
  if (fin === -1) return { error: 'Falta «]]» para cerrar un enlace' };
  const dentro = fuente.slice(inicio + 2, fin);
  const barra = dentro.indexOf('|');
  const id = barra === -1 ? dentro : dentro.slice(0, barra);
  const rotulo = barra === -1 ? null : dentro.slice(barra + 1);
  if (!esNombreEstable(id)) return { error: `«${id}» no es un identificador de término` };
  if (rotulo !== null && (rotulo.trim() === '' || tieneMarcas(rotulo))) {
    return { error: `El rótulo del enlace a «${id}» está vacío o contiene marcas` };
  }
  return {
    fragmento: { clase: 'termino', id, texto: rotulo === null ? null : sinEscapes(rotulo) },
    fin: fin + 2,
  };
}

function leerCodigo(fuente: string, inicio: number): Lectura {
  const fin = fuente.indexOf('`', inicio + 1);
  if (fin === -1) return { error: 'Falta un acento grave para cerrar el código' };
  const texto = fuente.slice(inicio + 1, fin);
  return texto === ''
    ? { error: 'Hay un fragmento de código vacío' }
    : { fragmento: { clase: 'codigo', texto }, fin: fin + 1 };
}

/** ¿Hay una letra o una cifra justo antes o justo después? En «a*b*c» los asteriscos multiplican. */
function estaPegado(fuente: string, inicio: number, fin: number): boolean {
  return /[\p{L}\p{N}]$/u.test(fuente.slice(0, inicio)) || /^[\p{L}\p{N}]/u.test(fuente.slice(fin));
}

function leerRealce(fuente: string, inicio: number): Lectura {
  const marca = fuente.startsWith('**', inicio) ? '**' : '*';
  const desde = inicio + marca.length;
  const fin = buscarCierre(fuente, marca, desde);
  if (fin === -1) return { error: `Falta «${marca}» para cerrar; un asterisco suelto se escribe \\*` };
  const texto = fuente.slice(desde, fin);
  const hasta = fin + marca.length;
  if (texto.trim() !== texto || texto === '') {
    return {
      error: `«${marca}${texto}${marca}» empieza o acaba en blanco; un asterisco suelto se escribe \\*`,
      hasta,
    };
  }
  if (estaPegado(fuente, inicio, hasta)) {
    return {
      error: `«${marca}${texto}${marca}» está pegado a una palabra; un asterisco suelto se escribe \\*`,
      hasta,
    };
  }
  if (tieneMarcas(texto))
    return { error: `«${texto}» contiene otra marca, y las marcas no se anidan`, hasta };
  return {
    fragmento: { clase: marca === '*' ? 'enfasis' : 'fuerza', texto: sinEscapes(texto) },
    fin: fin + marca.length,
  };
}

function leerMarca(fuente: string, inicio: number): Lectura {
  if (fuente[inicio] === '`') return leerCodigo(fuente, inicio);
  if (fuente[inicio] === '*') return leerRealce(fuente, inicio);
  if (fuente.startsWith('[[', inicio)) return leerTermino(fuente, inicio);
  return { error: 'Hay un corchete suelto; se escribe \\[ o \\]' };
}

export function analizarMarcado(fuente: string): Marcado {
  const fragmentos: Fragmento[] = [];
  const errores: string[] = [];
  let texto = '';
  let posicion = 0;
  const volcar = (): void => {
    if (texto !== '') fragmentos.push({ clase: 'texto', texto });
    texto = '';
  };
  while (posicion < fuente.length) {
    const caracter = fuente.charAt(posicion);
    const escapado = caracter === '\\' ? fuente.charAt(posicion + 1) : '';
    if (escapado !== '' && '\\`*[]'.includes(escapado)) {
      texto += escapado;
      posicion += 2;
      continue;
    }
    const lectura = '`*[]'.includes(caracter) ? leerMarca(fuente, posicion) : null;
    if (lectura !== null && 'fragmento' in lectura) {
      volcar();
      fragmentos.push(lectura.fragmento);
      posicion = lectura.fin;
      continue;
    }
    if (lectura !== null) errores.push(lectura.error);
    const hasta = lectura?.hasta;
    if (hasta !== undefined) {
      texto += sinEscapes(fuente.slice(posicion, hasta));
      posicion = hasta;
      continue;
    }
    texto += caracter;
    posicion += 1;
  }
  volcar();
  return { fragmentos, errores };
}

/** Un texto ajeno tal cual, para ponerlo entre comillas: un asterisco suyo no se toma por una marca del libro. */
export const literal = (texto: string): string => texto.replace(ESPECIALES, '\\$&');

function escribirCodigo(texto: string): string {
  if (texto.includes('`')) throw new RangeError(`Un código no puede contener un acento grave: ${texto}`);
  return `\`${texto}\``;
}

function escribirRealce(marca: '*' | '**', texto: string): string {
  if (texto === '' || texto.trim() !== texto) {
    throw new RangeError(`Un realce no puede estar vacío ni empezar o acabar en blanco: «${texto}»`);
  }
  return `${marca}${literal(texto)}${marca}`;
}

function escribirFragmento(fragmento: Fragmento): string {
  switch (fragmento.clase) {
    case 'texto':
      return literal(fragmento.texto);
    case 'codigo':
      return escribirCodigo(fragmento.texto);
    case 'fuerza':
      return escribirRealce('**', fragmento.texto);
    case 'enfasis':
      return escribirRealce('*', fragmento.texto);
    case 'termino':
      return fragmento.texto === null
        ? `[[${fragmento.id}]]`
        : `[[${fragmento.id}|${literal(fragmento.texto)}]]`;
  }
}

/**
 * Inversa de `analizarMarcado`: lo que escribe se lee igual. Lo que no se podría leer igual, como un código
 * con un acento grave o un realce pegado a una palabra, no lo escribe: lanza un `RangeError`.
 */
export function escribirMarcado(fragmentos: readonly Fragmento[]): string {
  const piezas = fragmentos.map(escribirFragmento);
  const escrito = piezas.join('');
  let inicio = 0;
  fragmentos.forEach((fragmento, indice) => {
    const pieza = piezas[indice] ?? '';
    const realce = fragmento.clase === 'enfasis' || fragmento.clase === 'fuerza';
    if (realce && estaPegado(escrito, inicio, inicio + pieza.length)) {
      throw new RangeError(`«${pieza}» quedaría pegado a una palabra, y al leerlo no sería un realce`);
    }
    inicio += pieza.length;
  });
  return escrito;
}

/**
 * Lo que ha escrito otro, como quien usa un simulador, dentro de una frase del libro. Va como código, y así el paréntesis
 * que se dejó sin cerrar no se le cuenta a la frase. Un código no puede llevar un acento grave: si lo lleva, va todo
 * entre comillas, los acentos sueltos y lo que hay entre ellos como código.
 */
export function citarCodigo(escrito: string): string {
  const trozos = escrito.split('`').map((trozo) => (trozo === '' ? '' : `\`${trozo}\``));
  const citado = trozos.join('\\`');
  return trozos.length === 1 && escrito !== '' ? citado : `«${citado}»`;
}

/** Sin marcas, para lectores de pantalla, búsqueda e índices. `nombrar` da el nombre de cada término. */
export function aTextoPlano(fuente: string, nombrar: (id: IdTermino) => string): string {
  return analizarMarcado(fuente)
    .fragmentos.map((fragmento) =>
      fragmento.clase === 'termino' ? (fragmento.texto ?? nombrar(fragmento.id)) : fragmento.texto,
    )
    .join('');
}

export function terminosMencionados(fuente: string): readonly IdTermino[] {
  return analizarMarcado(fuente).fragmentos.flatMap((fragmento) =>
    fragmento.clase === 'termino' ? [fragmento.id] : [],
  );
}
