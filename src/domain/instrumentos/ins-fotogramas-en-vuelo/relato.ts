/** Lo que se cuenta de cada momento en el que pasa algo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'sale':
      return {
        texto: `Sale el ${String(suceso.numero)}, ${String(suceso.tarda)} ms después de que la CPU lo empezara.`,
        piezas: ['gpu', 'vuelo', 'ritmo', 'tarda', 'parada'],
      };
    case 'listo':
      return {
        texto: `La CPU tiene listo el ${String(suceso.numero)}${suceso.seHaAtascado ? ', con el que se había atascado' : ''}.`,
        piezas: ['cpu', 'vuelo'],
      };
    case 'dibuja':
      return {
        texto: `La GPU se pone con ${suceso.reciente ? 'él' : `el ${String(suceso.numero)}`}.`,
        piezas: ['gpu', 'vuelo'],
      };
    case 'gpu-parada':
      return { texto: 'La GPU se queda sin nada que hacer.', piezas: ['gpu'] };
    case 'empieza':
      return {
        texto: `La CPU empieza a preparar el fotograma ${String(suceso.numero)}.`,
        piezas: ['cpu', 'vuelo'],
      };
    case 'cpu-espera':
      return {
        texto: `No puede empezar el ${String(suceso.numero)}, porque ya hay ${suceso.enVuelo === 1 ? 'uno' : String(suceso.enVuelo)} en vuelo.`,
        piezas: ['cpu', 'vuelo'],
      };
    case 'no-procede':
      return { texto: 'Ya han salido todos.', piezas: ['gpu'] };
  }
}

export const describir = (_: Accion, { ahora }: Estado): string =>
  ahora === null ? 'Empezar' : 'Seguir hasta que pase algo';
