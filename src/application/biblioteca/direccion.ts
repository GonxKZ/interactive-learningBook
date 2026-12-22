/**
 * El filtro vive en la dirección de la página: «/biblioteca/?q=lamport&carpeta=12,16&desde=1970». Así
 * se puede guardar, compartir y deshacer con el botón de volver.
 *
 * Una dirección puede llegar escrita a mano, cortada o manipulada. Leerla nunca falla: lo que no se
 * entiende se descarta y lo demás se conserva.
 */
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { FACETAS, FILTRO_INICIAL, normalizar, normalizarTexto, ORDENES, porFaceta } from './filtro.ts';
import type { Filtro, Universo } from './filtro.ts';

/**
 * Como en un formulario: los espacios, con `+`, que se lee mejor que `%20`. Un carácter partido no se
 * puede codificar; se cambia por el de sustitución en vez de fallar.
 */
function codificar(valor: string): string {
  return encodeURIComponent(valor.toWellFormed()).replaceAll('%20', '+');
}

function decodificar(valor: string): string | null {
  try {
    return decodeURIComponent(valor.replaceAll('+', ' '));
  } catch {
    return null;
  }
}

/**
 * La parte de la dirección que empieza en «?», o nada si el filtro es el inicial. `obra` es la que se está
 * mirando en el mapa: no filtra nada, y por eso no es parte del filtro.
 */
export function escribirDireccion(filtro: Filtro, obra: IdRecurso | null = null): string {
  const texto = normalizarTexto(filtro.texto);
  const pares = [
    ...(texto === '' ? [] : [`q=${codificar(texto)}`]),
    ...FACETAS.filter((faceta) => filtro.selecciones[faceta].length > 0).map(
      (faceta) => `${faceta}=${filtro.selecciones[faceta].map(codificar).join(',')}`,
    ),
    ...(filtro.anios === null ? [] : [`desde=${filtro.anios.desde}`, `hasta=${filtro.anios.hasta}`]),
    ...(filtro.orden === FILTRO_INICIAL.orden ? [] : [`orden=${filtro.orden}`]),
    ...(obra === null ? [] : [`obra=${codificar(obra)}`]),
  ];
  return pares.length === 0 ? '' : `?${pares.join('&')}`;
}

/**
 * Cada nombre con todos los valores que trae, en el orden en que llegan. Se añaden sin copiar la lista
 * cada vez: una dirección manipulada con el mismo parámetro cien mil veces se lee en milisegundos.
 */
function parametros(busqueda: string): ReadonlyMap<string, readonly string[]> {
  const valores = new Map<string, string[]>();
  for (const par of busqueda.replace(/^\?/u, '').split('&')) {
    const igual = par.indexOf('=');
    const nombre = decodificar(igual === -1 ? par : par.slice(0, igual));
    const valor = decodificar(igual === -1 ? '' : par.slice(igual + 1));
    if (nombre === null || valor === null) continue;
    const suyos = valores.get(nombre);
    if (suyos === undefined) valores.set(nombre, [valor]);
    else suyos.push(valor);
  }
  return valores;
}

/** La obra que se está mirando en el mapa. Quien la pide comprueba si está en el catálogo. */
export function leerObra(busqueda: string): IdRecurso | null {
  const obra = parametros(busqueda).get('obra')?.at(-1) ?? '';
  return obra === '' ? null : obra;
}

function anio(valor: string | undefined): number | null {
  return valor !== undefined && /^\d{1,4}$/u.test(valor) ? Number(valor) : null;
}

export function leerDireccion(busqueda: string, universo: Universo): Filtro {
  const valores = parametros(busqueda);
  const ultimo = (nombre: string): string | undefined => valores.get(nombre)?.at(-1);
  const desde = anio(ultimo('desde'));
  const hasta = anio(ultimo('hasta'));
  // Con un solo extremo, el otro es el del catálogo; salvo que se pase de largo, y entonces no hay nada.
  const anios: Intervalo | null =
    desde === null && hasta === null
      ? null
      : {
          desde: desde ?? Math.min(universo.anios.desde, hasta ?? universo.anios.desde),
          hasta: hasta ?? Math.max(universo.anios.hasta, desde ?? universo.anios.hasta),
        };
  return normalizar(
    {
      texto: ultimo('q') ?? '',
      selecciones: porFaceta((faceta) => (valores.get(faceta) ?? []).flatMap((valor) => valor.split(','))),
      anios,
      orden: ORDENES.find((orden) => orden === ultimo('orden')) ?? FILTRO_INICIAL.orden,
    },
    universo,
  );
}
