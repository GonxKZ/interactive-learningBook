/** Repartir el procesador con un reloj por tarea, y elegir con las reglas de CFS o con las de EEVDF. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { alturaNegra, enOrden } from './arbol.ts';
import { escenarios } from './escenas.ts';
import { avanzar, enArbol, iniciar, leToca, listas, siguiente } from './maquina.ts';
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
      seCumple: (estado) => {
        const arbol = enArbol(estado);
        const claves = enOrden(arbol).map(({ clave }) => clave);
        return (
          arbol?.rojo !== true &&
          alturaNegra(arbol) !== null &&
          claves.every((clave, lugar) => lugar === 0 || clave >= (claves[lugar - 1] ?? clave))
        );
      },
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
    'El árbol es rojinegro de verdad: se colorea y se equilibra al insertar cada tarea.',
  ],
  omite: [
    'El árbol se construye de nuevo en cada paso, metiendo las tareas en orden. El de Linux se va retocando, y puede tener otra forma igual de válida.',
    'Los 24 y los 3 ms son los de Linux 6.5 con ocho procesadores o más. Con menos, los dos bajan, y en otras versiones eran otros.',
    'Linux mira el reloj cada cierto tiempo, y una porción puede alargarse hasta el siguiente aviso. Aquí se corta en su sitio.',
    'Aquí la que duerme sale del árbol en ese instante. Linux deja dentro un rato a la que había corrido de más, y el efecto en su cuenta es parecido.',
    'Hay un solo procesador. Los grupos de tareas y el reparto entre procesadores quedan fuera.',
  ],
  fuentes: [{ recurso: '03-libro-2023-ostep-09-cpu-sched-lottery', lugar: '§9.7 y §9.8, figuras 9.4 y 9.5' }],
};

export const mesaDelTiempoVirtual: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDelTiempoVirtual);
