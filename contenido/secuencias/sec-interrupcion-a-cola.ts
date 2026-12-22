import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los instantes son los tics que imprime ejemplos/rtos-por-dentro/manejador-que-espera/bien.c. */
const secuencia: Secuencia = {
  id: 'sec-interrupcion-a-cola',
  titulo: 'El manejador avisa y otra tarea espera',
  unidadDeTiempo: 'tics',
  participantes: [
    {
      id: 'motor',
      nombre: 'motor',
      queEs: 'La tarea más urgente. Da un paso en cada tic.',
      termino: 'tarea',
    },
    {
      id: 'manejador',
      nombre: 'manejador',
      queEs: 'El código de la interrupción. No es una tarea y no puede esperar.',
      termino: 'manejador-de-interrupcion',
    },
    {
      id: 'cola',
      nombre: 'cola',
      queEs: 'Los huecos donde se dejan los avisos, y la lista de quien los espera.',
    },
    {
      id: 'lectora',
      nombre: 'lectora',
      queEs: 'Una tarea menos urgente que hace el trabajo largo.',
      termino: 'tarea',
    },
  ],
  intercambios: [
    {
      id: 'escucha',
      de: 'lectora',
      a: 'cola',
      sale: 0,
      llega: 0,
      texto: 'recibir()',
      explicacion: 'La cola está vacía, así que la tarea se bloquea y queda apuntada en ella.',
    },
    {
      id: 'interrumpe',
      de: 'motor',
      a: 'manejador',
      sale: 2,
      llega: 2,
      texto: 'interrupción',
      explicacion:
        'Llega mientras corre el motor, que se queda parado entre dos instrucciones hasta que el manejador termine.',
    },
    {
      id: 'deja-aviso',
      de: 'manejador',
      a: 'cola',
      sale: 2.2,
      llega: 2.2,
      texto: 'aviso «c»',
      explicacion: 'Copia un dato en un hueco. Si no hubiera ninguno libre, volvería sin esperar.',
    },
    {
      id: 'despierta',
      de: 'cola',
      a: 'lectora',
      sale: 2.4,
      llega: 2.4,
      texto: 'ya puedes',
      explicacion:
        'La lectora pasa de bloqueada a lista. No corre todavía, porque el motor tiene más prioridad.',
    },
  ],
  actividades: [
    {
      id: 'motor-corre',
      de: 'motor',
      desde: 0,
      hasta: 8,
      texto: 'un paso en cada tic',
      explicacion: 'No se pierde ninguno, ni siquiera el del tic en el que llega la interrupción.',
      espera: false,
    },
    {
      id: 'espera-aviso',
      de: 'lectora',
      desde: 0,
      hasta: 2.4,
      texto: 'bloqueada en la cola',
      explicacion: 'No gasta procesador mientras espera.',
      espera: true,
    },
    {
      id: 'convierte',
      de: 'lectora',
      desde: 2.4,
      hasta: 6,
      texto: 'duerme mientras convierte',
      explicacion:
        'Los cuatro tics que dura la conversión los espera ella con `dormir(4)`, la misma llamada que en el manejador paraba el motor.',
      espera: true,
    },
    {
      id: 'dato',
      de: 'lectora',
      desde: 6,
      hasta: 6.6,
      texto: 'dato listo',
      explicacion: 'Lee el resultado y vuelve a mirar la cola.',
      espera: false,
    },
  ],
  citas: [{ recurso: 'barry-2024-mastering-freertos', lugar: '§7.3, p. 161 y 162' }],
};

export default secuencia;
