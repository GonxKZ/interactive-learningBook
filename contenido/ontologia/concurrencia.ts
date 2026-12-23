import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'concurrencia',
  nombre: 'concurrencia',
  ingles: 'concurrency',
  variantes: ['concurrency', 'concurrente', 'concurrentes'],
  necesidad:
    'Muchos programas no pueden acabar una cosa antes de empezar la siguiente. Los mensajes, las teclas y los clientes llegan cuando quieren, y hay que tener varios asuntos abiertos sin decidir en qué orden avanzan.',
  definicion:
    'Tener varias actividades empezadas y sin acabar, en un orden que el programa no controla. Es una propiedad del problema, y se da también en una máquina con un solo procesador, por turnos.',
  frontera:
    'Dos trozos de una suma repartida entre dos procesadores se ejecutan a la vez, y el problema sigue sin tener nada de concurrente, porque su resultado no depende de quién acabe antes. En cuanto los dos escriben en la misma variable, sí lo tiene.',
  falsosAmigos: [
    {
      palabra: 'concurrente',
      idioma: 'es',
      aclaracion:
        'En la lengua corriente es quien acude a un sitio con otros. Aquí no hace falta que coincidan en el mismo instante. Basta con que estén a medias a la vez.',
    },
    {
      palabra: 'concurrent',
      idioma: 'en',
      aclaracion:
        'En inglés corriente quiere decir simultáneo, y por eso mucha gente llama *concurrent* a lo que es paralelo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con hilos de `<threads.h>` o de POSIX, con varios procesos o con un bucle que vigila descriptores con `poll`.',
      codigo: 'poll(vigila, cuantos, -1);  // hasta que alguno tenga algo',
    },
    cpp: {
      como: 'Con `std::jthread`, `std::async` y corutinas. Desde C++17, muchos algoritmos aceptan además una política de ejecución, y eso es paralelismo.',
      codigo: 'std::jthread otro{atiende, std::ref(cliente)};',
    },
    java: {
      como: 'Con hilos y con lo que hay en `java.util.concurrent`. Los hilos virtuales están pensados para tener muchísimas esperas a medias.',
      codigo: 'ejecutor.submit(() -> atiende(cliente));',
    },
    python: {
      como: 'Con `asyncio` en un hilo, con `threading` o con `multiprocessing`. El cerrojo del intérprete deja que haya concurrencia entre hilos y no que ejecuten código de Python en paralelo.',
      codigo: 'await asyncio.gather(atiende(a), atiende(b))',
    },
    rust: {
      como: 'Con `std::thread`, con canales y con `async`. El compilador impide que dos hilos compartan algo que no se puede compartir.',
      codigo: 'std::thread::scope(|s| { s.spawn(|| atiende(&a)); s.spawn(|| atiende(&b)); });',
    },
    cuda: {
      como: 'Varios trabajos pueden estar a la vez en la tarjeta si se mandan por *streams* distintos. Dentro de cada uno, lo que hay es paralelismo.',
    },
  },
  vecinos: [
    {
      termino: 'paralelismo',
      vinculo: 'se-distingue-de',
      explicacion:
        'La concurrencia es tener varias cosas empezadas. El paralelismo es que dos avancen en el mismo instante. Puede haber cualquiera de las dos sin la otra.',
    },
    {
      termino: 'hilo',
      vinculo: 'se-implementa-con',
      explicacion:
        'Un hilo por actividad es la forma más directa de escribirla, aunque hay otras que usan uno solo.',
    },
    {
      termino: 'planificador',
      vinculo: 'presupone',
      explicacion:
        'Si hay más actividades que procesadores, alguien decide cuál avanza, y el programa no lo elige.',
    },
  ],
  citas: [{ recurso: 'acar-blelloch-2022-cmu15210', lugar: 'cap. 11, pp. 66 a 68' }],
});
