import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const LIBRO = 'barry-2024-mastering-freertos';
const AOSA = '16_lib_2012_aosa_v2_freertos';

const pasaA = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'transforma',
  matiz: 'pasa-a',
  desde,
  hacia,
  explicacion,
});

const lamina: Lamina = {
  id: 'lam-estados-de-una-tarea',
  titulo: 'Los estados de una tarea',
  pregunta: '¿Qué tiene que pasar para que una tarea vuelva a correr?',
  piezas: [
    {
      id: 'en-ejecucion',
      padre: null,
      nombre: 'En ejecución',
      ingles: 'Running',
      categoria: 'implementacion',
      queEs: 'La tarea que tiene el procesador. Con un solo núcleo hay una como mucho.',
      porQue: 'Es el único estado en el que se ejecutan sus instrucciones.',
      cita: { recurso: LIBRO, lugar: '§4.2, p. 50' },
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'Lista',
      ingles: 'Ready',
      categoria: 'implementacion',
      queEs: 'Las tareas que podrían correr ahora mismo y no corren porque hay otra delante.',
      porQue: 'El planificador necesita saber entre quiénes puede elegir sin preguntar a cada una.',
      sinElla: 'Habría que mirar todas las tareas en cada cambio para ver cuáles pueden correr.',
      cita: { recurso: LIBRO, lugar: '§4.7.3, p. 65' },
      detalle: [
        'FreeRTOS guarda una lista enlazada para cada prioridad, metidas todas en un array. Buscar a la más urgente es bajar por ese array hasta la primera que no esté vacía.',
      ],
    },
    {
      id: 'urgentes',
      padre: 'lista',
      nombre: 'Prioridad 2',
      categoria: 'ilustracion',
      queEs: 'La lista de las tareas más urgentes que ahora mismo podrían correr.',
      porQue: 'Mientras haya alguien aquí, no se mira en las de abajo.',
      cita: { recurso: AOSA, lugar: '§3.3' },
    },
    {
      id: 'normales',
      padre: 'lista',
      nombre: 'Prioridad 1',
      categoria: 'ilustracion',
      queEs: 'La lista de las que solo corren si la de arriba está vacía.',
      porQue: 'Si hay varias, se turnan en cada tic.',
      cita: { recurso: AOSA, lugar: '§3.3' },
    },
    {
      id: 'inactiva',
      padre: 'lista',
      nombre: 'Prioridad 0',
      categoria: 'implementacion',
      queEs: 'La lista donde está siempre la tarea inactiva, que no espera nada.',
      porQue: 'El procesador tiene que ejecutar algo aunque todas las demás estén bloqueadas.',
      sinElla: 'El planificador podría encontrarse sin nadie a quien elegir.',
      cita: { recurso: LIBRO, lugar: '§4.8, p. 75' },
    },
    {
      id: 'bloqueada',
      padre: null,
      nombre: 'Bloqueada',
      ingles: 'Blocked',
      categoria: 'implementacion',
      queEs: 'Las tareas que esperan algo. Mientras esperan no gastan procesador.',
      porQue:
        'Preguntar una y otra vez si ya ha llegado lo que esperas deja sin correr a las menos urgentes.',
      cita: { recurso: LIBRO, lugar: '§4.7.1, p. 64' },
    },
    {
      id: 'por-tiempo',
      padre: 'bloqueada',
      nombre: 'Hasta un momento',
      categoria: 'implementacion',
      queEs: 'Las que han pedido dormir unos tics, con `vTaskDelay` o `vTaskDelayUntil`.',
      porQue: 'Casi todo aparato hace cosas cada cierto tiempo.',
      cita: { recurso: LIBRO, lugar: '§4.7.1, p. 64' },
    },
    {
      id: 'por-aviso',
      padre: 'bloqueada',
      nombre: 'Hasta un aviso',
      categoria: 'implementacion',
      queEs: 'Las que esperan un dato en una cola, un semáforo o un mutex.',
      porQue: 'Lo que esperan lo produce otra tarea o una interrupción, y no se sabe cuándo.',
      cita: { recurso: LIBRO, lugar: '§4.7.1, p. 64 y 65' },
      detalle: [
        'Al esperar un aviso se puede poner un tope de tiempo. La tarea vuelve a la lista con lo primero que ocurra, y la función le dice cuál de las dos cosas ha sido.',
      ],
    },
    {
      id: 'suspendida',
      padre: null,
      nombre: 'Suspendida',
      ingles: 'Suspended',
      categoria: 'implementacion',
      queEs: 'Las que alguien ha apartado con `vTaskSuspend`. No las despiertan ni el reloj ni los avisos.',
      porQue: 'Permite retirar una tarea sin borrarla. La mayoría de los programas no lo usa.',
      cita: { recurso: LIBRO, lugar: '§4.7.2, p. 65' },
    },
    {
      id: 'tic',
      padre: null,
      nombre: 'El tic',
      ingles: 'tick',
      categoria: 'implementacion',
      queEs: 'La interrupción periódica en la que el RTOS mira el reloj.',
      porQue: 'Alguien tiene que contar el tiempo por las tareas que duermen.',
      sinElla: 'Quien pidiera dormir 5 tics no despertaría nunca.',
      termino: 'tic-del-sistema',
      cita: { recurso: LIBRO, lugar: '§4.6, p. 60' },
    },
  ],
  matices: [
    {
      id: 'pasa-a',
      verbo: 'transforma',
      directa: 'pasa a',
      inversa: 'viene de',
      detras: { directa: 'adonde se pasa desde aquí', inversa: 'desde donde se llega aquí' },
      queSignifica: 'La misma tarea cambia de estado, que en FreeRTOS es cambiarla de lista.',
    },
  ],
  relaciones: [
    pasaA('lista', 'en-ejecucion', 'El planificador la elige porque es la más urgente de las que pueden.'),
    pasaA(
      'en-ejecucion',
      'lista',
      'Ha despertado otra más urgente, o se le ha acabado el turno y hay otra igual.',
    ),
    pasaA(
      'en-ejecucion',
      'bloqueada',
      'Ella misma llama a una función que espera. Es la única forma de llegar aquí.',
    ),
    pasaA(
      'bloqueada',
      'lista',
      'Ha llegado lo que esperaba. Va a la lista, y correrá cuando sea la más urgente.',
    ),
    pasaA('en-ejecucion', 'suspendida', '`vTaskSuspend(NULL)`: se aparta a sí misma.'),
    pasaA('lista', 'suspendida', 'Otra tarea llama a `vTaskSuspend` con ella como argumento.'),
    pasaA('bloqueada', 'suspendida', 'Se la aparta mientras esperaba, y deja de esperar.'),
    pasaA(
      'suspendida',
      'lista',
      '`vTaskResume`, o `xTaskResumeFromISR` si quien la devuelve es un manejador.',
    ),
    {
      tipo: 'controla',
      desde: 'tic',
      hacia: 'por-tiempo',
      explicacion: 'Mira quién ha cumplido su espera y lo devuelve a la lista.',
    },
    {
      tipo: 'necesita',
      desde: 'por-tiempo',
      hacia: 'tic',
      explicacion: 'El tiempo que pide una tarea se mide en tics enteros.',
    },
    {
      tipo: 'precede',
      desde: 'urgentes',
      hacia: 'normales',
      explicacion: 'Se busca de arriba abajo, y se deja de buscar en la primera lista con alguien dentro.',
    },
    {
      tipo: 'precede',
      desde: 'normales',
      hacia: 'inactiva',
      explicacion: 'A la inactiva le toca cuando no queda nadie en ninguna otra.',
    },
    {
      tipo: 'espera',
      desde: 'por-aviso',
      hacia: 'en-ejecucion',
      explicacion: 'El aviso lo da casi siempre la tarea que corre, o un manejador que la interrumpe.',
    },
  ],
  recorridos: [
    {
      id: 'un-parpadeo',
      titulo: 'Un parpadeo del LED',
      pasos: [
        {
          pieza: 'normales',
          texto: 'La tarea del LED puede correr y espera a que no haya nadie más urgente.',
        },
        { pieza: 'en-ejecucion', texto: 'Le toca. Enciende el LED y llama a `vTaskDelay(2)`.' },
        { pieza: 'por-tiempo', texto: 'Se queda aquí dos tics. El procesador es de otra.' },
        { pieza: 'tic', texto: 'En el segundo tic, el manejador ve que ha cumplido.' },
        {
          pieza: 'normales',
          texto: 'Vuelve a la lista. Todavía no corre, porque antes tiene que ser la más urgente.',
        },
        { pieza: 'en-ejecucion', texto: 'Sigue en la línea siguiente a `vTaskDelay` y apaga el LED.' },
      ],
    },
    {
      id: 'expropiada',
      titulo: 'Una tarea a la que se lo quitan',
      pasos: [
        { pieza: 'en-ejecucion', texto: 'Está dibujando la pantalla y le queda para rato.' },
        {
          pieza: 'por-aviso',
          texto: 'Otra más urgente esperaba un dato, y un manejador lo deja en su cola.',
        },
        { pieza: 'urgentes', texto: 'La urgente entra en la lista de prioridad 2, que estaba vacía.' },
        {
          pieza: 'normales',
          texto:
            'La que dibujaba vuelve a la suya a mitad de una línea. No ha hecho nada para soltar el procesador.',
        },
        {
          pieza: 'en-ejecucion',
          texto: 'Corre la urgente. Cuando se bloquee, la otra seguirá su dibujo donde lo dejó.',
        },
      ],
    },
  ],
  omite: [
    'Los estados son los de FreeRTOS. Otros sistemas les dan otros nombres y a veces añaden alguno.',
    'Una tarea borrada con `vTaskDelete` no está en ninguno de ellos, aunque su memoria tarde un poco en quedar libre.',
    'Se dibujan tres prioridades. Cuántas hay lo decide cada programa.',
  ],
  fuentes: [
    { recurso: LIBRO, lugar: '§4.7, figura 4.7, p. 64 a 66' },
    { recurso: AOSA, lugar: '§3.3 y §3.4' },
  ],
};

export default lamina;
