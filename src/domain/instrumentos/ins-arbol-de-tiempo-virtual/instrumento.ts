/** Repartir el procesador con un reloj por tarea, y elegir con las reglas de CFS o con las de EEVDF. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { cumpleSusReglas, enOrden } from './arbol.ts';
import { escenarios } from './escenas.ts';
import { avanzar, claveDe, iniciar, leToca, listas, siguiente } from './maquina.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { examinar, piezas, piezasDe } from './piezas.ts';
import { describir, enMs, narrar } from './textos.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-arbol-de-tiempo-virtual',
  iniciar,
  reducir: avanzar,
  siguiente,
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: enMs },
  narrar: (suceso) => {
    const afectadas = piezasDe(suceso);
    return { texto: narrar(suceso), ...(afectadas.length === 0 ? {} : { piezas: afectadas }) };
  },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el árbol está ordenado, y ningún camino mide más del doble que otro',
      seCumple: ({ arbol }) => cumpleSusReglas(arbol),
    },
    {
      nombre: 'en el árbol están las que quieren correr, y nadie más',
      seCumple: (estado) => {
        const dentro = enOrden(estado.arbol).map(({ valor }) => valor);
        const quieren = listas(estado).map(({ nombre }) => nombre);
        return dentro.length === quieren.length && quieren.every((nombre) => dentro.includes(nombre));
      },
    },
    {
      nombre: 'cada nodo lleva el número de su tarea',
      seCumple: (estado) =>
        enOrden(estado.arbol).every(({ valor, clave }) =>
          estado.tareas.some((tarea) => tarea.nombre === valor && claveDe(estado, tarea) === clave),
        ),
    },
    {
      nombre: 'si alguien quiere correr, siempre hay alguien a quien elegir',
      seCumple: (estado) => listas(estado).length === 0 || leToca(estado) !== undefined,
    },
    {
      nombre: 'lo que ha corrido cada una suma el tiempo que ha estado ocupado el procesador',
      seCumple: ({ tareas, ratos }) =>
        tareas.reduce((suma, { corrido }) => suma + corrido, 0) ===
        ratos
          .filter(({ quien }) => quien !== null)
          .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0),
    },
  ],
};

const ficha: FichaDeMesa = {
  id: 'ins-arbol-de-tiempo-virtual',
  titulo: 'Un reloj para cada tarea',
  resumen:
    'Cada tarea tiene un reloj que avanza cuando corre, más despacio cuanto más pesa. El planificador intenta que todos marquen lo mismo. Se ve el árbol donde están ordenadas, a cuál se elige y por qué, con las reglas de CFS y con las de EEVDF.',
  representa: [
    'Los pesos son los cuarenta de la tabla de Linux, uno por cada valor de nice.',
    'CFS elige la que tiene menos tiempo virtual y le da una parte de 24 ms según su peso, nunca menos de 3. A la que ha dormido mucho le pone el reloj 12 ms por detrás de la más atrasada.',
    'EEVDF descarta a las que han corrido más de lo que les tocaba. De las demás, elige la que tiene el plazo más próximo.',
    'El árbol es rojinegro de verdad. La que va a correr sale de él y vuelve a entrar al acabar, y en cada paso se gira y se pinta lo que haga falta.',
  ],
  omite: [
    'Los 24 y los 3 ms son los de Linux 6.5 con ocho procesadores o más. Con menos, los dos bajan, y en otras versiones eran otros.',
    'Linux mira el reloj cada cierto tiempo, y una porción puede alargarse hasta el siguiente aviso. Aquí se corta en su sitio.',
    'Aquí la que duerme sale del árbol en ese instante. Linux deja dentro un rato a la que había corrido de más, y el efecto en su cuenta es parecido.',
    'En EEVDF, a la que despierta se le guarda lo que se le debía, y para eso alguna vez habría que atrasar su reloj. Aquí no baja nunca de lo que marcaba.',
    'Hay un solo procesador. Los grupos de tareas y el reparto entre procesadores quedan fuera.',
  ],
  fuentes: [{ recurso: '03-libro-2023-ostep-09-cpu-sched-lottery', lugar: '§9.7 y §9.8, figuras 9.4 y 9.5' }],
};

export const mesaDelTiempoVirtual: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDelTiempoVirtual);
