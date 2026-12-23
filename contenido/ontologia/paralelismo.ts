import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paralelismo',
  nombre: 'paralelismo',
  ingles: 'parallelism',
  variantes: ['parallelism', 'paralelo', 'paralela', 'en paralelo'],
  necesidad:
    'La frecuencia de los procesadores dejó de subir hacia 2005 y los transistores siguieron llegando en forma de más núcleos. Para que un cálculo tarde menos hay que ocupar varios a la vez.',
  definicion:
    'Que dos o más operaciones avancen en el mismo instante. Es una decisión de quien resuelve el problema, y pide que haya dos sitios donde ejecutar.',
  frontera:
    'Un solo núcleo también ejecuta varias instrucciones a la vez, y una instrucción vectorial hace ocho sumas de golpe. Es paralelismo, y el programa no ha tenido que crear nada. Cuando se dice «programación paralela» se suele hablar del que hay que repartir a mano o con una biblioteca.',
  falsosAmigos: [
    {
      palabra: 'paralelo',
      idioma: 'es',
      aclaracion:
        'Dos rectas paralelas no se tocan nunca. Dos hilos que trabajan en paralelo se cruzan en cuanto comparten una variable o una línea de caché.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con hilos o con las directivas de OpenMP, que reparten las vueltas de un bucle.',
      codigo: '#pragma omp parallel for reduction(+:suma)\nfor (int i = 0; i < n; i++) suma += v[i];',
    },
    cpp: {
      como: 'Los algoritmos de la biblioteca aceptan una política que les da permiso para repartir el trabajo.',
      codigo: 'std::reduce(std::execution::par, v.begin(), v.end());',
    },
    java: {
      como: 'Un *stream* se vuelve paralelo con una llamada, y usa un grupo de hilos común a todo el programa.',
      codigo: 'Arrays.stream(v).parallel().sum()',
    },
    python: {
      como: 'Con procesos, porque el cerrojo del intérprete no deja ejecutar código de Python en dos hilos a la vez. Bibliotecas como NumPy lo sueltan mientras calculan.',
      codigo: 'with ProcessPoolExecutor() as p: list(p.map(cuenta, trozos))',
    },
    rust: {
      como: 'La biblioteca estándar da hilos. Repartir un recorrido entre ellos suele hacerse con Rayon, que cambia `iter` por `par_iter`.',
      codigo: 'v.par_iter().sum::<i64>()',
    },
    cuda: {
      como: 'Es la forma normal de trabajar. Se lanza una función con miles de hilos y cada uno se ocupa de un elemento.',
      codigo: 'suma<<<bloques, hilos_por_bloque>>>(a, b, c, n);',
    },
  },
  vecinos: [
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'presupone',
      explicacion: 'Dos hilos avanzan a la vez si hay dos sitios donde ponerlos. Si no, se turnan.',
    },
    {
      termino: 'ilp',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de instrucciones lo encuentra el procesador dentro de un solo hilo, sin que el programa lo pida.',
    },
  ],
  citas: [
    { recurso: 'acar-blelloch-2022-cmu15210', lugar: 'cap. 11, pp. 66 a 68' },
    { recurso: 'mit-6172-2018-lec06', lugar: 'diapositivas 2 a 5' },
  ],
});
