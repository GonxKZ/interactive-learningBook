/** Puntuación de mutación archivo a archivo. Con una sola cifra global, un módulo bien probado tapa a otro que no lo está. */

export const UMBRAL_POR_ARCHIVO = 75;

/** La parte del informe de Stryker que hace falta. */
export interface InformeDeMutacion {
  readonly files: Readonly<Record<string, { readonly mutants: readonly { readonly status: string }[] }>>;
}

export interface Puntuacion {
  readonly archivo: string;
  readonly detectados: number;
  readonly total: number;
  /** De 0 a 100. Un archivo sin mutantes, solo tipos, tiene 100. */
  readonly porcentaje: number;
}

const DETECTADOS: ReadonlySet<string> = new Set(['Killed', 'Timeout']);
/** Un mutante ignorado cuenta como vivo: si no, bastaría un comentario para aprobar un archivo sin pruebas. */
const NO_DETECTADOS: ReadonlySet<string> = new Set(['Survived', 'NoCoverage', 'Ignored']);

/** De peor a mejor. Los mutantes que no compilan no cuentan: no pueden llegar a ejecutarse. */
export function puntuar(informe: InformeDeMutacion): readonly Puntuacion[] {
  return Object.entries(informe.files)
    .map(([archivo, { mutants }]) => {
      const detectados = mutants.filter(({ status }) => DETECTADOS.has(status)).length;
      const total = detectados + mutants.filter(({ status }) => NO_DETECTADOS.has(status)).length;
      return { archivo, detectados, total, porcentaje: total === 0 ? 100 : (100 * detectados) / total };
    })
    .sort((a, b) => a.porcentaje - b.porcentaje || a.archivo.localeCompare(b.archivo));
}

export function porDebajo(puntuaciones: readonly Puntuacion[], umbral: number): readonly Puntuacion[] {
  return puntuaciones.filter(({ porcentaje }) => porcentaje < umbral);
}

const ES_PRUEBA = /\.(?:prueba|propiedades)\.ts$|\/_pruebas\//u;
const ES_LOGICA = /^src\/(?:domain|application)\/.+\.ts$/u;

/**
 * Qué archivos hay que mutar cuando cambian estos. Si lo que cambia es una prueba, se mutan los módulos
 * de su carpeta: borrar una comprobación también puede dejar pasar errores.
 */
export function archivosQueMutar(
  cambiados: readonly string[],
  existentes: readonly string[],
): readonly string[] {
  const logica = existentes.filter((ruta) => ES_LOGICA.test(ruta) && !ES_PRUEBA.test(ruta));
  const carpetaDe = (ruta: string): string => ruta.replace(/(?:\/_pruebas)?\/[^/]+$/u, '');
  const carpetasTocadas = new Set(cambiados.filter((ruta) => ES_PRUEBA.test(ruta)).map(carpetaDe));
  return logica.filter((ruta) => cambiados.includes(ruta) || carpetasTocadas.has(carpetaDe(ruta)));
}
