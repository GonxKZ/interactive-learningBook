import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reduccion-determinista',
  nombre: 'reducción determinista',
  ingles: 'deterministic reduction',
  variantes: ['reducciones deterministas', 'deterministic reduction', 'bitwise reproducible'],
  necesidad:
    'El mismo programa, con los mismos números y en la misma tarjeta, da dos totales distintos en dos ejecuciones. No se puede comparar una versión nueva con la anterior, porque no se sabe si ha cambiado el programa o el orden de llegada.',
  definicion:
    'Reducción que da los mismos bits cada vez que se repite en las mismas condiciones. Se consigue decidiendo de antemano quién suma con quién, sin mirar qué hilo ha acabado primero.',
  frontera:
    'Promete repetir el resultado y no dice que sea el exacto, ni que otra máquina vaya a dar el mismo. Si cambian el número de bloques, el compilador o la biblioteca, pueden cambiar los bits.',
  falsosAmigos: [
    {
      palabra: 'determinista',
      idioma: 'es',
      aclaracion:
        'En los autómatas quiere decir que con cada símbolo hay un solo camino. Aquí hay muchos hilos y ningún orden entre ellos, y lo que se repite es el resultado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El bucle de un solo hilo lo es. Con `reduction` de OpenMP, el orden en que se juntan los totales de cada hilo no está fijado.',
    },
    cpp: {
      como: '`std::accumulate` suma de izquierda a derecha. `std::reduce` puede cambiar el orden de una vez a otra.',
      codigo: 'std::accumulate(v.begin(), v.end(), 0.0f)',
    },
    java: {
      como: 'Un bucle con `float` da los mismos bits en todas las máquinas desde Java 17.',
    },
    python: {
      como: '`math.fsum` devuelve la suma exacta redondeada una vez, y no depende del orden.',
      codigo: 'math.fsum(x)',
    },
    rust: { como: '`fold` va en orden, en un hilo.', codigo: 'x.iter().fold(0.0, |s, v| s + v)' },
    cuda: {
      como: 'Con dos pasadas de tamaño fijo, o con una biblioteca que lo garantice. Un `atomicAdd` de `float` suma según van llegando los bloques.',
    },
  },
  vecinos: [
    {
      termino: 'reduccion-paralela',
      vinculo: 'es-un',
      explicacion: 'Es una reducción con los paréntesis fijados de antemano.',
    },
    {
      termino: 'ulp',
      vinculo: 'se-distingue-de',
      explicacion: 'Los ulps dicen cuánto se aleja del valor exacto. Repetir los bits no lo acerca.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.6.1.8' }],
});
