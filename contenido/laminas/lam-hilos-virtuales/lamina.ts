import type { Lamina } from '#dominio/anatomia/lamina.ts';

const JEP = '09-2023-jep-444-virtual-threads';
const PLANIFICA = { recurso: JEP, lugar: '«Scheduling virtual threads»' };
const EJECUTA = { recurso: JEP, lugar: '«Executing virtual threads»' };
const MEMORIA = { recurso: JEP, lugar: '«Memory use and interaction with garbage collection»' };
const LOOM = {
  recurso: '09-2020-pressler-state-of-loom-part1',
  lugar: '«All Your Blocking Are Belong to Us»',
};

const lamina: Lamina = {
  id: 'lam-hilos-virtuales',
  titulo: 'Muchos hilos virtuales sobre unos pocos del sistema',
  pregunta: '¿Dónde está un hilo virtual mientras espera, y quién lo trae de vuelta?',
  omite: [
    'Hay dos portadores y cinco hilos virtuales. En un servidor puede haber dieciséis y cien mil.',
    'Los portadores se quitan trabajo unos a otros cuando se quedan sin nada. Aquí hay una sola cola.',
    'El recolector de basura, que también recorre los marcos guardados.',
  ],
  fuentes: [PLANIFICA, EJECUTA, MEMORIA, LOOM],
  piezas: [
    {
      id: 'virtual',
      padre: null,
      nombre: 'Un hilo virtual',
      ingles: 'virtual thread',
      categoria: 'implementacion',
      queEs: 'Un objeto `Thread` que Java maneja por su cuenta. El sistema operativo no sabe que existe.',
      porQue: 'Hay uno por conexión, y el programa lo usa como cualquier otro hilo.',
      termino: 'hilo-virtual',
      cita: { recurso: JEP, lugar: '«Preserving the thread-per-request style with virtual threads»' },
    },
    {
      id: 'virtual/continuacion',
      padre: 'virtual',
      nombre: 'Lo que le queda por hacer',
      ingles: 'continuation',
      categoria: 'implementacion',
      queEs: 'La corutina con pila que lleva dentro. Se hace seguir con `run` y se para con `yield`.',
      porQue: 'Es lo que permite pararlo en cualquier función y seguir después desde ahí.',
      termino: 'corutina-con-pila',
      sinElla:
        'Sería una tarea que se ejecuta de un tirón, y al esperar se quedaría con el hilo del sistema.',
    },
    {
      id: 'virtual/marcos',
      padre: 'virtual',
      nombre: 'Sus marcos, guardados',
      ingles: 'stack chunk',
      categoria: 'implementacion',
      queEs: 'Las llamadas que tenía a medias, en un objeto del montón.',
      porQue: 'Ocupan lo que miden. En las pruebas del capítulo, entre 800 y 1650 bytes con todo lo demás.',
      cita: MEMORIA,
    },
    {
      id: 'planificador',
      padre: null,
      nombre: 'El planificador de Java',
      ingles: 'scheduler',
      categoria: 'implementacion',
      queEs: 'Un `ForkJoinPool` que decide qué hilo virtual corre en cada portador.',
      porQue: 'El del sistema solo conoce sus hilos, y estos no son suyos.',
      cita: PLANIFICA,
    },
    {
      id: 'planificador/cola',
      padre: 'planificador',
      nombre: 'Los que pueden correr',
      categoria: 'implementacion',
      queEs: 'Hilos virtuales a los que ya ha llegado lo que esperaban, por orden de llegada.',
      porQue: 'Que haya llegado un mensaje no quiere decir que haya un portador libre.',
    },
    {
      id: 'portador',
      padre: null,
      nombre: 'Un portador',
      ingles: 'carrier',
      categoria: 'implementacion',
      queEs: 'Un hilo del sistema que en este momento lleva montado a uno virtual.',
      porQue:
        'Las instrucciones las ejecuta siempre un hilo del sistema. Por omisión hay tantos como procesadores.',
      termino: 'hilo',
      cita: PLANIFICA,
    },
    {
      id: 'portador/pila',
      padre: 'portador',
      nombre: 'La pila del portador',
      categoria: 'implementacion',
      queEs: 'Una pila corriente, con los marcos del planificador debajo y los del hilo virtual encima.',
      porQue: 'Mientras corre, el hilo virtual usa esta, y al desmontarse se lleva solo sus marcos.',
    },
    {
      id: 'portador/ancla',
      padre: 'portador',
      nombre: 'Lo que lo ancla',
      ingles: 'pinning',
      categoria: 'implementacion',
      queEs: 'Un marco de una función en C, o en Java 21 un `synchronized` cogido.',
      porQue:
        'Con uno de estos en la pila, los marcos no se pueden mover, y al esperar se espera con portador y todo.',
      cita: EJECUTA,
    },
    {
      id: 'vigia',
      padre: null,
      nombre: 'El hilo que espera por todos',
      ingles: 'poller',
      categoria: 'observacion',
      queEs: 'Un hilo de la máquina virtual dormido en `epoll`. En Linux se ve con `strace`.',
      porQue: 'Cuando una conexión tiene algo, devuelve a la cola al hilo virtual que la esperaba.',
      termino: 'bucle-de-eventos',
      sinElla: 'Un hilo virtual que espera a la red no despertaría.',
      cita: LOOM,
    },
    {
      id: 'procesador',
      padre: null,
      nombre: 'Un procesador',
      categoria: 'implementacion',
      queEs: 'Donde el sistema operativo pone al portador, como a cualquier otro hilo.',
      porQue: 'Hay los que hay. Con más hilos virtuales no se calcula más deprisa.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'planificador', hacia: 'portador', explicacion: 'Le dice a quién montar.' },
    {
      tipo: 'alimenta',
      desde: 'planificador/cola',
      hacia: 'portador',
      explicacion: 'De aquí sale el siguiente cuando uno se desmonta.',
    },
    {
      tipo: 'copia',
      desde: 'virtual/marcos',
      hacia: 'portador/pila',
      explicacion: 'Al montarse, sus marcos vuelven a una pila. Al desmontarse hacen el camino contrario.',
    },
    {
      tipo: 'posee',
      desde: 'virtual/continuacion',
      hacia: 'virtual/marcos',
      explicacion: 'Son lo que guarda al pararse.',
    },
    { tipo: 'espera', desde: 'virtual', hacia: 'vigia', explicacion: 'Cuando lee de la red y no hay nada.' },
    {
      tipo: 'alimenta',
      desde: 'vigia',
      hacia: 'planificador/cola',
      explicacion: 'Devuelve a los que ya pueden seguir.',
    },
    {
      tipo: 'protege',
      desde: 'portador/ancla',
      hacia: 'portador/pila',
      explicacion: 'Impide que los marcos se muevan.',
    },
    {
      tipo: 'compite',
      desde: 'portador',
      hacia: 'procesador',
      explicacion: 'Con los demás hilos de la máquina.',
    },
  ],
  recorridos: [
    {
      id: 'una-lectura',
      titulo: 'Lo que pasa en un `read` sin nada que leer',
      pasos: [
        { pieza: 'portador', texto: 'El hilo virtual va montado en este portador y llega a `read`.' },
        { pieza: 'vigia', texto: 'No hay nada. Se apunta su conexión para que avisen.' },
        { pieza: 'virtual/marcos', texto: 'Se desmonta. Sus marcos pasan al montón.' },
        { pieza: 'planificador/cola', texto: 'El portador ha quedado libre y coge al siguiente.' },
        { pieza: 'vigia', texto: 'Llega el mensaje, y el hilo virtual vuelve a la cola.' },
        {
          pieza: 'portador/pila',
          texto: 'Se monta otra vez, quizá en otro portador, y `read` devuelve los datos.',
        },
      ],
    },
    {
      id: 'anclado',
      titulo: 'El mismo `read`, dentro de `synchronized`, con Java 21',
      pasos: [
        { pieza: 'portador/ancla', texto: 'En la pila hay un `synchronized` cogido.' },
        {
          pieza: 'portador/pila',
          texto: 'Los marcos no se pueden mover, y el hilo virtual se queda montado.',
        },
        { pieza: 'portador', texto: 'El portador se duerme con él.' },
        { pieza: 'planificador/cola', texto: 'Los que podían correr esperan a que otro quede libre.' },
      ],
    },
  ],
};

export default lamina;
