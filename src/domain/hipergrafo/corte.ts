/**
 * El corte: la historia dibujada como una sección geológica.
 *
 * Abajo está el silicio y arriba la GPU: cada volumen del libro es un estrato y cada hito se deposita
 * en el estrato del volumen que lo cuenta, en su año. Dentro de un estrato, los hitos se reparten en
 * filas para que dos marcas no caigan demasiado cerca. Cuando un hito resuelve el problema que dejó el
 * anterior de su fila, los une un hilo: así se ve, sin tocar nada, cómo una idea empuja a la siguiente.
 *
 * El reparto en filas usa siempre el menor número posible de filas: solo abre una nueva cuando todas
 * las del estrato tienen un hito demasiado reciente. Entre las filas libres, prefiere la que continúa
 * un problema que este hito resuelve.
 */
import { VOLUMENES } from '../compartido/identificadores.ts';
import type { NumeroDeVolumen } from '../compartido/identificadores.ts';
import { consecuentesDe } from './consultas.ts';
import type { HistoriaIndexada, Vinculo } from './consultas.ts';
import type { Hito, TipoDeArista } from './hipergrafo.ts';

export interface OpcionesDelCorte {
  /** Años que deben separar a dos hitos para que compartan fila. */
  readonly separacion: number;
  /** Qué vínculos tienden hilo. Sin él, los que van de un problema a su solución. */
  readonly tiposDeHilo?: readonly TipoDeArista[];
}

export interface Ubicacion {
  readonly hito: Hito;
  readonly estrato: NumeroDeVolumen;
  /** Fila dentro del estrato, contando desde abajo. */
  readonly fila: number;
}

export interface Estrato {
  readonly volumen: NumeroDeVolumen;
  /** Filas que ocupa; un estrato sin hitos conserva una, vacía. */
  readonly filas: number;
}

/** Un tramo de hilo: dos hitos seguidos de una fila, el segundo resuelve lo que dejó el primero. */
export interface Hilo {
  readonly vinculo: Vinculo;
  readonly estrato: NumeroDeVolumen;
  readonly fila: number;
}

export interface Corte {
  /** De abajo arriba: del volumen I al VIII. */
  readonly estratos: readonly Estrato[];
  /** En el orden de la historia. */
  readonly ubicaciones: readonly Ubicacion[];
  /** En el orden en que se tienden, que es el del hito al que llegan. */
  readonly hilos: readonly Hilo[];
  readonly ubicacion: (id: string) => Ubicacion | null;
}

/** El último hito de cada fila de un estrato, de abajo arriba. */
type Filas = Hito[];

export function cortar(
  historia: HistoriaIndexada,
  estratoDe: (hito: Hito) => NumeroDeVolumen,
  opciones: OpcionesDelCorte,
): Corte {
  const { separacion, tiposDeHilo = ['problem_to_solution'] } = opciones;
  if (!(separacion > 0)) {
    throw new RangeError(`La separación entre hitos de una fila debe ser positiva, y es ${separacion}`);
  }
  const filasDe = new Map<NumeroDeVolumen, Filas>();
  const ubicaciones: Ubicacion[] = [];
  const hilos: Hilo[] = [];

  for (const hito of historia.hitos) {
    const estrato = estratoDe(hito);
    let filas = filasDe.get(estrato);
    if (filas === undefined) {
      filas = [];
      filasDe.set(estrato, filas);
    }

    // Una fila está libre si su último hito queda lo bastante atrás. Entre las libres, la que acaba
    // en un problema que este hito resuelve; si hay varias, la del problema más reciente y, a igual
    // año, la más baja.
    let fila = -1;
    let continua: Hilo | null = null;
    for (const [indice, ultimo] of filas.entries()) {
      if (hito.anio - ultimo.anio < separacion) continue;
      if (fila === -1) fila = indice;
      const vinculo = consecuentesDe(historia, ultimo.id, { tipos: tiposDeHilo }).find(
        (candidato) => candidato.hacia === hito,
      );
      if (vinculo !== undefined && (continua === null || ultimo.anio > continua.vinculo.desde.anio)) {
        continua = { vinculo, estrato, fila: indice };
      }
    }
    if (continua !== null) {
      fila = continua.fila;
      hilos.push(continua);
    } else if (fila === -1) {
      fila = filas.length;
    }
    filas[fila] = hito;
    ubicaciones.push({ hito, estrato, fila });
  }

  const porId = new Map<string, Ubicacion>(ubicaciones.map((ubicacion) => [ubicacion.hito.id, ubicacion]));
  return {
    estratos: VOLUMENES.map((volumen) => ({
      volumen,
      filas: Math.max(1, filasDe.get(volumen)?.length ?? 0),
    })),
    ubicaciones,
    hilos,
    ubicacion: (id) => porId.get(id) ?? null,
  };
}
