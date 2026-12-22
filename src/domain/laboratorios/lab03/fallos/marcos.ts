/** Quién ocupa cada marco: darlos, compartirlos y recuperarlos cuando faltan. */
import { estaVivo, residentes, usosDeMarcos } from './consultas.ts';
import type { EstadoDeFallos, Marco, Proceso, Senal, SucesoDeFallos } from './tipos.ts';

export interface Paso {
  readonly estado: EstadoDeFallos;
  readonly sucesos: readonly SucesoDeFallos[];
}

export const cambiarProceso = (
  estado: EstadoDeFallos,
  nombre: string,
  cambio: (proceso: Proceso) => Proceso,
): EstadoDeFallos => ({
  ...estado,
  procesos: estado.procesos.map((proceso) => (proceso.nombre === nombre ? cambio(proceso) : proceso)),
});

const ponerMarco = (estado: EstadoDeFallos, cual: number, marco: Marco | null): EstadoDeFallos => ({
  ...estado,
  marcos: estado.marcos.map((antes, posicion) => (posicion === cual ? marco : antes)),
});

export const cambiarMarco = (
  estado: EstadoDeFallos,
  cual: number,
  cambio: (marco: Marco) => Marco,
): EstadoDeFallos => {
  const antes = estado.marcos[cual];
  return antes === null || antes === undefined ? estado : ponerMarco(estado, cual, cambio(antes));
};

function sacarDeLaCache(estado: EstadoDeFallos, { cache }: Marco): EstadoDeFallos {
  if (cache === null) return estado;
  const quedan = Object.entries(estado.cache[cache.objeto] ?? {}).filter(
    ([pagina]) => pagina !== String(cache.pagina),
  );
  return { ...estado, cache: { ...estado.cache, [cache.objeto]: Object.fromEntries(quedan) } };
}

/**
 * Deja libres los marcos que ya no usa nadie. Las páginas de un archivo se quedan en la caché por si alguien
 * las vuelve a pedir; las de la memoria anónima compartida duran lo que dure alguna región que las use.
 */
export function soltarSobrantes(estado: EstadoDeFallos): {
  readonly estado: EstadoDeFallos;
  readonly libres: readonly number[];
} {
  const usos = usosDeMarcos(estado);
  const objetos = new Set(estado.procesos.flatMap(({ regiones }) => regiones.map(({ objeto }) => objeto)));
  const libres = estado.marcos.flatMap((marco, cual) => {
    if (marco === null || (usos.get(cual) ?? 0) > 0) return [];
    const seQueda =
      marco.cache !== null && (marco.cache.objeto in estado.disco || objetos.has(marco.cache.objeto));
    return seQueda ? [] : [cual];
  });
  const sin = libres.reduce((antes, cual) => {
    const marco = antes.marcos[cual];
    return marco === null || marco === undefined
      ? antes
      : ponerMarco(sacarDeLaCache(antes, marco), cual, null);
  }, estado);
  return { estado: sin, libres };
}

/** El proceso deja de existir: se sueltan sus regiones y todo lo que solo usaba él. */
export function acabar(
  estado: EstadoDeFallos,
  nombre: string,
  senal: Senal | null,
): { readonly estado: EstadoDeFallos; readonly libres: readonly number[] } {
  const sinEl =
    senal === null
      ? { ...estado, procesos: estado.procesos.filter((proceso) => proceso.nombre !== nombre) }
      : cambiarProceso(estado, nombre, (proceso) => ({ ...proceso, regiones: [], tabla: {}, senal }));
  return soltarSobrantes(sinEl);
}

/**
 * Los marcos con una página de archivo que nadie tiene enchufada. Las que siguen como en el disco van antes,
 * porque soltarlas no cuesta nada; las otras hay que escribirlas primero.
 */
export function recuperables({ marcos, disco, procesos }: EstadoDeFallos): readonly number[] {
  const usos = usosDeMarcos({ procesos });
  const delDisco = marcos.flatMap((marco, cual) => {
    const cache = marco?.cache ?? null;
    return marco !== null && cache !== null && cache.objeto in disco && !usos.has(cual)
      ? [{ cual, sucio: marco.sucio }]
      : [];
  });
  return delDisco.toSorted((uno, otro) => Number(uno.sucio) - Number(otro.sucio)).map(({ cual }) => cual);
}

/** Deja libre un marco de la caché y, si tenía algo que el disco no sabía, lo escribe. */
function recuperar(estado: EstadoDeFallos, cual: number): Paso {
  const viejo = estado.marcos[cual] ?? null;
  if (viejo === null || viejo.cache === null) return { estado, sucesos: [] };
  const { objeto, pagina } = viejo.cache;
  const sin = ponerMarco(sacarDeLaCache(estado, viejo), cual, null);
  return {
    estado: viejo.sucio
      ? {
          ...sin,
          disco: {
            ...sin.disco,
            [objeto]: (sin.disco[objeto] ?? []).map((antes, una) =>
              una === pagina ? viejo.contenido : antes,
            ),
          },
          cuentas: { ...sin.cuentas, escriturasEnDisco: sin.cuentas.escriturasEnDisco + 1 },
        }
      : sin,
    sucesos: [{ tipo: 'recupera', marco: cual, archivo: objeto, pagina, guardada: viejo.sucio }],
  };
}

/** El proceso vivo que más marcos ocupa. */
const victima = (estado: EstadoDeFallos): Proceso | undefined =>
  estado.procesos
    .filter(estaVivo)
    .toSorted((uno, otro) => residentes(estado, otro.nombre) - residentes(estado, uno.nombre))[0];

export interface Tomado extends Paso {
  /** `null` si no ha habido manera, o si el que lo pedía es el que ha tenido que terminar. */
  readonly marco: number | null;
}

/**
 * Ocupa un marco para `quien`. Si no queda ninguno libre, recupera una página de archivo; si tampoco hay, el
 * sistema operativo termina el proceso que más memoria ocupa. `enUso` es el marco del que se está copiando:
 * aunque nadie lo tenga enchufado, no se puede recuperar.
 */
export function tomarMarco(
  estado: EstadoDeFallos,
  contenido: Marco,
  quien: string | null,
  enUso: number | null = null,
): Tomado {
  let actual = estado;
  const sucesos: SucesoDeFallos[] = [];
  for (;;) {
    const libre = actual.marcos.indexOf(null);
    if (libre !== -1) {
      const { cache } = contenido;
      const ocupado = ponerMarco(actual, libre, contenido);
      const apuntado =
        cache === null
          ? ocupado
          : {
              ...ocupado,
              cache: {
                ...ocupado.cache,
                [cache.objeto]: { ...ocupado.cache[cache.objeto], [cache.pagina]: libre },
              },
            };
      return { estado: apuntado, sucesos, marco: libre };
    }
    const cual = recuperables(actual).find((uno) => uno !== enUso);
    if (cual !== undefined) {
      const recuperado = recuperar(actual, cual);
      actual = recuperado.estado;
      sucesos.push(...recuperado.sucesos);
      continue;
    }
    const elegido = victima(actual);
    if (elegido === undefined) return { estado: actual, sucesos, marco: null };
    const cuantas = residentes(actual, elegido.nombre);
    const { estado: sinEl, libres } = acabar(actual, elegido.nombre, 'SIGKILL');
    actual = sinEl;
    sucesos.push({ tipo: 'sin-marcos', victima: elegido.nombre, residentes: cuantas, libres });
    if (elegido.nombre === quien) return { estado: actual, sucesos, marco: null };
  }
}
