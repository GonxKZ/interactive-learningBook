import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilo-con-ambito',
  nombre: 'hilo con ámbito',
  ingles: 'scoped thread',
  variantes: ['hilos con ámbito', 'scoped thread', 'scoped threads'],
  necesidad:
    'Un hilo creado con `spawn` puede durar más que la función que lo creó. Por eso no puede mirar ninguna variable de ella, aunque se sepa que va a acabar enseguida.',
  definicion:
    'Un hilo que se crea dentro de un bloque y que ha terminado, seguro, cuando el bloque acaba. Como no puede durar más, puede usar prestadas las variables de fuera.',
  frontera:
    'Las reglas de los préstamos siguen igual. Varios pueden leer la misma variable, y para cambiarla hace falta que solo la tenga uno.',
  falsosAmigos: [
    {
      palabra: 'ámbito',
      idioma: 'es',
      aclaracion:
        'El ámbito de una variable es el trozo de programa en que tiene nombre. Aquí es el trozo en el que el hilo puede estar vivo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Hay que esperar a mano con `pthread_join`.' },
    cpp: {
      como: '`std::jthread` espera al destruirse, y si se pone en un bloque hace lo mismo. Que las referencias valgan es cosa de quien programa.',
      codigo: '{ std::jthread h{[&] { usar(notas); }}; }',
    },
    java: { como: 'Un `ExecutorService` en un `try` espera al cerrar el bloque.' },
    python: { como: 'Un `ThreadPoolExecutor` en un `with` espera al salir.' },
    rust: {
      como: 'Con `thread::scope`.',
      codigo: 'thread::scope(|ambito| {\n    ambito.spawn(|| println!("{notas:?}"));\n});',
    },
    cuda: { noExiste: 'Los hilos de la GPU se esperan todos juntos.' },
  },
  vecinos: [
    { termino: 'hilo', vinculo: 'es-un', explicacion: 'Es un hilo del sistema como los demás.' },
    {
      termino: 'tiempo-de-vida',
      vinculo: 'presupone',
      explicacion: 'El bloque da un tiempo de vida, y lo prestado tiene que durar al menos eso.',
    },
  ],
  citas: [{ recurso: '10-2023-bos-basics', lugar: '«Scoped Threads»' }],
});
