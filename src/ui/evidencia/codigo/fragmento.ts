/**
 * El trozo de un archivo que enseña `<Codigo>`, y qué líneas de ese trozo se resaltan o se comentan.
 *
 * Las regiones se marcan con un comentario en su propia línea: `// region: nombre` y `// endregion` (o
 * `// endregion: nombre`), con el comentario que use el lenguaje: `//`, `#`, `;`, `--`, `/* … *\/` o
 * `<!-- … -->`. Es la misma sintaxis que entiende la comprobación de la evidencia. Las marcas no se
 * enseñan nunca, pero cada línea conserva el número que tiene en el archivo: así coincide con lo que
 * dicen el compilador y el depurador. Lo que escribe el autor (`resalta`, `llamadas`) cuenta desde la
 * primera línea del trozo, que es lo que tiene delante.
 */

export interface LineaDeFuente {
  /** Número de la línea en el archivo, desde 1. */
  readonly numero: number;
  readonly texto: string;
}

export interface Fragmento {
  readonly lineas: readonly LineaDeFuente[];
}

/**
 * Una línea que empieza por un comentario y la palabra `region` o `endregion` es una marca bien escrita
 * o un error, nunca un comentario corriente: así una errata no hace desaparecer una región sin aviso.
 */
const INTENTO_DE_MARCA = /^\s*(?:\/\/|#|;|--|\/\*|<!--)\s*(?<fin>end)?region\b(?<resto>.*)$/u;
const CIERRE_DE_COMENTARIO = /\s*(?:\*\/|-->)?\s*$/u;
const NOMBRE = /^:\s*(?<nombre>[\p{L}\p{N}_-]+)$/u;

type Marca =
  { readonly abre: true; readonly nombre: string } | { readonly abre: false; readonly nombre: string | null };

/** La marca de una línea, `null` si no lo es, o un error si lo intenta y está mal escrita. */
function leerMarca(texto: string, numero: number): Marca | null {
  const partes = INTENTO_DE_MARCA.exec(texto)?.groups;
  if (partes === undefined) return null;
  const resto = (partes['resto'] ?? '').replace(CIERRE_DE_COMENTARIO, '').trim();
  const nombre = NOMBRE.exec(resto)?.groups?.['nombre'] ?? null;
  if (partes['fin'] !== undefined) {
    if (resto === '' || nombre !== null) return { abre: false, nombre };
    throw new Error(`Línea ${numero}: el cierre se escribe «// endregion» o «// endregion: nombre»`);
  }
  if (nombre !== null) return { abre: true, nombre };
  throw new Error(
    resto === '' || resto === ':'
      ? `Línea ${numero}: a la región le falta el nombre, como en «// region: nombre»`
      : `Línea ${numero}: «${resto}» no vale como marca; se escribe «// region: nombre», con un nombre sin espacios`,
  );
}

function lineasDe(fuente: string): readonly string[] {
  const lineas = fuente.split(/\r?\n/u);
  if (lineas.at(-1) === '') lineas.pop();
  return lineas;
}

interface Abierta {
  readonly nombre: string;
  readonly indice: number;
}

/** Comprueba que las marcas abren y cierran bien. Devuelve dónde empieza y acaba cada región. */
function regionesDe(lineas: readonly string[]): ReadonlyMap<string, { desde: number; hasta: number }> {
  const regiones = new Map<string, { desde: number; hasta: number }>();
  const abiertas: Abierta[] = [];
  lineas.forEach((texto, indice) => {
    const marca = leerMarca(texto, indice + 1);
    if (marca === null) return;
    if (marca.abre) {
      if (regiones.has(marca.nombre) || abiertas.some(({ nombre }) => nombre === marca.nombre)) {
        throw new Error(`La región «${marca.nombre}» aparece dos veces`);
      }
      abiertas.push({ nombre: marca.nombre, indice });
      return;
    }
    const abierta = abiertas.pop();
    if (abierta === undefined) {
      throw new Error(`La marca de la línea ${indice + 1} cierra una región que nadie abrió`);
    }
    if (marca.nombre !== null && marca.nombre !== abierta.nombre) {
      throw new Error(
        `Línea ${indice + 1}: se cierra «${marca.nombre}», pero la región abierta es «${abierta.nombre}»`,
      );
    }
    regiones.set(abierta.nombre, { desde: abierta.indice, hasta: indice });
  });
  const sinCerrar = abiertas.at(-1);
  if (sinCerrar !== undefined) throw new Error(`La región «${sinCerrar.nombre}» no se cierra`);
  return regiones;
}

/** El archivo entero o una de sus regiones, sin las líneas de las marcas. */
export function recortar(fuente: string, region?: string): Fragmento {
  const lineas = lineasDe(fuente);
  const regiones = regionesDe(lineas);
  let desde = 0;
  let hasta = lineas.length;
  if (region !== undefined) {
    const encontrada = regiones.get(region);
    if (encontrada === undefined) {
      const hay = [...regiones.keys()].sort();
      throw new Error(
        hay.length === 0
          ? `Se ha pedido la región «${region}», pero el archivo no tiene ninguna región`
          : `No hay ninguna región «${region}». Las que hay: ${hay.join(', ')}`,
      );
    }
    desde = encontrada.desde + 1;
    hasta = encontrada.hasta;
  }
  const visibles = lineas
    .map((texto, indice) => ({ numero: indice + 1, texto }))
    .slice(desde, hasta)
    .filter(({ texto }) => !INTENTO_DE_MARCA.test(texto));
  if (visibles.length === 0) {
    throw new Error(region === undefined ? 'El archivo está vacío' : `La región «${region}» está vacía`);
  }
  return { lineas: visibles };
}

/**
 * Las líneas del trozo que el autor quiere resaltar: «2», «1-3, 5». Cuentan desde la primera línea del
 * trozo. Devuelve sus posiciones, también desde 1.
 */
export function lineasResaltadas(indicacion: string, total: number): ReadonlySet<number> {
  if (indicacion.trim() === '') throw new Error('La indicación de líneas que resaltar está vacía');
  const elegidas = new Set<number>();
  for (const parte of indicacion.split(',')) {
    const tramo = /^\s*(?<desde>\d+)\s*(?:-\s*(?<hasta>\d+)\s*)?$/u.exec(parte)?.groups;
    if (tramo === undefined)
      throw new Error(`No entiendo «${parte.trim()}» como línea ni como tramo de líneas`);
    const desde = Number(tramo['desde']);
    const hasta = tramo['hasta'] === undefined ? desde : Number(tramo['hasta']);
    if (desde === 0) throw new Error('Las líneas se cuentan desde 1, y empiezan en 1');
    if (hasta < desde) throw new Error(`El tramo ${desde}-${hasta} está al revés`);
    if (hasta > total) throw new Error(`Se pide la línea ${hasta}, pero el trozo solo tiene ${total}`);
    for (let linea = desde; linea <= hasta; linea++) elegidas.add(linea);
  }
  return elegidas;
}

/**
 * Coloca cada llamada numerada en una línea del trozo. Un número cuenta desde la primera línea del
 * trozo; un texto tiene que aparecer en una sola línea, y así la llamada sigue en su sitio aunque el
 * archivo cambie por encima.
 */
export function anclarLlamadas(
  llamadas: readonly (number | string)[],
  fragmento: Fragmento,
): readonly number[] {
  const total = fragmento.lineas.length;
  const ocupadas = new Set<number>();
  return llamadas.map((ancla) => {
    let posicion: number;
    if (typeof ancla === 'number') {
      if (!Number.isInteger(ancla) || ancla < 1)
        throw new Error('Las líneas se cuentan desde 1, y empiezan en 1');
      if (ancla > total) throw new Error(`Se pide la línea ${ancla}, pero el trozo solo tiene ${total}`);
      posicion = ancla;
    } else {
      const coinciden = fragmento.lineas.flatMap(({ texto }, indice) =>
        texto.includes(ancla) ? [indice + 1] : [],
      );
      if (coinciden.length === 0)
        throw new Error(`El texto «${ancla}» no aparece en ninguna línea del trozo`);
      if (coinciden.length > 1) {
        throw new Error(
          `El texto «${ancla}» aparece en las líneas ${coinciden.join(' y ')}: elige uno que solo esté en una`,
        );
      }
      posicion = coinciden[0] ?? 0;
    }
    if (ocupadas.has(posicion)) throw new Error(`La línea ${posicion} tendría dos llamadas, y se taparían`);
    ocupadas.add(posicion);
    return posicion;
  });
}
