/**
 * Dónde está, en el texto de un capítulo, el componente que ha fallado.
 *
 * Un componente de Astro no sabe en qué línea del `.mdx` lo escribieron. Sí sabe qué atributos recibió,
 * así que se busca en el texto la etiqueta con ese valor. Basta para que el aviso diga «línea 42» y no
 * «en algún lugar del capítulo».
 */

const ESPACIO = /\s/u;
const INICIO_DE_NOMBRE = /[A-Za-z_:]/u;
const RESTO_DE_NOMBRE = /[\w:.-]/u;

/** Posición siguiente a la comilla que cierra, o -1 si no se cierra. */
function cerrarComillas(texto: string, desde: number): number {
  const cierre = texto.indexOf(texto.charAt(desde), desde + 1);
  return cierre === -1 ? -1 : cierre + 1;
}

/** Posición siguiente a la llave que cierra la que abre en `desde`, o -1 si no se cierra. */
function cerrarLlaves(texto: string, desde: number): number {
  let profundidad = 0;
  let posicion = desde;
  while (posicion < texto.length) {
    const caracter = texto.charAt(posicion);
    if (caracter === '"' || caracter === "'" || caracter === '`') {
      posicion = cerrarComillas(texto, posicion);
      if (posicion === -1) return -1;
      continue;
    }
    if (caracter === '{') profundidad += 1;
    if (caracter === '}') profundidad -= 1;
    posicion += 1;
    if (profundidad === 0) return posicion;
  }
  return -1;
}

/** `{"x"}` y `{'x'}` valen lo mismo que `"x"`; `{6}` vale `6`. */
function valorDeExpresion(expresion: string): string {
  const limpia = expresion.trim();
  const comilla = limpia.charAt(0);
  const entrecomillada =
    limpia.length >= 2 && (comilla === '"' || comilla === "'") && limpia.endsWith(comilla);
  return entrecomillada ? limpia.slice(1, -1) : limpia;
}

/** Atributos de una etiqueta a partir de su nombre, o `null` si un valor no llega a cerrarse. */
function leerAtributos(texto: string, desde: number): ReadonlyMap<string, string> | null {
  const atributos = new Map<string, string>();
  let posicion = desde;
  while (posicion < texto.length) {
    const caracter = texto.charAt(posicion);
    if (caracter === '>') return atributos;
    if (!INICIO_DE_NOMBRE.test(caracter)) {
      posicion += 1;
      continue;
    }
    let fin = posicion + 1;
    while (fin < texto.length && RESTO_DE_NOMBRE.test(texto.charAt(fin))) fin += 1;
    const nombre = texto.slice(posicion, fin);
    while (fin < texto.length && ESPACIO.test(texto.charAt(fin))) fin += 1;
    if (texto.charAt(fin) !== '=') {
      atributos.set(nombre, 'true');
      posicion = fin;
      continue;
    }
    fin += 1;
    while (fin < texto.length && ESPACIO.test(texto.charAt(fin))) fin += 1;
    const apertura = texto.charAt(fin);
    const cierre = apertura === '{' ? cerrarLlaves(texto, fin) : cerrarComillas(texto, fin);
    if (cierre === -1) return null;
    const crudo = texto.slice(fin + 1, cierre - 1);
    atributos.set(nombre, apertura === '{' ? valorDeExpresion(crudo) : crudo);
    posicion = cierre;
  }
  return atributos;
}

const lineaDe = (texto: string, posicion: number): number => texto.slice(0, posicion).split('\n').length;

/** Líneas, contadas desde 1, en las que el texto escribe `<componente … atributo="valor" …>`. */
export function lineasDe(
  texto: string,
  componente: string,
  atributo: string,
  valor: string,
): readonly number[] {
  const apertura = `<${componente}`;
  const lineas: number[] = [];
  for (let inicio = texto.indexOf(apertura); inicio !== -1; inicio = texto.indexOf(apertura, inicio + 1)) {
    const tras = inicio + apertura.length;
    const siguiente = texto.charAt(tras);
    if (siguiente !== '' && !ESPACIO.test(siguiente) && siguiente !== '/' && siguiente !== '>') continue;
    if (leerAtributos(texto, tras)?.get(atributo) === valor) lineas.push(lineaDe(texto, inicio));
  }
  return lineas;
}

/** Distancia de edición, contando como un solo error dos letras cambiadas de sitio. */
function distancia(a: string, b: string): number {
  const filas: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  const en = (i: number, j: number): number => filas[i]?.[j] ?? Number.POSITIVE_INFINITY;
  for (let i = 1; i <= a.length; i += 1) {
    const fila = filas[i] ?? [];
    for (let j = 1; j <= b.length; j += 1) {
      const coste = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      let mejor = Math.min(en(i - 1, j) + 1, en(i, j - 1) + 1, en(i - 1, j - 1) + coste);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        mejor = Math.min(mejor, en(i - 2, j - 2) + 1);
      }
      fila[j] = mejor;
    }
  }
  return en(a.length, b.length);
}

/** Hasta tres candidatos que se parecen a lo escrito, del más parecido al menos. */
export function masParecidos(valor: string, candidatos: Iterable<string>): readonly string[] {
  const tolerancia = Math.max(2, Math.floor(valor.length / 3));
  const medidos = [...candidatos].map((candidato) => ({ candidato, d: distancia(valor, candidato) }));
  if (medidos.some(({ d }) => d === 0)) return [];
  return medidos
    .filter(({ d }) => d <= tolerancia)
    .sort((x, y) => x.d - y.d || x.candidato.localeCompare(y.candidato))
    .slice(0, 3)
    .map(({ candidato }) => candidato);
}
