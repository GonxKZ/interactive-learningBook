/** Cómo se cuenta cada paso. */
import { cuantas, deQuien, enMayuscula, nombreDe } from './piezas.ts';
import type { Accion, Estado, Suceso } from './turnos.ts';

const enLista = new Intl.ListFormat('es');
const laDe = (de: number): string => `la jugada de ${deQuien(de)}`;

export function contar(suceso: Suceso, { reparto }: Pick<Estado, 'reparto'>): string {
  const el = (id: number): string => nombreDe(reparto, id);
  const El = (id: number): string => enMayuscula(el(id));
  switch (suceso.tipo) {
    case 'llegan': {
      const { jugadas, hayQuienLea } = suceso;
      const de = enLista.format(jugadas.map(deQuien));
      return `${jugadas.length === 1 ? 'Llega la jugada' : 'Llegan a la vez las jugadas'} de ${de}. ${
        hayQuienLea
          ? 'El núcleo despierta a quien esperaba.'
          : 'No hay nadie esperando a la red, y se queda en el núcleo.'
      }`;
    }
    case 'coge': {
      const lee = `${El(suceso.hilo)} ${suceso.dormia ? 'se despierta y lee' : 'lee'} ${laDe(suceso.de)}`;
      if (suceso.reparto === 'todos') return `${lee}. La contesta él, y los demás siguen esperando.`;
      return suceso.avisa === null
        ? `${lee}. Deja el puesto, y no hay nadie en la fila para ocuparlo.`
        : `${lee}. Deja el puesto, avisa ${alHilo(el(suceso.avisa))} y se queda con ella.`;
    }
    case 'encola':
      return `${El(suceso.hilo)} lee ${laDe(suceso.de)}, pide memoria para ella y la mete en la cola. ${
        suceso.avisa === null
          ? 'No queda nadie dormido a quien avisar.'
          : `Avisa ${alHilo(el(suceso.avisa))}.`
      }`;
    case 'saca':
      return `${El(suceso.hilo)} se ha despertado y saca de la cola ${laDe(suceso.de)}.`;
    case 'asciende':
      return `${El(suceso.hilo)} se ha despertado y ocupa el puesto. ${
        suceso.quedan === 0
          ? 'No hay nada que leer, y se duerme en `epoll_wait`.'
          : `${suceso.quedan === 1 ? 'Le espera una jugada' : `Le esperan ${suceso.quedan} jugadas`}.`
      }`;
    case 'tarde':
      return `${El(suceso.hilo)} se ha despertado, y ${
        suceso.reparto === 'lider' ? 'el puesto ya está ocupado' : 'otro se ha llevado la jugada'
      }. Vuelve a dormirse.`;
    case 'contesta': {
      const despues = {
        fila: 'vuelve a la fila',
        puesto:
          suceso.reparto === 'lider' ? 'el puesto está vacante y lo ocupa' : 'vuelve a esperar a la red',
        sigue: 'saca otra de la cola sin dormirse',
      } as const;
      return `${El(suceso.hilo)} contesta ${aLaDe(suceso.de)}, y ${despues[suceso.despues]}.`;
    }
    case 'nada':
      return 'Ese hilo no puede seguir ahora.';
  }
}
/** «al hilo 2» y no «a el hilo 2». */
const alHilo = (quien: string): string => (quien.startsWith('el ') ? `al ${quien.slice(3)}` : `a ${quien}`);
const aLaDe = (de: number): string => `a ${deQuien(de)}`;

export function describir(accion: Accion, { reparto, hilos, tandas }: Estado): string {
  if (accion.tipo === 'llega')
    return tandas[0] === undefined
      ? 'No llega nada'
      : `Llega${tandas[0] === 1 ? '' : 'n'} ${cuantas(tandas[0], 'jugada', 'jugadas')}`;
  const hilo = hilos.find(({ id }) => id === accion.id);
  const hace = { fila: 'espera', avisado: 'se despierta', puesto: 'lee', contesta: 'contesta' } as const;
  return `${enMayuscula(nombreDe(reparto, accion.id))} ${hace[hilo?.donde ?? 'fila']}`;
}
