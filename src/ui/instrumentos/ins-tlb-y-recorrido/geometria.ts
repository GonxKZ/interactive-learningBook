/** Qué se dibuja de cada página y de cada hueco de la TLB. Lo que ha pasado lo sabe el motor; aquí se ordena. */
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import {
  cuantasPaginas,
  cuantosAccesos,
  leerAcceso,
} from '#dominio/instrumentos/ins-tlb-y-recorrido/recorrido.ts';
import type { Recorrido } from '#dominio/instrumentos/ins-tlb-y-recorrido/recorrido.ts';

/** Una barra por cada grupo de lecturas iguales: alta si han fallado y baja si han acertado. */
export interface Barra {
  readonly falla: boolean;
  readonly cuantas: number;
}

export interface PaginaDibujada {
  readonly pagina: number;
  /** El lugar de su traducción en la TLB, contando desde 0. */
  readonly hueco: number | null;
  /** La última que se ha leído. */
  readonly leyendo: boolean;
  /** En la que cae la lectura que viene. */
  readonly viene: boolean;
  readonly barras: readonly Barra[];
  /** Lecturas que le quedan. */
  readonly faltan: number;
}

/** Cuántas veces se lee cada página en todo el recorrido. */
function lecturasDeCadaPagina(recorrido: Recorrido): readonly number[] {
  const veces = Array.from({ length: cuantasPaginas(recorrido) }, () => 0);
  for (let numero = 0; numero < cuantosAccesos(recorrido); numero += 1) {
    const { pagina } = leerAcceso(recorrido, numero);
    veces[pagina] = (veces[pagina] ?? 0) + 1;
  }
  return veces;
}

const barrasDe = ({ visitas }: Estado, pagina: number): readonly Barra[] =>
  visitas
    .filter((visita) => visita.pagina === pagina)
    .flatMap(({ leidas, fallos }) => [
      { falla: true, cuantas: fallos },
      { falla: false, cuantas: leidas - fallos },
    ])
    .filter(({ cuantas }) => cuantas > 0);

export function paginasDibujadas(estado: Estado): readonly PaginaDibujada[] {
  const { recorrido, entradas, hechos, ultimo } = estado;
  const viene = hechos < cuantosAccesos(recorrido) ? leerAcceso(recorrido, hechos).pagina : null;
  return lecturasDeCadaPagina(recorrido).map((veces, pagina) => {
    const barras = barrasDe(estado, pagina);
    const hueco = entradas.findIndex((entrada) => entrada?.pagina === pagina);
    return {
      pagina,
      hueco: hueco < 0 ? null : hueco,
      leyendo: ultimo?.pagina === pagina,
      viene: viene === pagina,
      barras,
      faltan: veces - barras.reduce((suma, { cuantas }) => suma + cuantas, 0),
    };
  });
}

/** El hueco que se vaciará en el próximo fallo, si se sabe de antemano: no queda ninguno libre y no se elige al azar. */
export function elSiguienteEnSalir({ entradas, reemplazo }: Estado): number | null {
  if (reemplazo === 'al-azar') return null;
  let antiguo: number | null = null;
  let desde = Number.POSITIVE_INFINITY;
  for (const [lugar, entrada] of entradas.entries()) {
    if (entrada === null) return null;
    if (entrada.usada < desde) [antiguo, desde] = [lugar, entrada.usada];
  }
  return antiguo;
}

const EN_UN_RENGLON = 8;
/** Cuántas cosas van en cada renglón: todas si caben en un teléfono y, si no, en dos renglones parejos. */
export const porRenglon = (cuantas: number): number =>
  cuantas <= EN_UN_RENGLON ? cuantas : Math.ceil(cuantas / 2);

/** El bucle, como se escribe en C. */
export function elBucle({ recorrido }: Pick<Configuracion, 'recorrido'>): readonly string[] {
  if (recorrido.forma === 'array') {
    const { enteros, paso } = recorrido;
    return [`for (i = 0; i < ${enteros}; i += ${paso})`, 's += v[i];'];
  }
  const filas = `for (f = 0; f < ${recorrido.filas}; f++)`;
  const columnas = `for (c = 0; c < ${recorrido.columnas}; c++)`;
  return [...(recorrido.orden === 'por-filas' ? [filas, columnas] : [columnas, filas]), 's += a[f][c];'];
}
