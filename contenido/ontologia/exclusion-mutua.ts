import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'exclusion-mutua',
  nombre: 'exclusión mutua',
  ingles: 'mutual exclusion',
  variantes: ['mutual exclusion'],
  necesidad:
    'Dos hilos van a cambiar las mismas tres variables y no hay una instrucción que cambie las tres de una vez. Si los pasos de uno se mezclan con los del otro, las variables dejan de cuadrar entre ellas.',
  definicion:
    'Propiedad de un programa en el que nunca hay dos hilos a la vez dentro de las [[seccion-critica|secciones críticas]] que protegen lo mismo.',
  frontera:
    'Solo dice que no entran dos juntos. No dice que alguien acabe entrando, ni en qué orden, y un programa en el que no entra nadie la cumple. Eso otro se pide aparte.',
  falsosAmigos: [
    {
      palabra: 'mutex',
      idioma: 'en',
      aclaracion:
        'Es la abreviatura de *mutual exclusion*, pero se usa para el objeto con el que se consigue y no para la propiedad.',
    },
    {
      palabra: 'atómico',
      idioma: 'es',
      aclaracion:
        'Lo que hay entre `lock` y `unlock` parece indivisible a quien use el mismo cerrojo. Quien mire las variables sin cogerlo ve los pasos sueltos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con `mtx_lock` y `mtx_unlock`, de `<threads.h>`, o con los *mutex* de POSIX.',
      codigo: 'mtx_lock(&m);\nsaldo += ingreso;\nmtx_unlock(&m);',
    },
    cpp: {
      como: 'Con `std::mutex` y un objeto que lo suelta al destruirse.',
      codigo: 'std::scoped_lock mientras{m};\nsaldo += ingreso;',
    },
    java: {
      como: 'Todo objeto lleva un cerrojo dentro, y `synchronized` lo coge mientras dura el bloque.',
      codigo: 'synchronized (cuenta) {\n    saldo += ingreso;\n}',
    },
    python: {
      como: '`threading.Lock` con `with`. El cerrojo del intérprete no la da entre dos instrucciones de tu programa.',
      codigo: 'with candado:\n    saldo += ingreso',
    },
    rust: {
      como: 'El dato va dentro del `Mutex`, y sin cogerlo no hay manera de llegar a él.',
      codigo: '*saldo.lock().unwrap() += ingreso;',
    },
    cuda: {
      noExiste:
        'No hay un cerrojo en el lenguaje. Se puede hacer uno con atómicas, y con miles de hilos casi siempre es mala idea.',
    },
  },
  vecinos: [
    {
      termino: 'seccion-critica',
      vinculo: 'presupone',
      explicacion: 'Es la propiedad que se les pide a esos trozos de programa.',
    },
    {
      termino: 'condicion-de-carrera',
      vinculo: 'se-distingue-de',
      explicacion: 'Una carrera es el fallo. La exclusión mutua es una de las maneras de quitarlo.',
    },
    {
      termino: 'espera-acotada',
      vinculo: 'se-distingue-de',
      explicacion: 'Una prohíbe entrar juntos y la otra, esperar sin fin. Se puede cumplir una sin la otra.',
    },
  ],
  citas: [
    { recurso: 'dijkstra-1965-ewd123', lugar: 'EWD123-11' },
    { recurso: 'lamport-1977-proving', lugar: '§I, p. 125' },
  ],
});
