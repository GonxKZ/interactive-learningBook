import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'concurrencia-estructurada',
  nombre: 'concurrencia estructurada',
  ingles: 'structured concurrency',
  variantes: ['structured concurrency'],
  necesidad:
    'Una función lanza dos tareas, una falla y la función termina. La otra sigue por su cuenta. Nadie espera su resultado, nadie se entera si falla y lo que usa no se puede soltar.',
  definicion:
    'Regla por la que ninguna tarea sigue viva al salir del bloque en el que se lanzó. Quien la lanzó espera a que acabe, y se entera de cómo.',
  frontera:
    'Dice cuándo acaban las tareas y no cuándo empiezan ni en qué orden van. Que al fallar una se cancele a las demás es lo habitual, y es una decisión aparte. El bloque de Java con un ejecutor espera a todas y no cancela a ninguna.',
  falsosAmigos: [
    {
      palabra: 'estructurada',
      idioma: 'es',
      aclaracion:
        'Viene de programación estructurada, la de los bloques con una entrada y una salida, y habla de eso. Un programa puede cumplirla y estar fatal organizado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'A mano. La función que crea hilos llama a `pthread_join` con todos antes de volver, también en los caminos de error.',
      codigo: 'for (int i = 0; i < n; i++) pthread_join(hilos[i], nullptr);',
    },
    cpp: {
      como: '`std::jthread` espera a su hilo al destruirse, así que un grupo de ellos en una variable local no deja salir del bloque.',
      codigo:
        '{\n    std::jthread precio{pide_precio};\n    std::jthread mesa{reserva};\n}   // aquí se espera a los dos',
    },
    cuda: {
      como: '`cudaDeviceSynchronize` espera a todo lo que haya en la GPU, lo haya lanzado quien lo haya lanzado. No hay bloques.',
    },
    python: {
      como: '`asyncio.TaskGroup`. Si una tarea falla cancela a las demás, y los errores salen juntos en un grupo.',
      codigo:
        'async with asyncio.TaskGroup() as grupo:\n    grupo.create_task(pide_precio())\n    grupo.create_task(reserva())',
    },
    java: {
      como: 'Un `try` con un ejecutor espera a todos los hilos que ha creado. `StructuredTaskScope`, que además cancela, está en pruebas en Java 21.',
      codigo:
        'try (var hilos = Executors.newVirtualThreadPerTaskExecutor()) {\n    hilos.submit(this::reserva);\n}',
    },
    rust: {
      como: '`std::thread::scope` espera a los hilos que se crean dentro, y por eso les deja usar variables prestadas.',
      codigo: 'std::thread::scope(|s| {\n    s.spawn(|| suma(&datos));\n});',
    },
  },
  vecinos: [
    {
      termino: 'asincronia',
      vinculo: 'presupone',
      explicacion:
        'Hace falta poder lanzar algo y seguir para que tenga sentido decir cuándo tiene que haber acabado.',
    },
  ],
  citas: [{ recurso: '09-2020-pressler-state-of-loom-part2', lugar: '«Structured Concurrency»' }],
});
