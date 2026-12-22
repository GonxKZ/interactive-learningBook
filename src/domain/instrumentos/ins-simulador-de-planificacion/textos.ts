/** Lo que se lee del simulador: cada paso, antes y después de darlo. */
import { COLA_ALTA, leToca, listos } from './maquina.ts';
import type { Accion, Estado, Politica, Suceso } from './maquina.ts';

export const conComa = (numero: number, decimales = 1): string =>
  String(Math.round(numero * 10 ** decimales) / 10 ** decimales).replace('.', ',');

export const enMs = (numero: number): string => `${conComa(numero)} ms`;

export const NOMBRES: Readonly<Record<Politica, string>> = {
  fifo: 'Por orden de llegada',
  sjf: 'El más corto primero',
  stcf: 'Al que menos le quede',
  turnos: 'Por turnos',
  mlfq: 'Varias colas que aprenden',
  loteria: 'Por sorteo',
  pasos: 'Por pasos',
  'a-mano': 'Eliges tú',
};

/** Por qué le toca a ese y no a otro. */
function porQue(estado: Estado, nombre: string): string {
  const candidatos = listos(estado);
  if (candidatos.length === 1) return 'porque no hay nadie más';
  const elegido = candidatos.find((trabajo) => trabajo.nombre === nombre);
  switch (estado.reglas.politica) {
    case 'fifo':
      return 'porque es el que lleva más tiempo en la cola';
    case 'sjf':
      return 'porque es el más corto de los que hay';
    case 'stcf':
      return 'porque es al que menos le queda';
    case 'turnos':
      return 'porque es el primero de la cola';
    case 'mlfq':
      return `porque es el primero de la cola ${elegido?.nivel ?? COLA_ALTA}`;
    case 'loteria':
      return 'porque ha salido uno de sus billetes';
    case 'pasos':
      return 'porque lleva el recuento más bajo';
    case 'a-mano':
      return 'porque lo has elegido tú';
  }
}

export function describir({ elige }: Accion, estado: Estado): string {
  if (elige === null) return 'El procesador se queda parado hasta que llegue alguien';
  return listos(estado).some(({ nombre }) => nombre === elige)
    ? `Corre ${elige}, ${porQue(estado, elige)}`
    : `Correría ${elige}, que no está en la cola`;
}

function final(suceso: Extract<Suceso, { tipo: 'corre' }>): string {
  switch (suceso.motivo) {
    case 'acaba':
      return ' y termina';
    case 'espera':
      return ` y suelta el procesador para esperar ${enMs(suceso.cuanto)} al disco`;
    case 'retiene':
      return ` y espera ${enMs(suceso.cuanto)} al disco sin soltar el procesador`;
    case 'turno':
      return ' y se le acaba el turno';
    case 'baja':
      return ` y agota su cupo, así que baja a la cola ${suceso.cuanto}`;
    case 'mira':
      return '';
  }
}

export function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'corre': {
      const cambio = suceso.cambio === 0 ? '' : `Cambiar de trabajo cuesta ${enMs(suceso.cambio)}. `;
      return `${cambio}${suceso.quien} corre del ${suceso.desde} al ${suceso.hasta}${final(suceso)}.`;
    }
    case 'parado':
      return `El procesador está parado del ${suceso.desde} al ${suceso.hasta}, porque no hay nadie listo.`;
    case 'llega':
      return `En el ${suceso.cuando} llega ${suceso.quien}.`;
    case 'vuelve':
      return `En el ${suceso.cuando} contesta el disco, y ${suceso.quien} vuelve a la cola.`;
    case 'impulso':
      return `En el ${suceso.cuando} suben todos a la cola ${COLA_ALTA}.`;
    case 'no-le-toca':
      if (suceso.leToca !== null)
        return suceso.quien === null
          ? `El procesador no se puede quedar parado, porque ${suceso.leToca} está en la cola.`
          : `No es el turno de ${suceso.quien}. El siguiente es ${suceso.leToca}.`;
      return suceso.quien === null
        ? 'Ya han terminado todos.'
        : `${suceso.quien} no está en la cola, y no hay nadie más.`;
  }
}

export const quienSigue = (estado: Estado): string => {
  const toca = leToca(estado);
  return toca === undefined ? 'nadie' : toca.nombre;
};
