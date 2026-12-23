/** Cómo se cuenta lo que hacen las tareas. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { idDeTarea } from './piezas-de-la-historia.ts';
import { cuandoCoinciden } from './piezas.ts';
import { elegida, proximo, type Accion, type Estado, type Suceso } from './simulacion.ts';

const NO_EXISTE = 'No hay ninguna tarea con ese número';

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'corre':
      return {
        texto: `Corre «${suceso.nombre}» del ${suceso.desde} al ${suceso.hasta}.`,
        piezas: ['reloj', idDeTarea(suceso.tarea)],
      };
    case 'descansa':
      return {
        texto: `Nadie tiene nada que hacer del ${suceso.desde} al ${suceso.hasta}, y el procesador descansa.`,
        piezas: ['reloj', 'procesador'],
      };
    case 'acaba':
      return {
        texto: `Acaba «${suceso.nombre}» en el ${suceso.ahora}, a los ${suceso.respuesta} ms de llegar.`,
        piezas: [idDeTarea(suceso.tarea)],
      };
    case 'incumple':
      return {
        texto: `Vence en el ${suceso.ahora} el plazo de «${suceso.nombre}», y le ${suceso.faltaba === 1 ? 'faltaba' : 'faltaban'} ${suceso.faltaba} ms de trabajo. Lo que no ha hecho se tira.`,
        piezas: [idDeTarea(suceso.tarea)],
      };
    case 'llega': {
      const id = idDeTarea(suceso.tarea);
      return {
        texto: `Llega en el ${suceso.ahora} otro trabajo para «${suceso.nombre}», que tiene que estar en el ${suceso.plazo}.`,
        piezas: [id, `${id}/plazo`],
      };
    }
    case 'se-alarga': {
      const id = idDeTarea(suceso.tarea);
      return {
        texto: `El trabajo de «${suceso.nombre}» necesita 1 ms más de lo que decía la cuenta. Le quedan ${suceso.queda}.`,
        piezas: [id, `${id}/trabajo`],
      };
    }
    case 'ya-habia-acabado':
      return { texto: `No hay nada que alargar, porque «${suceso.nombre}» ya ha acabado su trabajo.` };
    case 'no-existe':
      return { texto: `${NO_EXISTE}.` };
    case 'se-acabo':
      return {
        texto:
          suceso.ahora >= suceso.coinciden
            ? 'Todas han vuelto a llegar a la vez. Desde aquí se repite todo lo que has visto.'
            : `La historia se para en el ${suceso.ahora}, sin repetirse todavía. ${cuandoCoinciden(suceso.coinciden)}`,
      };
  }
}

export function describir(accion: Accion, estado: Estado): string {
  const { tareas, ahora, hasta } = estado;
  if (accion.tipo === 'alargar') {
    const nombre = tareas[accion.tarea]?.nombre;
    return nombre === undefined ? NO_EXISTE : `Se alarga 1 ms el trabajo de «${nombre}»`;
  }
  if (ahora >= hasta) return 'No queda nada por ocurrir';
  const quien = elegida(estado);
  return quien === null
    ? `El procesador descansa hasta el ${proximo(estado)}`
    : `Corre «${tareas[quien]?.nombre ?? ''}» hasta el ${proximo(estado)}`;
}
