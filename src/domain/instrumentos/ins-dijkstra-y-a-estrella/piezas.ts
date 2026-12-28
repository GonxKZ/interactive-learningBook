/** Las piezas del plano: las esquinas, la cola, las que se han cerrado y el camino. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { colaDe, faltaDesde, haLlegado, tarda } from './busqueda.ts';
import type { EnCola } from './busqueda.ts';
import { columnaDe, ESQUINAS, filaDe, LLEGADA, SALIDA } from './ciudad.ts';
import type { Esquina } from './ciudad.ts';
import type { Estado } from './motor.ts';
import { cuantas } from './palabras.ts';

export const deEsquina = (esquina: Esquina): string => `esquina-${esquina}`;

const TODAS = [
  ...Array.from({ length: ESQUINAS }, (_, esquina) => deEsquina(esquina)),
  ...['cola', 'cerradas', 'camino'],
];
export const piezas = (): readonly string[] => TODAS;

export type Como = 'cortada' | 'cerrada' | 'en-cola' | 'sin-ver';

export function comoEsta({ cortadas, cerradas, lleva }: Estado, esquina: Esquina): Como {
  if (cortadas.includes(esquina)) return 'cortada';
  if (cerradas.includes(esquina)) return 'cerrada';
  return (lleva[esquina] ?? null) === null ? 'sin-ver' : 'en-cola';
}

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

const COMO_SE_LLAMA = (esquina: Esquina): string =>
  esquina === SALIDA
    ? 'La salida'
    : esquina === LLEGADA
      ? 'La llegada'
      : `La esquina de la fila ${filaDe(esquina) + 1}, columna ${columnaDe(esquina) + 1}`;

/** «45 + 30 = 75», o solo lo que se lleva si no falta nada o no hay pista. */
export const escribirSuma = ({ lleva, falta }: EnCola): string =>
  falta === 0 ? String(lleva) : `${lleva} + ${falta} = ${lleva + falta}`;

function examinarEsquina(estado: Estado, esquina: Esquina): PiezaViva {
  const [suyo, falta] = [estado.lleva[esquina] ?? 0, faltaDesde(esquina, estado.porCalle)];
  const nombre = COMO_SE_LLAMA(esquina);
  const id = deEsquina(esquina);
  switch (comoEsta(estado, esquina)) {
    case 'cortada':
      return suelta(id, nombre, 'cortada', 'Por aquí no se puede pasar, y la pista no lo sabe.');
    case 'sin-ver':
      return suelta(id, nombre, 'sin ver', 'Todavía no se ha encontrado ningún camino hasta ella.');
    case 'cerrada':
      return suelta(
        id,
        nombre,
        `cerrada, a ${suyo} segundos de la salida`,
        'Ya no se vuelve a mirar. Con una pista que no se pasa, no hay un camino mejor.',
      );
    case 'en-cola':
      return suelta(
        id,
        nombre,
        `en la cola, con ${suyo + falta}`,
        estado.porCalle === 0
          ? 'Son los segundos desde la salida por el mejor camino visto. Puede aparecer otro mejor.'
          : `Son ${suyo} segundos desde la salida por el mejor camino visto, y ${falta} que faltan como poco según la pista.`,
      );
  }
}

/** Lo que pone de la cola. Cuando se ha llegado, lo que queda en ella ya no sirve. */
export function escribirCola(estado: Estado): string {
  if (haLlegado(estado)) return 'ya no hace falta';
  const [primera] = colaDe(estado);
  return primera === undefined ? 'vacía' : `sale la de ${escribirSuma(primera)}`;
}

/** Lo que pone del camino. */
export function escribirCamino(estado: Estado): string {
  const tiempo = tarda(estado);
  if (tiempo !== null) return `${tiempo} segundos`;
  return colaDe(estado).length === 0 ? 'no lo hay' : 'sin encontrar';
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'cola':
      return suelta(
        id,
        'La cola',
        escribirCola(estado),
        estado.porCalle === 0
          ? 'Sale siempre la que está más cerca de la salida.'
          : 'Sale siempre la que menos suma entre lo que se lleva y lo que falta.',
      );
    case 'cerradas':
      return suelta(
        id,
        'Las cerradas',
        cuantas(estado.cerradas.length, 'cerrada', 'cerradas'),
        `De ${ESQUINAS - estado.cortadas.length} por las que se puede pasar. Cuantas menos haya que cerrar, antes acaba la búsqueda.`,
      );
    case 'camino':
      return suelta(
        id,
        'El camino',
        escribirCamino(estado),
        'Se sabe cuando sale la llegada, y se recorre hacia atrás, de cada esquina a la que la mejoró.',
      );
    default: {
      const [, numero] = /^esquina-(0|[1-9]\d?)$/u.exec(id) ?? [];
      return numero === undefined || Number(numero) >= ESQUINAS
        ? null
        : examinarEsquina(estado, Number(numero));
    }
  }
}
