/** Lo que se puede tocar: cada hilo, cada jugada, los sitios por los que pasan y las cuentas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { HILOS, JUGADORES } from './turnos.ts';
import type { Estado, Hilo, Jugada, Reparto } from './turnos.ts';

export const idDeHilo = (id: number): IdPieza => `hilo-${id}`;
export const idDeJugada = (de: number): IdPieza => `jugada-${de + 1}`;
export const piezas = ({ reparto, hilos }: Estado): readonly IdPieza[] => [
  'contestadas',
  ...hilos.map(({ id }) => idDeHilo(id)),
  ...(reparto === 'mitades' ? ['cola'] : []),
  'nucleo',
  'cuentas',
];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const cuantas = (cuenta: number, una: string, varias: string): string =>
  `${cuenta} ${cuenta === 1 ? una : varias}`;
export const deQuien = (de: number): string => JUGADORES[de] ?? `el jugador ${de + 1}`;
/** Con la cola, el que lee no lleva número, y los otros van del 1 al 4. */
export const numeroDe = (reparto: Reparto, id: number): number => (reparto === 'mitades' ? id : id + 1);
export const nombreDe = (reparto: Reparto, id: number): string =>
  numeroDe(reparto, id) === 0 ? 'el de la red' : `el hilo ${numeroDe(reparto, id)}`;
export const enMayuscula = (texto: string): string =>
  texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

/* — Los hilos ——————————————————————————————————————————————————————————————————————— */

export function queHace({ reparto }: Pick<Estado, 'reparto'>, { donde, con, dormido }: Hilo): string {
  switch (donde) {
    case 'fila':
      return reparto === 'mitades' ? 'duerme hasta que haya algo en la cola' : 'duerme hasta que le toque';
    case 'avisado':
      return 'le han avisado, y se está despertando';
    case 'puesto':
      return dormido ? 'duerme en `epoll_wait`' : 'en `epoll_wait`, y hay algo que leer';
    case 'contesta':
      return `tiene la jugada de ${deQuien(con?.de ?? 0)}`;
  }
}
const QUE_ES: Readonly<Record<Reparto, string>> = {
  mitades: 'Saca una jugada de la cola, la contesta y pide que se siga vigilando esa conexión.',
  lider: 'Todos hacen lo mismo. El que coge una jugada deja el puesto a otro y la contesta él.',
  todos: 'Los cuatro esperan a la vez en `epoll_wait`, y el núcleo despierta a uno por jugada.',
};
const elHilo = (estado: Estado, hilo: Hilo): PiezaViva => ({
  id: idDeHilo(hilo.id),
  padre: null,
  nombre: enMayuscula(nombreDe(estado.reparto, hilo.id)),
  valor: queHace(estado, hilo),
  explicacion: hilo.soloLee
    ? 'Solo está para la red. Lee lo que llega, lo mete en la cola y avisa.'
    : QUE_ES[estado.reparto],
  partes: hilo.con === null ? [] : [idDeJugada(hilo.con.de)],
  relaciones: [],
});

/* — Las jugadas ————————————————————————————————————————————————————————————————————— */

type Sitio = 'nucleo' | 'cola' | 'contestadas';
const DONDE_ESTA: Readonly<Record<Sitio | 'hilo', string>> = {
  nucleo: 'ha llegado y nadie la ha leído',
  cola: 'leída, y esperando en la cola',
  hilo: 'la está contestando un hilo',
  contestadas: 'contestada',
};
function laJugada(estado: Estado, id: IdPieza): PiezaViva | null {
  const es = ({ de }: Jugada): boolean => idDeJugada(de) === id;
  const sitios: readonly Sitio[] = ['nucleo', 'cola', 'contestadas'];
  const sitio = sitios.find((uno) => estado[uno].some(es));
  const hilo = estado.hilos.find(({ con }) => con !== null && es(con));
  const jugada = sitio === undefined ? hilo?.con : estado[sitio].find(es);
  if (jugada === undefined || jugada === null) return null;
  return {
    id,
    padre: sitio ?? (hilo === undefined ? null : idDeHilo(hilo.id)),
    nombre: `La jugada de ${deQuien(jugada.de)}`,
    valor: `${DONDE_ESTA[sitio ?? 'hilo']}, ${cuantas(jugada.despertares, 'despertar', 'despertares')}`,
    explicacion:
      'Lo que más tarda, si la jugada es corta, es despertar a un hilo. Se cuentan los que se han despertado mientras ella esperaba.',
    partes: [],
    relaciones: [],
  };
}

/* — Los sitios y las cuentas ———————————————————————————————————————————————————————— */

const jugadas = (cuenta: number): string => cuantas(cuenta, 'jugada', 'jugadas');
const deElla = (lista: readonly Jugada[]): readonly IdPieza[] => lista.map(({ de }) => idDeJugada(de));

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { reparto, hilos, nucleo, cola, contestadas, cuentas, tandas } = estado;
  const nadie = !hilos.some(({ donde }) => donde === 'puesto');
  switch (id) {
    case 'nucleo':
      return {
        id,
        padre: null,
        nombre: 'Lo que ha llegado',
        valor: `${jugadas(nucleo.length)} sin leer${nadie ? ', y nadie esperando' : ''}`,
        explicacion:
          'Están en el núcleo, cada una en su conexión. El servidor no sabe que han llegado hasta que alguien vuelve de `epoll_wait`.',
        cifras: [cifra('Por llegar', String(tandas.reduce((suma, una) => suma + una, 0)))],
        partes: deElla(nucleo),
        relaciones: [],
      };
    case 'cola':
      return reparto === 'mitades'
        ? {
            id,
            padre: null,
            nombre: 'La cola',
            valor: jugadas(cola.length),
            explicacion:
              'El servidor puede contarlas, adelantar a una o tirar otra. Por cada una se pide memoria.',
            partes: deElla(cola),
            relaciones: [],
          }
        : null;
    case 'contestadas':
      return {
        id,
        padre: null,
        nombre: 'Las contestadas',
        valor: jugadas(contestadas.length),
        explicacion:
          'Van por el orden en que salió la respuesta, que con varios hilos puede no ser el de llegada.',
        partes: deElla(contestadas),
        relaciones: [],
      };
    case 'cuentas':
      return {
        id,
        padre: null,
        nombre: 'Lo que ha costado',
        valor: `entra ${cuentas.entra} veces al núcleo, se duerme ${cuentas.duerme} y pide memoria ${cuentas.pide}`,
        explicacion:
          'Es lo que se midió en el capítulo con cada servidor, y allí sale dividido entre las jugadas. Dormirse y despertar es un cambio de contexto.',
        partes: [],
        relaciones: [],
      };
    default: {
      const hilo = hilos.find((uno) => idDeHilo(uno.id) === id);
      return hilo === undefined ? laJugada(estado, id) : elHilo(estado, hilo);
    }
  }
}

/** Todas, también las jugadas, que son parte de donde estén. */
export const todas = (estado: Estado): readonly IdPieza[] =>
  piezas(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

/** Los que contestan, sin el que solo lee. */
export const losQueContestan = ({ hilos }: Pick<Estado, 'hilos'>): readonly Hilo[] => hilos.slice(-HILOS);
