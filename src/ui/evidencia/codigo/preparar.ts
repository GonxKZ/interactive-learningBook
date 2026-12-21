/**
 * Todo lo que `<Codigo>` necesita para pintarse, calculado al construir: el trozo, sus colores, lo que se
 * resalta, las llamadas, la comparación con otra versión y cómo se comprobó. Cualquier cosa que el autor
 * escriba mal es un error con el nombre del archivo, y detiene la construcción.
 */
import type { Evidencia } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { fechaDe, pasosQueComprueban } from '../comprobacion.ts';
import type { PasoComprobado } from '../comprobacion.ts';
import { colorear, lenguajeDe } from './colorear.ts';
import type { Lenguaje, LineaColoreada } from './colorear.ts';
import { compararVersiones } from './comparar.ts';
import type { TramoDeTexto } from './comparar.ts';
import { anclarLlamadas, lineasResaltadas, recortar } from './fragmento.ts';
import type { Fragmento, LineaDeFuente } from './fragmento.ts';
import { marcar } from './marcar.ts';
import type { TrozoMarcado } from './marcar.ts';

export interface PeticionDeCodigo {
  readonly ejemplo: string;
  readonly archivo: string;
  readonly region?: string | undefined;
  readonly resalta?: string | undefined;
  readonly llamadas?: readonly (number | string)[] | undefined;
  readonly compara?: string | undefined;
}

export interface LineaPreparada {
  /** Número de la línea en su archivo. En una comparación, las quitadas llevan el del archivo viejo. */
  readonly numero: number;
  readonly trozos: readonly TrozoMarcado[];
  readonly resaltada: boolean;
  /** Número de la llamada que la comenta, desde 1. */
  readonly llamada: number | null;
  readonly cambio: 'igual' | 'quitada' | 'anadida';
}

export interface CodigoPreparado {
  readonly ejemplo: IdEjemplo;
  readonly titulo: string;
  readonly archivo: string;
  readonly region: string | null;
  readonly compara: string | null;
  readonly lenguaje: Lenguaje;
  readonly lineas: readonly LineaPreparada[];
  /** Cifras del número de línea más largo: el ancho del margen. */
  readonly digitos: number;
  /** Caracteres de la línea más larga, ya sin sangría. */
  readonly columnas: number;
  /** Lo que se copia: el trozo que se enseña (la versión nueva, si se compara), sin marcas ni sangría. */
  readonly texto: string;
  readonly pasos: readonly PasoComprobado[];
  readonly fecha: string;
}

/** «cap/nombre», como en `contenido/ejemplos/cap/nombre/`. */
export function idDeEjemplo(texto: string): IdEjemplo {
  const partes = /^(?<capitulo>[^/\s]+)\/(?<nombre>[^/\s]+)$/u.exec(texto)?.groups;
  if (partes === undefined) throw new Error(`«${texto}» no es un ejemplo: se escribe capitulo/nombre`);
  return `${partes['capitulo'] ?? ''}/${partes['nombre'] ?? ''}`;
}

/** Repite un error de las funciones puras diciendo de qué archivo hablaba. */
function enArchivo<T>(archivo: string, trabajo: () => T): T {
  try {
    return trabajo();
  } catch (error) {
    throw new Error(`En ${archivo}: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    });
  }
}

/** Columnas en blanco que comparten todas las líneas con texto. */
function sangriaComun(lineas: readonly LineaDeFuente[]): number {
  const conTexto = lineas.filter(({ texto }) => texto.trim() !== '');
  return conTexto.length === 0
    ? 0
    : Math.min(...conTexto.map(({ texto }) => texto.length - texto.trimStart().length));
}

/** Quita los primeros `n` caracteres, que son espacios, de una línea ya coloreada. */
function sinSangria(linea: LineaColoreada, n: number): LineaColoreada {
  let quedan = n;
  const resultado: LineaColoreada[number][] = [];
  for (const trozo of linea) {
    const quitar = Math.min(quedan, trozo.texto.length);
    quedan -= quitar;
    if (quitar < trozo.texto.length) resultado.push({ ...trozo, texto: trozo.texto.slice(quitar) });
  }
  return resultado;
}

interface Version {
  readonly fragmento: Fragmento;
  readonly colores: readonly LineaColoreada[];
}

async function leerVersion(
  fuentes: ReadonlyMap<string, string>,
  archivo: string,
  region: string | undefined,
  lenguaje: Lenguaje,
): Promise<Version> {
  const fuente = fuentes.get(archivo) ?? '';
  const fragmento = enArchivo(archivo, () => recortar(fuente, region));
  // Se colorea el archivo entero: una línea suelta puede estar dentro de un comentario que empezó antes.
  return { fragmento, colores: await colorear(fuente, lenguaje) };
}

function coloresDe(version: Version, linea: LineaDeFuente, sangria: number): LineaColoreada {
  return sinSangria(version.colores[linea.numero - 1] ?? [{ texto: linea.texto, clase: null }], sangria);
}

const desplazar = (tramos: readonly TramoDeTexto[], n: number): readonly TramoDeTexto[] =>
  tramos
    .map(({ desde, hasta }) => ({ desde: Math.max(0, desde - n), hasta: Math.max(0, hasta - n) }))
    .filter(({ desde, hasta }) => hasta > desde);

const letras = new Intl.Segmenter('es', { granularity: 'grapheme' });
/** Lo que ocupa una línea en una letra de ancho fijo: un carácter con su tilde ocupa uno; un tabulador, cuatro. */
const columnasDe = (texto: string): number => [...letras.segment(texto.replaceAll('\t', '    '))].length;

export async function prepararCodigo(
  evidencia: Evidencia,
  peticion: PeticionDeCodigo,
): Promise<CodigoPreparado> {
  const ejemplo = idDeEjemplo(peticion.ejemplo);
  const { manifiesto, resultado, fuentes } = await evidencia.ejemplo(ejemplo);
  const { archivo, region, compara } = peticion;
  const comprobarArchivo = (nombre: string): void => {
    if (!fuentes.has(nombre)) {
      throw new Error(`${ejemplo} no tiene «${nombre}». Sus archivos son: ${manifiesto.archivos.join(', ')}`);
    }
  };
  comprobarArchivo(archivo);
  if (compara !== undefined) {
    comprobarArchivo(compara);
    if (compara === archivo) throw new Error(`«${archivo}» no se puede comparar consigo mismo`);
    if (peticion.resalta !== undefined || peticion.llamadas !== undefined) {
      throw new Error('compara no se combina con resalta ni con llamadas: lo que cambia ya se resalta solo');
    }
  }

  const lenguaje = lenguajeDe(archivo);
  const nueva = await leerVersion(fuentes, archivo, region, lenguaje);
  const vieja =
    compara === undefined ? null : await leerVersion(fuentes, compara, region, lenguajeDe(compara));
  const total = nueva.fragmento.lineas.length;
  const resaltadas =
    peticion.resalta === undefined
      ? new Set<number>()
      : enArchivo(archivo, () => lineasResaltadas(peticion.resalta ?? '', total));
  const llamadas =
    peticion.llamadas === undefined
      ? []
      : enArchivo(archivo, () => anclarLlamadas(peticion.llamadas ?? [], nueva.fragmento));
  const sangria = Math.min(
    sangriaComun(nueva.fragmento.lineas),
    vieja === null ? Number.POSITIVE_INFINITY : sangriaComun(vieja.fragmento.lineas),
  );

  const lineas: LineaPreparada[] =
    vieja === null
      ? nueva.fragmento.lineas.map((linea, indice) => {
          const llamada = llamadas.indexOf(indice + 1);
          return {
            numero: linea.numero,
            trozos: marcar(coloresDe(nueva, linea, sangria), []),
            resaltada: resaltadas.has(indice + 1),
            llamada: llamada === -1 ? null : llamada + 1,
            cambio: 'igual',
          };
        })
      : compararVersiones(vieja.fragmento.lineas, nueva.fragmento.lineas).map((renglon) => {
          if (renglon.tipo === 'igual') {
            return {
              numero: renglon.despues.numero,
              trozos: marcar(coloresDe(nueva, renglon.despues, sangria), []),
              resaltada: false,
              llamada: null,
              cambio: 'igual',
            };
          }
          const version = renglon.tipo === 'quitada' ? vieja : nueva;
          return {
            numero: renglon.linea.numero,
            trozos: marcar(coloresDe(version, renglon.linea, sangria), desplazar(renglon.cambios, sangria)),
            resaltada: false,
            llamada: null,
            cambio: renglon.tipo,
          };
        });

  const visibles = nueva.fragmento.lineas.map(({ texto }) => texto.slice(sangria));
  const todas = lineas.map(({ trozos }) => trozos.map(({ texto }) => texto).join(''));
  return {
    ejemplo,
    titulo: manifiesto.titulo,
    archivo,
    region: region ?? null,
    compara: compara ?? null,
    lenguaje,
    lineas,
    digitos: String(Math.max(...lineas.map(({ numero }) => numero))).length,
    columnas: Math.max(...todas.map(columnasDe)),
    texto: `${visibles.join('\n')}\n`,
    pasos: pasosQueComprueban(manifiesto, resultado, archivo),
    fecha: fechaDe(resultado.ejecutado),
  };
}
