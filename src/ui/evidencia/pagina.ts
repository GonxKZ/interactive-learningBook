/**
 * Lo que cada página lleva pintado: los identificadores ya usados y los bloques de código que enseña.
 *
 * Los visores se construyen por separado, y algunos en paralelo, pero comparten página: dos bloques del
 * mismo archivo no pueden repetir identificador, el ancla de un ejemplo (`#ejemplo-lista`) tiene que ser
 * de uno solo, y una salida quiere enlazar la línea que causa un error con el bloque que la enseña.
 *
 * La página se identifica por un objeto que solo vive mientras se construye (`Astro.locals`), así que
 * cada página empieza de cero y nada se queda en memoria al acabar.
 */
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';

interface CodigoEnLaPagina {
  readonly ejemplo: IdEjemplo;
  readonly archivo: string;
  /** Raíz de los identificadores de sus líneas: `${base}-l12`. */
  readonly base: string;
  /** Números de las líneas que enseña. Es una promesa porque se sabe al leer el archivo. */
  readonly lineas: Promise<ReadonlySet<number>>;
}

interface Pagina {
  readonly usados: Set<string>;
  readonly codigos: CodigoEnLaPagina[];
  hojaIncluida: boolean;
}

const paginas = new WeakMap<object, Pagina>();

function paginaDe(clave: object): Pagina {
  let pagina = paginas.get(clave);
  if (pagina === undefined) {
    pagina = { usados: new Set(), codigos: [], hojaIncluida: false };
    paginas.set(clave, pagina);
  }
  return pagina;
}

/** Minúsculas, sin tildes, y guiones en lugar de lo demás. */
function limpiar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');
}

/** Un identificador que nadie más usa en la página: el pedido o, si ya existe, con un número detrás. */
export function identificador(clave: object, deseado: string): string {
  const { usados } = paginaDe(clave);
  const base = limpiar(deseado);
  let candidato = base;
  for (let numero = 2; usados.has(candidato); numero++) candidato = `${base}-${numero}`;
  usados.add(candidato);
  return candidato;
}

/** Verdadero para el primer visor de la página, para cargar la hoja de estilos una sola vez. */
export function reclamarHoja(clave: object): boolean {
  const pagina = paginaDe(clave);
  if (pagina.hojaIncluida) return false;
  pagina.hojaIncluida = true;
  return true;
}

/** Verdadero para el primero que la pide; los demás no la ponen. */
export function reclamarAncla(clave: object, ancla: string): boolean {
  const { usados } = paginaDe(clave);
  if (usados.has(ancla)) return false;
  usados.add(ancla);
  return true;
}

export function registrarCodigo(clave: object, codigo: CodigoEnLaPagina): void {
  // Si falla, ya lo dirá el propio bloque; aquí solo se deja de ofrecer como destino.
  codigo.lineas.catch(() => undefined);
  paginaDe(clave).codigos.push(codigo);
}

/** La base de identificadores del primer bloque que enseña esa línea de ese archivo, o `null`. */
export async function codigoQueMuestra(
  clave: object,
  ejemplo: IdEjemplo,
  archivo: string,
  linea: number,
): Promise<string | null> {
  for (const codigo of paginaDe(clave).codigos) {
    if (codigo.ejemplo !== ejemplo || codigo.archivo !== archivo) continue;
    const lineas = await codigo.lineas.catch(() => new Set<number>());
    if (lineas.has(linea)) return codigo.base;
  }
  return null;
}
