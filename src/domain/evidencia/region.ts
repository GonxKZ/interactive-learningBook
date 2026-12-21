/**
 * Regiones: trozos de un archivo de código que el texto del libro puede mostrar por su nombre.
 *
 * Se marcan con comentarios, en el lenguaje que sea:
 *
 *     // region: azar
 *     …
 *     // endregion
 *
 * Mostrar un trozo por su nombre, y no por sus números de línea, permite cambiar el archivo sin que el
 * libro pase a enseñar otras líneas. Las marcas no se muestran nunca, y cada línea conserva el número
 * que tiene en el archivo, para que coincida con lo que dicen el compilador o el depurador.
 */

export interface LineaDeFuente {
  /** Desde 1, como la cuentan los compiladores. */
  readonly numero: number;
  readonly texto: string;
}

export interface Region {
  readonly nombre: string;
  readonly lineas: readonly [LineaDeFuente, ...LineaDeFuente[]];
  /** Columnas en blanco que tienen en común todas las líneas con texto: lo que se puede quitar al mostrarla. */
  readonly sangria: number;
}

export interface Regiones {
  /** Solo las que están bien marcadas. */
  readonly regiones: ReadonlyMap<string, Region>;
  readonly errores: readonly string[];
}

/**
 * Línea que empieza por un comentario y la palabra `region` o `endregion`: o es una marca bien escrita
 * o es un error, nunca un comentario corriente. Así una errata no hace desaparecer una región sin aviso.
 */
const INTENTO_DE_MARCA = /^\s*(?:\/\/|#|;|--|\/\*|<!--)\s*(?<fin>end)?region\b(?<resto>.*)$/u;
const CIERRE_DE_COMENTARIO = /\s*(?:\*\/|-->)?\s*$/u;
const NOMBRE = /^:\s*(?<nombre>[\p{L}\p{N}_-]+)$/u;

type Marca =
  | { readonly clase: 'abre'; readonly nombre: string }
  | { readonly clase: 'cierra'; readonly nombre: string | null }
  /** Mal escrita. Se sabe al menos si quería abrir o cerrar, y eso basta para no encadenar errores. */
  | { readonly clase: 'rota'; readonly abre: boolean; readonly motivo: string };

function leerMarca(texto: string): Marca | null {
  const partes = INTENTO_DE_MARCA.exec(texto)?.groups;
  if (partes === undefined) return null;
  const resto = (partes['resto'] ?? '').replace(CIERRE_DE_COMENTARIO, '').trim();
  const nombre = NOMBRE.exec(resto)?.groups?.['nombre'] ?? null;
  if (partes['fin'] !== undefined) {
    return resto === '' || nombre !== null
      ? { clase: 'cierra', nombre }
      : {
          clase: 'rota',
          abre: false,
          motivo: 'el cierre se escribe «// endregion» o «// endregion: nombre»',
        };
  }
  if (nombre !== null) return { clase: 'abre', nombre };
  return {
    clase: 'rota',
    abre: true,
    motivo:
      resto === '' || resto === ':'
        ? 'a la región le falta el nombre, como en «// region: nombre»'
        : `«${resto}» no vale como marca; se escribe «// region: nombre», con un nombre sin espacios`,
  };
}

function lineasDe(texto: string): readonly LineaDeFuente[] {
  const trozos = texto.split('\n');
  if (texto.endsWith('\n')) trozos.pop();
  return trozos.map((linea, indice) => ({ numero: indice + 1, texto: linea.replace(/\r$/u, '') }));
}

function sangriaComun(lineas: readonly LineaDeFuente[]): number {
  const conTexto = lineas.filter(({ texto }) => texto.trim() !== '');
  return Math.min(...conTexto.map(({ texto }) => texto.length - texto.trimStart().length));
}

interface Abierta {
  readonly nombre: string;
  readonly desde: number;
  readonly lineas: LineaDeFuente[];
  /**
   * Una región repetida o mal escrita se abre igual, para que su cierre no parezca un error más,
   * pero no se ofrece.
   */
  readonly valida: boolean;
}

export function analizarRegiones(texto: string): Regiones {
  const regiones = new Map<string, Region>();
  const errores: string[] = [];
  const abiertas: Abierta[] = [];
  const vistas = new Map<string, number>();

  const cerrar = (abierta: Abierta): void => {
    if (!abierta.valida) return;
    const [primera, ...resto] = abierta.lineas;
    if (primera === undefined || abierta.lineas.every((linea) => linea.texto.trim() === '')) {
      errores.push(`línea ${abierta.desde}: la región «${abierta.nombre}» está vacía`);
      return;
    }
    const lineas: Region['lineas'] = [primera, ...resto];
    regiones.set(abierta.nombre, { nombre: abierta.nombre, lineas, sangria: sangriaComun(lineas) });
  };

  for (const linea of lineasDe(texto)) {
    const marca = leerMarca(linea.texto);
    if (marca === null) {
      for (const abierta of abiertas) abierta.lineas.push(linea);
      continue;
    }
    switch (marca.clase) {
      case 'rota':
        errores.push(`línea ${linea.numero}: ${marca.motivo}`);
        if (marca.abre) abiertas.push({ nombre: '', desde: linea.numero, lineas: [], valida: false });
        else abiertas.pop();
        break;
      case 'abre': {
        const antes = vistas.get(marca.nombre);
        if (antes === undefined) vistas.set(marca.nombre, linea.numero);
        else
          errores.push(`línea ${linea.numero}: la región «${marca.nombre}» ya se abrió en la línea ${antes}`);
        abiertas.push({ nombre: marca.nombre, desde: linea.numero, lineas: [], valida: antes === undefined });
        break;
      }
      case 'cierra': {
        const abierta = abiertas.pop();
        if (abierta === undefined) {
          errores.push(`línea ${linea.numero}: se cierra una región que no se ha abierto`);
        } else if (marca.nombre !== null && marca.nombre !== abierta.nombre) {
          errores.push(
            `línea ${linea.numero}: se cierra «${marca.nombre}», pero la región abierta es «${abierta.nombre}»`,
          );
        } else {
          cerrar(abierta);
        }
        break;
      }
    }
  }
  // Una marca sin nombre ya tiene su error; decir además que no se cierra solo añadiría ruido.
  for (const abierta of abiertas.reverse().filter(({ nombre }) => nombre !== '')) {
    errores.push(`línea ${abierta.desde}: la región «${abierta.nombre}» se abre y no se cierra`);
  }
  return { regiones, errores };
}

/** La región con ese nombre. Si no existe, o si alguna marca del archivo está mal, es un error. */
export function extraerRegion(texto: string, nombre: string): Region {
  const { regiones, errores } = analizarRegiones(texto);
  if (errores.length > 0) {
    throw new RangeError(`Las marcas de región de este archivo están mal: ${errores.join('; ')}.`);
  }
  const region = regiones.get(nombre);
  if (region !== undefined) return region;
  throw new RangeError(
    regiones.size === 0
      ? 'Este archivo no marca ninguna región.'
      : `No hay ninguna región «${nombre}». Las que hay son: ${[...regiones.keys()].join(', ')}.`,
  );
}

/** El archivo entero tal como se enseña: sin ninguna marca y con la numeración original. */
export function sinMarcas(texto: string): readonly LineaDeFuente[] {
  return lineasDe(texto).filter(({ texto: linea }) => leerMarca(linea) === null);
}
