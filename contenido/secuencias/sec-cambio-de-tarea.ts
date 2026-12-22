import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los instantes son los de la traza de ejemplos/rtos-por-dentro/pendsv: 10 instrucciones de SysTick y 25 de PendSV. */
const secuencia: Secuencia = {
  id: 'sec-cambio-de-tarea',
  titulo: 'Un cambio de tarea en un Cortex-M4, contado en instrucciones',
  unidadDeTiempo: 'instrucciones',
  participantes: [
    { id: 'tarea-a', nombre: '`tarea_a` y su pila', queEs: 'La tarea que tenía el procesador.' },
    {
      id: 'procesador',
      nombre: 'Lo cableado',
      queEs:
        'La parte del Cortex-M4 que atiende las excepciones sin que nadie la programe. Apila y desapila ocho palabras.',
      termino: 'excepcion-del-procesador',
    },
    {
      id: 'manejadores',
      nombre: 'Los manejadores',
      queEs: '`SysTick_Handler` y `PendSV_Handler`, el código del RTOS.',
      termino: 'manejador-de-interrupcion',
    },
    { id: 'tarea-b', nombre: '`tarea_b` y su pila', queEs: 'La tarea a la que le va a tocar.' },
  ],
  intercambios: [
    {
      id: 'apila-ocho',
      de: 'procesador',
      a: 'tarea-a',
      sale: 6,
      llega: 6,
      texto: 'apila ocho palabras',
      explicacion:
        'Vence el temporizador y el procesador guarda R0 a R3, R12, LR, PC y xPSR en la pila de la tarea, que es la que señala el PSP.',
    },
    {
      id: 'entra-systick',
      de: 'procesador',
      a: 'manejadores',
      sale: 6,
      llega: 7,
      texto: 'SysTick',
      explicacion:
        'Lee en la tabla de vectores la dirección del manejador y salta. Desde aquí se usa el MSP.',
    },
    {
      id: 'pide-pendsv',
      de: 'manejadores',
      a: 'procesador',
      sale: 15,
      llega: 15,
      texto: 'PENDSVSET',
      explicacion:
        'La novena instrucción de SysTick escribe un bit que deja PendSV pendiente. No salta todavía, porque SysTick no ha terminado.',
    },
    {
      id: 'entra-pendsv',
      de: 'procesador',
      a: 'manejadores',
      sale: 16,
      llega: 17,
      texto: 'PendSV',
      explicacion:
        'Al salir de SysTick no queda ningún otro manejador, así que le toca a PendSV. Un chip real encadena los dos sin sacar y volver a meter las ocho palabras.',
    },
    {
      id: 'guarda-nueve',
      de: 'manejadores',
      a: 'tarea-a',
      sale: 18,
      llega: 18,
      texto: 'R4 a R11 y LR',
      explicacion:
        '`stmdb` deja las otras nueve palabras encima de las ocho que ya había. La dirección donde acaban se apunta en la ficha de la tarea.',
    },
    {
      id: 'carga-nueve',
      de: 'tarea-b',
      a: 'manejadores',
      sale: 39,
      llega: 39,
      texto: 'R4 a R11 y LR',
      explicacion:
        '`ldmia` saca de la pila de `tarea_b` lo que un cambio anterior dejó en ella. En LR llega el `EXC_RETURN` con el que se fue.',
    },
    {
      id: 'mueve-psp',
      de: 'manejadores',
      a: 'procesador',
      sale: 40,
      llega: 40,
      texto: 'PSP',
      explicacion: '`msr psp, r0` señala la otra pila. Es la única línea que decide a qué tarea se vuelve.',
    },
    {
      id: 'desapila-ocho',
      de: 'tarea-b',
      a: 'procesador',
      sale: 42,
      llega: 42,
      texto: 'desapila ocho palabras',
      explicacion:
        'Con `bx lr` el procesador deshace la entrada, pero en la pila que señala ahora el PSP. El PC que saca es de `tarea_b`.',
    },
  ],
  actividades: [
    {
      id: 'corre-a',
      de: 'tarea-a',
      desde: 0,
      hasta: 6,
      texto: 'suma vueltas',
      explicacion: 'Un bucle que no cede ni sabe que hay otra tarea.',
      espera: false,
    },
    {
      id: 'espera-a',
      de: 'tarea-a',
      desde: 6,
      hasta: 50,
      texto: 'lista, sin correr',
      explicacion: 'Se ha quedado entre dos instrucciones de su bucle. No espera nada, solo su turno.',
      espera: true,
    },
    {
      id: 'systick',
      de: 'manejadores',
      desde: 7,
      hasta: 16,
      texto: 'cuenta el tic',
      explicacion: 'Suma uno a `tics` y pide PendSV. Son diez instrucciones.',
      espera: false,
    },
    {
      id: 'pendsv',
      de: 'manejadores',
      desde: 17,
      hasta: 42,
      texto: 'cambia de tarea',
      explicacion: 'Son 25 instrucciones, y 13 de ellas están en `elegir`.',
      espera: false,
    },
    {
      id: 'espera-b',
      de: 'tarea-b',
      desde: 0,
      hasta: 42,
      texto: 'lista, sin correr',
      explicacion: 'Lleva un tic entero esperando.',
      espera: true,
    },
    {
      id: 'corre-b',
      de: 'tarea-b',
      desde: 42,
      hasta: 50,
      texto: 'suma vueltas',
      explicacion: 'Sigue su bucle por la instrucción en la que estaba.',
      espera: false,
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.7, p. 2-26 a 2-28' },
    { recurso: 'memfault-2020-cortex-m-rtos-context-switch', lugar: '«Context Switching»' },
  ],
};

export default secuencia;
