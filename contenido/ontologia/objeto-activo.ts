import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-activo',
  nombre: 'objeto activo',
  ingles: 'active object',
  variantes: ['objetos activos', 'active objects', 'actor'],
  necesidad:
    'Varias tareas que comparten variables necesitan un mutex por cada cosa que comparten, y basta con olvidar uno. Si ninguna toca lo de las demás, no hay nada que proteger.',
  definicion:
    'Parte de un programa que tiene sus propios datos, una cola de eventos y un hilo de ejecución que los atiende de uno en uno. Las demás no pueden leer ni cambiar sus datos. Solo pueden dejarle un evento en la cola y seguir con lo suyo.',
  frontera:
    'Su hilo no tiene por qué ser una tarea de un sistema operativo. Con un bucle que recorra las colas basta, y entonces todos comparten una pila. Lo que no evita es el retraso, porque quien deja un evento no sabe cuándo se atenderá, ni que una cola se llene.',
  falsosAmigos: [
    {
      palabra: 'objeto',
      idioma: 'es',
      aclaracion:
        'A un objeto corriente se le llama y contesta antes de que sigas. A uno activo se le deja un recado. Si tiene que contestar, lo hará con otro evento, más tarde.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una estructura con sus datos, su cola y la función que trata cada evento. El bucle que reparte los eventos se escribe aparte.',
    },
    cpp: {
      como: 'Una clase con su cola y su función de tratar, más un hilo o un bucle común que la llame.',
    },
    java: {
      como: 'Un objeto al que solo se le habla a través de una `BlockingQueue` que vacía su propio hilo.',
    },
    python: {
      como: 'Un hilo o una corrutina de `asyncio` que va sacando de su propia cola.',
    },
    rust: {
      como: 'Un hilo dueño de sus datos que recibe por un canal de `std::sync::mpsc`. Al mandar un valor se cede, así que el compilador impide que se quede en los dos lados.',
    },
    cuda: {
      noExiste: 'Los hilos de una GPU ejecutan juntos el mismo programa y no esperan mensajes de otros.',
    },
  },
  vecinos: [
    {
      termino: 'ejecucion-hasta-completar',
      vinculo: 'presupone',
      explicacion: 'Atiende cada evento entero antes de sacar otro.',
    },
    {
      termino: 'maquina-de-estados',
      vinculo: 'presupone',
      explicacion: 'Entre evento y evento no guarda nada en la pila, así que lo que recuerda es su estado.',
    },
    {
      termino: 'tarea',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una tarea puede pararse a esperar en mitad de una función. Un objeto activo no espera nunca dentro; devuelve el control y lo llaman cuando haya algo.',
    },
  ],
  citas: [{ recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: 'introducción, p. 15 del PDF' }],
});
