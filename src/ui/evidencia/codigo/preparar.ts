/**
 * Todo lo que `<Codigo>` necesita para pintarse, calculado al construir: el trozo, sus colores, lo que se
 * resalta, las llamadas, la comparación con otra versión y cómo se comprobó. Cualquier cosa que el autor
 * escriba mal es un error con el nombre del archivo, y detiene la construcción.
 */
import type { EjemploComprobado, Evidencia } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import type { Expectativa } from '#dominio/evidencia/evidencia.ts';
import { fechaDe, pasosQueComprueban } from '../comprobacion.ts';
import type { PasoComprobado } from '../comprobacion.ts';
import { leerDiagnosticos } from '../salida/diagnosticos.ts';
import { colorear, lenguajeDe } from './colorear.ts';
import type { Lenguaje, LineaColoreada } from './colorear.ts';
import { compararVersiones } from './comparar.ts';
import type { TramoDeTexto } from './comparar.ts';
import { anclarLlamadas, lineasResaltadas, recortar } from './fragmento.ts';
import type { Fragmento, LineaDeFuente } from './fragmento.ts';
import { marcar } from './marcar.ts';
import type { TrozoMarcado } from './marcar.ts';
import { ordenDeCompilar } from './orden.ts';
import type { OrdenDeCompilar } from './orden.ts';
import type { Pregunta } from './pregunta.ts';

export interface PeticionDeCodigo {
  readonly ejemplo: string;
  readonly archivo: string;
  readonly region?: string | undefined;
  readonly resalta?: string | undefined;
  readonly llamadas?: readonly (number | string)[] | undefined;
  readonly compara?: string | undefined;
  /**
   * Si está, el listado no cuenta cómo acaba el programa. Lleva las preguntas sobre él que vienen después, o
   * ninguna si lo ha pedido el autor y no se sabe qué se pregunta.
   */
  readonly callando?: readonly Pregunta[] | undefined;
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
  /** Vacío si el listado no debe contar cómo acaba el programa. */
  readonly pasos: readonly PasoComprobado[];
  /** Lo que queda entonces en el pie: con qué se compila, y nada de lo que pasa después. */
  readonly compila: OrdenDeCompilar | null;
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

export interface TrozoPedido {
  readonly ejemplo: IdEjemplo;
  readonly nuevo: Fragmento;
  /** El mismo trozo en el otro archivo, si se comparan dos. */
  readonly viejo: Fragmento | null;
  readonly resaltadas: ReadonlySet<number>;
  readonly llamadas: readonly number[];
}

/**
 * Encuentra lo que pide un `<Codigo>`, o lanza un error que dice qué está mal escrito. Va aparte de los
 * colores porque también lo usa `pnpm contenido:comprobar`: así avisa de lo mismo que detiene la página.
 */
export function elegirTrozo(
  { manifiesto, fuentes }: EjemploComprobado,
  peticion: PeticionDeCodigo,
): TrozoPedido {
  const ejemplo = idDeEjemplo(peticion.ejemplo);
  const { archivo, region, compara, resalta, llamadas } = peticion;
  const recortarDe = (nombre: string): Fragmento => {
    const fuente = fuentes.get(nombre);
    if (fuente === undefined) {
      throw new Error(`${ejemplo} no tiene «${nombre}». Sus archivos son: ${manifiesto.archivos.join(', ')}`);
    }
    return enArchivo(nombre, () => recortar(fuente, region));
  };
  if (compara !== undefined) {
    if (compara === archivo) throw new Error(`«${archivo}» no se puede comparar consigo mismo`);
    if (resalta !== undefined || llamadas !== undefined) {
      throw new Error('compara no se combina con resalta ni con llamadas: lo que cambia ya se resalta solo');
    }
  }
  const nuevo = recortarDe(archivo);
  return {
    ejemplo,
    nuevo,
    viejo: compara === undefined ? null : recortarDe(compara),
    resaltadas:
      resalta === undefined
        ? new Set()
        : enArchivo(archivo, () => lineasResaltadas(resalta, nuevo.lineas.length)),
    llamadas: llamadas === undefined ? [] : enArchivo(archivo, () => anclarLlamadas(llamadas, nuevo)),
  };
}

/** La lista que hay dentro de un `<Codigo>` explica sus llamadas, una por una. `null` si no hay lista. */
export function comprobarLeyenda(
  { ejemplo, archivo, llamadas = [] }: PeticionDeCodigo,
  leyenda: string | null,
): void {
  const explicadas = leyenda?.match(/<li[\s>]/gu)?.length ?? 0;
  if (llamadas.length !== explicadas) {
    throw new Error(
      `El código de ${archivo} en ${ejemplo} tiene ${llamadas.length} llamadas y su lista explica ${explicadas}`,
    );
  }
}

interface Version {
  readonly fragmento: Fragmento;
  readonly colores: readonly LineaColoreada[];
}

/** Se colorea el archivo entero: una línea suelta puede estar dentro de un comentario que empezó antes. */
const colorearVersion = async (
  fuentes: ReadonlyMap<string, string>,
  archivo: string,
  fragmento: Fragmento,
): Promise<Version> => ({
  fragmento,
  colores: await colorear(fuentes.get(archivo) ?? '', lenguajeDe(archivo)),
});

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

const HABLA_EL_COMPILADOR: ReadonlySet<Expectativa['clase']> = new Set(['avisa', 'no-compila', 'no-enlaza']);

const esElArchivo = (ruta: string, archivo: string): boolean =>
  ruta === archivo || ruta.endsWith(`/${archivo}`);

/**
 * Las líneas de un archivo de las que se queja el compilador, si lo que se pregunta es qué dirá. Resaltar una
 * de ellas contesta. Si se pregunta otra cosa no hay ninguna: el resalte es del autor, y el texto lo nombra.
 */
function lineasDelatoras(
  { manifiesto, resultado }: EjemploComprobado,
  archivo: string,
  preguntas: readonly Pregunta[],
): ReadonlySet<number> {
  const quejas = manifiesto.pasos.filter(({ espera }) => HABLA_EL_COMPILADOR.has(espera.clase));
  const ultimo = manifiesto.pasos.at(-1)?.id;
  const preguntados = new Set(preguntas.flatMap(({ pasos }) => pasos.map((paso) => paso ?? ultimo)));
  if (preguntas.length > 0 && !quejas.some(({ id }) => preguntados.has(id))) return new Set();
  const dicho = resultado.pasos
    .filter(({ id }) => quejas.some((paso) => paso.id === id))
    .flatMap(({ salida, errores }) => [salida, errores]);
  return new Set(
    dicho
      .flatMap((texto) => leerDiagnosticos(texto, manifiesto.archivos))
      .filter(({ gravedad }) => gravedad !== null)
      .flatMap(({ lineas }) => lineas)
      .flatMap(({ propia, ubicacion }) =>
        propia && ubicacion !== null && ubicacion.linea !== null && esElArchivo(ubicacion.archivo, archivo)
          ? [ubicacion.linea]
          : [],
      ),
  );
}

export async function prepararCodigo(
  evidencia: Evidencia,
  peticion: PeticionDeCodigo,
): Promise<CodigoPreparado> {
  const comprobado = await evidencia.ejemplo(idDeEjemplo(peticion.ejemplo));
  const { manifiesto, resultado, fuentes } = comprobado;
  const { archivo, region, compara, callando } = peticion;
  const { ejemplo, nuevo, viejo, resaltadas, llamadas } = elegirTrozo(comprobado, peticion);
  const nueva = await colorearVersion(fuentes, archivo, nuevo);
  const vieja =
    viejo === null || compara === undefined ? null : await colorearVersion(fuentes, compara, viejo);
  const delatoras =
    callando === undefined ? new Set<number>() : lineasDelatoras(comprobado, archivo, callando);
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
            resaltada: resaltadas.has(indice + 1) && !delatoras.has(linea.numero),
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
    lenguaje: lenguajeDe(archivo),
    lineas,
    digitos: String(Math.max(...lineas.map(({ numero }) => numero))).length,
    columnas: Math.max(...todas.map(columnasDe)),
    texto: `${visibles.join('\n')}\n`,
    pasos: callando === undefined ? pasosQueComprueban(manifiesto, resultado, archivo) : [],
    compila: callando === undefined ? null : ordenDeCompilar(manifiesto, resultado, archivo, callando),
    fecha: fechaDe(resultado.ejecutado),
  };
}
